const express = require("express");
const router = express.Router();
const Queue = require("../models/Queue");
const authMiddleware = require("../middleware/auth");

// IMPORTANT: Specific routes MUST come before dynamic routes

router.get("/my", authMiddleware, async (req, res) => {
    try {
        const myQueue = await Queue.findOne({
            patient: req.user.id,
            status: { $in: ["waiting", "in-progress"] },
        }).populate("doctor", "name specialization _id");

        if (!myQueue) {
            return res.status(404).json({ message: "Not in any queue" });
        }

        let position = 1;
        let totalAhead = 0;
        let estimatedWaitMins = 0;
        let avgConsultTime = 10;

        try {
            const waitInfo = await Queue.getEstimatedWait(
                myQueue.doctor._id,
                myQueue._id
            );
            position = waitInfo?.position || 1;
            totalAhead = waitInfo?.totalAhead || 0;
            estimatedWaitMins = waitInfo?.estimatedWaitMins || 0;
            avgConsultTime = waitInfo?.avgConsultTime || 10;
        } catch (waitErr) {
            console.log("Wait info error:", waitErr.message);
        }

        res.status(200).json({
            myQueue,
            position,
            totalAhead,
            estimatedWaitMins,
            avgConsultTime,
        });
    } catch (err) {
        res.status(500).json({ message: "Server error", error: err.message });
    }
});

router.get("/smart/:doctorId", authMiddleware, async (req, res) => {
    try {
        const queue = await Queue.getSmartQueue(req.params.doctorId);
        res.status(200).json(queue);
    } catch (err) {
        res.status(500).json({ message: "Server error", error: err.message });
    }
});

router.get("/next/:doctorId", authMiddleware, async (req, res) => {
    try {
        const nextPatient = await Queue.getNextPatient(req.params.doctorId);
        if (!nextPatient) {
            return res.status(404).json({ message: "No arrived patients waiting" });
        }
        res.status(200).json(nextPatient);
    } catch (err) {
        res.status(500).json({ message: "Server error", error: err.message });
    }
});

router.post("/join", authMiddleware, async (req, res) => {
    try {
        const { doctorId, hospitalId } = req.body;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const count = await Queue.countDocuments({
            doctor: doctorId,
            bookingTime: { $gte: today },
        });
        const tokenNumber = count + 1;
        const queueEntry = new Queue({
            patient: req.user.id,
            doctor: doctorId,
            hospital: hospitalId,
            tokenNumber,
        });
        await queueEntry.save();
        res.status(201).json({
            message: "Joined queue successfully",
            tokenNumber,
            queueEntry,
        });
    } catch (err) {
        res.status(500).json({ message: "Server error", error: err.message });
    }
});

router.put("/arrive/:id", authMiddleware, async (req, res) => {
    try {
        const queueEntry = await Queue.findById(req.params.id);
        if (!queueEntry) {
            return res.status(404).json({ message: "Queue entry not found" });
        }
        await queueEntry.markArrived();
        res.status(200).json({ message: "Marked as arrived", queueEntry });
    } catch (err) {
        res.status(500).json({ message: "Server error", error: err.message });
    }
});

router.put("/emergency/confirm/:id", authMiddleware, async (req, res) => {
    try {
        const queueEntry = await Queue.findByIdAndUpdate(
            req.params.id,
            { emergencyConfirmed: true },
            { new: true }
        );
        if (!queueEntry) {
            return res.status(404).json({ message: "Queue entry not found" });
        }
        res.status(200).json({ message: "Emergency confirmed", queueEntry });
    } catch (err) {
        res.status(500).json({ message: "Server error", error: err.message });
    }
});

router.put("/emergency/:id", authMiddleware, async (req, res) => {
    try {
        const { reason } = req.body;
        const queueEntry = await Queue.findById(req.params.id);
        if (!queueEntry) {
            return res.status(404).json({ message: "Queue entry not found" });
        }
        queueEntry.isEmergency = true;
        queueEntry.emergencyReason = reason || "Not specified";
        queueEntry.hasArrived = true;
        queueEntry.arrivalTime = new Date();
        queueEntry.checkInTime = new Date();
        queueEntry.emergencyConfirmed = false;
        await queueEntry.save();
        res.status(200).json({ message: "Emergency flagged!", queueEntry });
    } catch (err) {
        res.status(500).json({ message: "Server error", error: err.message });
    }
});

router.put("/status/:id", authMiddleware, async (req, res) => {
    try {
        const { status } = req.body;
        const validStatuses = ["waiting", "in-progress", "done", "missed"];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({ message: "Invalid status" });
        }
        const queueEntry = await Queue.findById(req.params.id);
        if (!queueEntry) {
            return res.status(404).json({ message: "Queue entry not found" });
        }
        if (status === "in-progress") {
            await queueEntry.startConsult();
        } else if (status === "done") {
            await queueEntry.endConsult();
        } else {
            queueEntry.status = status;
            await queueEntry.save();
        }
        res.status(200).json({ message: "Status updated", queueEntry });
    } catch (err) {
        res.status(500).json({ message: "Server error", error: err.message });
    }
});

router.put("/skip/:id", authMiddleware, async (req, res) => {
    try {
        const queueEntry = await Queue.findById(req.params.id);
        if (!queueEntry) {
            return res.status(404).json({ message: "Queue entry not found" });
        }
        queueEntry.skippedCount += 1;
        if (queueEntry.skippedCount >= 2) queueEntry.status = "missed";
        await queueEntry.save();
        res.status(200).json({
            message: queueEntry.status === "missed" ? "Patient marked as missed" : "Patient skipped",
            queueEntry,
        });
    } catch (err) {
        res.status(500).json({ message: "Server error", error: err.message });
    }
});

module.exports = router;