const express = require("express");
const router = express.Router();
const Booking = require("../models/Booking");
const Queue = require("../models/Queue");
const User = require("../models/User");
const authMiddleware = require("../middleware/auth");

router.post("/", authMiddleware, async (req, res) => {
    try {
        const { doctorId, hospitalId, date, symptoms, slot } = req.body;

        // Check if patient already has active booking
        const existingQueue = await Queue.findOne({
            patient: req.user.id,
            status: { $in: ["waiting", "in-progress"] },
        });

        if (existingQueue) {
            return res.status(400).json({
                message: "You already have an active appointment. Please cancel it first."
            });
        }

        const booking = new Booking({
            patient: req.user.id,
            doctor: doctorId,
            hospital: hospitalId,
            date,
            symptoms,
        });
        await booking.save();

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const count = await Queue.countDocuments({
            doctor: doctorId,
            bookingTime: { $gte: today },
        });

        const tokenNumber = count + 1;

        const previousBooking = await Booking.findOne({
            patient: req.user.id,
            doctor: doctorId,
            status: "completed",
        });

        const patient = await User.findById(req.user.id);
        const age = patient?.age || null;

        const queueEntry = new Queue({
            patient: req.user.id,
            doctor: doctorId,
            hospital: hospitalId,
            booking: booking._id,
            tokenNumber,
            appointmentSlot: slot || "",
            patientAge: age,
            isElderly: age ? age >= 60 : false,
            isChild: age ? age <= 12 : false,
            isRevisit: !!previousBooking,
            estimatedConsultTime: previousBooking ? 7 : 10,
            isEmergency: false,
            emergencyConfirmed: false,
        });

        await queueEntry.save();

        res.status(201).json({
            message: "Booking confirmed",
            booking,
            tokenNumber,
            queueEntry,
        });
    } catch (err) {
        res.status(500).json({ message: "Server error", error: err.message });
    }
});

router.get("/my", authMiddleware, async (req, res) => {
    try {
        const bookings = await Booking.find({ patient: req.user.id })
            .populate("doctor", "name specialization")
            .populate("hospital", "name address")
            .sort({ createdAt: -1 });
        res.status(200).json(bookings);
    } catch (err) {
        res.status(500).json({ message: "Server error", error: err.message });
    }
});

router.put("/cancel/:id", authMiddleware, async (req, res) => {
    try {
        const booking = await Booking.findById(req.params.id);
        if (!booking) return res.status(404).json({ message: "Booking not found" });
        if (booking.patient.toString() !== req.user.id) {
            return res.status(403).json({ message: "Not authorized" });
        }
        booking.status = "cancelled";
        await booking.save();
        await Queue.findOneAndUpdate(
            { booking: booking._id },
            { status: "missed" }
        );
        res.status(200).json({ message: "Booking cancelled", booking });
    } catch (err) {
        res.status(500).json({ message: "Server error", error: err.message });
    }
});

module.exports = router;