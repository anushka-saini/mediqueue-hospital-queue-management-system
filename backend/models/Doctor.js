const mongoose = require("mongoose");

const doctorSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    phone: { type: String, required: true },
    specialization: { type: String, required: true },
    qualification: { type: String, required: true },
    experience: { type: Number, required: true },
    rating: { type: Number, default: 0 },
    hospital: { type: mongoose.Schema.Types.ObjectId, ref: "Hospital", required: true },
    isApproved: { type: Boolean, default: false },
    availableSlots: [
        {
            day: { type: String },
            startTime: { type: String },
            endTime: { type: String },
        },
    ],
    createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Doctor", doctorSchema);