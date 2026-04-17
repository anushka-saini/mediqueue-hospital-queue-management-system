const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema({
    patient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    doctor:  { type: mongoose.Schema.Types.ObjectId, ref: "Doctor", required: true },
    hospital:{ type: mongoose.Schema.Types.ObjectId, ref: "Hospital", required: true },
    date:    { type: Date, required: true },
    slot:    { type: String, default: "" },   // S1-S7
    status:  { type: String, enum: ["confirmed","cancelled","completed"], default: "confirmed" },
    symptoms:{ type: String, default: "" },
    notes:   { type: String, default: "" },
    createdAt:{ type: Date, default: Date.now },
});

module.exports = mongoose.model("Booking", bookingSchema);
