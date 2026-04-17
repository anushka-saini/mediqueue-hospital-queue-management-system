const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const authRoutes = require("./routes/auth");
const hospitalRoutes = require("./routes/hospitals");
const doctorRoutes = require("./routes/doctors");
const bookingRoutes = require("./routes/booking");
const queueRoutes = require("./routes/queue");
const adminRoutes = require("./routes/admin");


const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/hospitals", hospitalRoutes);
app.use("/api/doctors", doctorRoutes);
app.use("/api/booking", bookingRoutes);
app.use("/api/queue", queueRoutes);
app.use("/api/admin", adminRoutes);

mongoose
    .connect(process.env.MONGO_URI)
    .then(() => {
        console.log("MongoDB connected ✅");
        app.listen(process.env.PORT || 5000, () => {
            console.log("Server running on port 5000 🚀");
        });
    })
    .catch((err) => {
        console.log("MongoDB connection error:", err);
    }
    );