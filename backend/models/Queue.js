const mongoose = require("mongoose");

const queueSchema = new mongoose.Schema({
    patient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    doctor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Doctor",
        required: true,
    },
    hospital: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Hospital",
        required: true,
    },
    booking: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Booking",
        required: true,
    },

    // ── TOKEN ──
    tokenNumber: { type: Number, required: true },

    // ── STATUS ──
    status: {
        type: String,
        enum: ["waiting", "in-progress", "done", "missed"],
        default: "waiting",
    },

    // ── ARRIVAL ──
    hasArrived: { type: Boolean, default: false },
    bookingTime: { type: Date, default: Date.now },
    arrivalTime: { type: Date, default: null },
    appointmentSlot: { type: String, default: "" },
    checkInTime: { type: Date, default: null },

    // ── CONSULTATION TRACKING ──
    consultStartTime: { type: Date, default: null },
    consultEndTime: { type: Date, default: null },
    estimatedConsultTime: { type: Number, default: 10 },
    actualWaitTime: { type: Number, default: null },

    // ── SKIP LOGIC ──
    skippedCount: { type: Number, default: 0 },

    // ── EMERGENCY ──
    isEmergency: { type: Boolean, default: false },
    emergencyReason: { type: String, default: "" },
    emergencyConfirmed: { type: Boolean, default: false },

    // ── PATIENT PRIORITY FACTORS ──
    patientAge: { type: Number, default: null },
    isElderly: { type: Boolean, default: false },
    isChild: { type: Boolean, default: false },
    isRevisit: { type: Boolean, default: false },

    // ── DOCTOR NOTES ──
    notes: { type: String, default: "" },
});

// ─────────────────────────────────────────
// 📐 PRIORITY SCORE ALGORITHM
// ─────────────────────────────────────────
queueSchema.methods.getPriorityScore = function () {
    let score = 0;

    // Emergency gets highest score
    if (this.isEmergency && this.emergencyConfirmed) score += 1000;

    // Arrived patients get big boost
    if (this.hasArrived) score += 500;

    // Elderly (60+) get priority boost
    if (this.isElderly) score += 100;

    // Children get priority boost
    if (this.isChild) score += 100;

    // Revisit patients (already know the doctor) are faster
    if (this.isRevisit) score += 50;

    // Earlier arrival = higher score
    if (this.arrivalTime) {
        const waitMins = (Date.now() - this.arrivalTime) / 60000;
        score += Math.min(waitMins * 2, 200); // max 200 from wait time
    }

    // Earlier booking among non-arrived
    if (!this.hasArrived && this.bookingTime) {
        const bookMins = (Date.now() - this.bookingTime) / 60000;
        score += Math.min(bookMins * 0.5, 50); // small boost for early bookers
    }

    return score;
};

// ─────────────────────────────────────────
// 🧠 SMART QUEUE - MAIN SORTING ALGORITHM
// ─────────────────────────────────────────
queueSchema.statics.getSmartQueue = async function (doctorId) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const allWaiting = await this.find({
        doctor: doctorId,
        status: "waiting",
        bookingTime: { $gte: today },
    }).populate("patient", "name email phone age");

    // Attach age-based flags
    allWaiting.forEach((entry) => {
        const age = entry.patient?.age || entry.patientAge;
        if (age) {
            entry.isElderly = age >= 60;
            entry.isChild = age <= 12;
        }
    });

    // GROUP 1: Confirmed Emergencies
    const emergency = allWaiting
        .filter((q) => q.isEmergency && q.emergencyConfirmed)
        .sort((a, b) => b.getPriorityScore() - a.getPriorityScore());

    // GROUP 2: Arrived patients (elderly/children first, then by arrival time)
    const arrived = allWaiting
        .filter((q) => q.hasArrived && !q.isEmergency)
        .sort((a, b) => b.getPriorityScore() - a.getPriorityScore());

    // GROUP 3: Not arrived yet (sorted by booking time)
    const notArrived = allWaiting
        .filter((q) => !q.hasArrived && !q.isEmergency)
        .sort((a, b) => a.bookingTime - b.bookingTime);

    return [...emergency, ...arrived, ...notArrived];
};

// ─────────────────────────────────────────
// ⏭️ GET NEXT PATIENT FOR DOCTOR
// ─────────────────────────────────────────
queueSchema.statics.getNextPatient = async function (doctorId) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const queue = await this.getSmartQueue(doctorId);

    // Return first waiting+arrived patient
    return queue.find(
        (q) => q.status === "waiting" && q.hasArrived
    ) || null;
};

// ─────────────────────────────────────────
// ⏱️ ESTIMATED WAIT TIME CALCULATOR
// ─────────────────────────────────────────
queueSchema.statics.getEstimatedWait = async function (doctorId, patientQueueId) {
    try {
        const queue = await this.getSmartQueue(doctorId);

        const position = queue.findIndex(
            (q) => q._id.toString() === patientQueueId.toString()
        );

        if (position === -1) return { position: 1, totalAhead: 0, estimatedWaitMins: 0, avgConsultTime: 10 };

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const completedToday = await this.find({
            doctor: doctorId,
            status: "done",
            consultStartTime: { $ne: null },
            consultEndTime: { $ne: null },
            bookingTime: { $gte: today },
        });

        let avgConsultTime = 10;

        if (completedToday.length > 0) {
            const totalTime = completedToday.reduce((sum, p) => {
                if (p.consultStartTime && p.consultEndTime) {
                    const diff = (new Date(p.consultEndTime) - new Date(p.consultStartTime)) / 60000;
                    return sum + diff;
                }
                return sum + 10;
            }, 0);
            avgConsultTime = Math.max(1, Math.round(totalTime / completedToday.length));
        }

        return {
            position: position + 1,
            totalAhead: position,
            estimatedWaitMins: position * avgConsultTime,
            avgConsultTime,
        };
    } catch (err) {
        return { position: 1, totalAhead: 0, estimatedWaitMins: 0, avgConsultTime: 10 };
    }
};

// ─────────────────────────────────────────
// ✅ MARK ARRIVED METHOD
// ─────────────────────────────────────────
queueSchema.methods.markArrived = function () {
    this.hasArrived = true;
    this.arrivalTime = new Date();
    this.checkInTime = new Date();
    return this.save();
};

// ─────────────────────────────────────────
// 🏁 START CONSULTATION
// ─────────────────────────────────────────
queueSchema.methods.startConsult = function () {
    this.status = "in-progress";
    this.consultStartTime = new Date();
    this.actualWaitTime = this.arrivalTime
        ? Math.round((Date.now() - this.arrivalTime) / 60000)
        : null;
    return this.save();
};

// ─────────────────────────────────────────
// 🏁 END CONSULTATION
// ─────────────────────────────────────────
queueSchema.methods.endConsult = function () {
    this.status = "done";
    this.consultEndTime = new Date();
    return this.save();
};

module.exports = mongoose.model("Queue", queueSchema);