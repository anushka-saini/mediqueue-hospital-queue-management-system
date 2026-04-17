const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    phone: { type: String, default: "" },
    age: { type: Number },
    bloodGroup: {
        type: String,
        enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
    },
    medicalHistory: { type: String, default: "" },
    role: {
        type: String,
        enum: ["patient", "admin", "reception"],
        default: "patient"
    },
    // Reception-only fields
    hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: "Hospital", default: null },
    hospitalName: { type: String, default: "" },
    createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("User", userSchema);
