const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Doctor = require("../models/Doctor");
const authMiddleware = require("../middleware/auth");

router.post("/register", async (req, res) => {
    try {
        const { name, email, password, phone, specialization, qualification, experience, hospitalId } = req.body;
        const existingDoctor = await Doctor.findOne({ email });
        if (existingDoctor) return res.status(400).json({ message: "Email already registered" });
        const hashedPassword = await bcrypt.hash(password, 10);
        const doctor = new Doctor({
            name, email, password: hashedPassword, phone,
            specialization, qualification, experience,
            hospital: hospitalId,
        });
        await doctor.save();
        res.status(201).json({ message: "Doctor registered, awaiting approval", doctor });
    } catch (err) {
        res.status(500).json({ message: "Server error", error: err.message });
    }
});

router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;
        const doctor = await Doctor.findOne({ email }).populate("hospital", "name");
        if (!doctor) return res.status(400).json({ message: "Invalid email or password" });
        const isMatch = await bcrypt.compare(password, doctor.password);
        if (!isMatch) return res.status(400).json({ message: "Invalid email or password" });
        if (!doctor.isApproved) return res.status(403).json({ message: "Account not approved yet" });
        const token = jwt.sign(
            { id: doctor._id, role: "doctor" },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );
        res.status(200).json({
            message: "Login successful",
            token,
            doctor: {
                _id: doctor._id,
                id: doctor._id,
                name: doctor.name,
                email: doctor.email,
                specialization: doctor.specialization,
                hospitalName: doctor.hospital?.name,
                hospitalId: doctor.hospital?._id,
                role: "doctor",
            },
        });
    } catch (err) {
        res.status(500).json({ message: "Server error", error: err.message });
    }
});
router.get("/hospital/:hospitalId", async (req, res) => {
    try {
        const doctors = await Doctor.find({
            hospital: req.params.hospitalId,
            isApproved: true,
        });
        res.status(200).json(doctors);
    } catch (err) {
        res.status(500).json({ message: "Server error", error: err.message });
    }
});

router.get("/department/:hospitalId/:department", async (req, res) => {
    try {
        const doctors = await Doctor.find({
            hospital: req.params.hospitalId,
            specialization: req.params.department,
            isApproved: true,
        });
        res.status(200).json(doctors);
    } catch (err) {
        res.status(500).json({ message: "Server error", error: err.message });
    }
});

module.exports = router;