const mongoose = require("mongoose");

const hospitalSchema = new mongoose.Schema({
    name: { type: String, required: true },
    address: { type: String, required: true },
    city: { type: String, required: true },
    phone: { type: String },
    rating: { type: Number, default: 0 },
    distance: { type: String },
    waitTime: { type: String },
    type: { type: String },
    departments: [{ type: String }],
    location: {
        lat: { type: Number },
        lng: { type: Number },
    },
    createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Hospital", hospitalSchema);