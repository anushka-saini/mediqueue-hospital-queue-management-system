const express = require("express");
const router = express.Router();
const Doctor = require("../models/Doctor");
const User = require("../models/User");
const Booking = require("../models/Booking");
const Hospital = require("../models/Hospital");
const authMiddleware = require("../middleware/auth");

router.get("/doctors", authMiddleware, async (req, res) => {
    try {
        const doctors = await Doctor.find().populate("hospital", "name city");
        res.status(200).json(doctors);
    } catch (err) {
        res.status(500).json({ message: "Server error", error: err.message });
    }
});

router.put("/doctors/approve/:id", authMiddleware, async (req, res) => {
    try {
        const doctor = await Doctor.findByIdAndUpdate(
            req.params.id,
            { isApproved: true },
            { new: true }
        );
        res.status(200).json({ message: "Doctor approved", doctor });
    } catch (err) {
        res.status(500).json({ message: "Server error", error: err.message });
    }
});

router.put("/doctors/reject/:id", authMiddleware, async (req, res) => {
    try {
        const doctor = await Doctor.findByIdAndUpdate(
            req.params.id,
            { isApproved: false },
            { new: true }
        );
        res.status(200).json({ message: "Doctor rejected", doctor });
    } catch (err) {
        res.status(500).json({ message: "Server error", error: err.message });
    }
});

router.get("/patients", authMiddleware, async (req, res) => {
    try {
        const patients = await User.find({ role: "patient" }).select("-password");
        res.status(200).json(patients);
    } catch (err) {
        res.status(500).json({ message: "Server error", error: err.message });
    }
});

router.get("/bookings", authMiddleware, async (req, res) => {
    try {
        const bookings = await Booking.find()
            .populate("patient", "name email")
            .populate("doctor", "name specialization")
            .populate("hospital", "name city")
            .sort({ createdAt: -1 });
        res.status(200).json(bookings);
    } catch (err) {
        res.status(500).json({ message: "Server error", error: err.message });
    }
});

router.get("/hospitals", authMiddleware, async (req, res) => {
    try {
        const hospitals = await Hospital.find();
        res.status(200).json(hospitals);
    } catch (err) {
        res.status(500).json({ message: "Server error", error: err.message });
    }
});

router.get("/stats", authMiddleware, async (req, res) => {
    try {
        const totalDoctors = await Doctor.countDocuments();
        const pendingDoctors = await Doctor.countDocuments({ isApproved: false });
        const totalPatients = await User.countDocuments({ role: "patient" });
        const totalBookings = await Booking.countDocuments();
        const totalHospitals = await Hospital.countDocuments();
        res.status(200).json({
            totalDoctors, pendingDoctors, totalPatients, totalBookings, totalHospitals,
        });
    } catch (err) {
        res.status(500).json({ message: "Server error", error: err.message });
    }
});

module.exports = router;