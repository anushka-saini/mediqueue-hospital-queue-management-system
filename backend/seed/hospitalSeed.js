const mongoose = require("mongoose");
const Hospital = require("../models/Hospital");
require("dotenv").config();

const hospitals = [
    {
        name: "Kailash Hospital Greater Noida",
        address: "Alpha 1, Greater Noida, UP",
        city: "Greater Noida",
        phone: "0120-2326000",
        rating: 4.4,
        type: "Multi-speciality",
        departments: ["Cardiology", "Neurology", "Orthopedic", "Gynecology", "General Physician", "Dental", "ENT", "Dermatology", "Pediatrics", "Oncology"],
        location: { lat: 28.4744, lng: 77.5040 },
    },
    {
        name: "Yatharth Super Speciality Hospital",
        address: "Sector 110, Noida, UP",
        city: "Noida",
        phone: "0120-4555000",
        rating: 4.5,
        type: "Private Hospital",
        departments: ["Cardiology", "Neurology", "Orthopedic", "Gynecology", "General Physician", "Dental", "ENT", "Dermatology", "Pediatrics", "Oncology"],
        location: { lat: 28.5355, lng: 77.3910 },
    },
    {
        name: "Fortis Hospital Noida",
        address: "B-22, Sector 62, Noida, UP",
        city: "Noida",
        phone: "0120-2400444",
        rating: 4.6,
        type: "Private Hospital",
        departments: ["Cardiology", "Neurology", "Orthopedic", "Gynecology", "General Physician", "Dental", "ENT", "Dermatology", "Pediatrics", "Oncology"],
        location: { lat: 28.5672, lng: 77.3220 },
    },
    {
        name: "Sharda Hospital",
        address: "Plot No. 32-34, Knowledge Park III, Greater Noida",
        city: "Greater Noida",
        phone: "0120-2322234",
        rating: 4.2,
        type: "University Hospital",
        departments: ["Cardiology", "Neurology", "Orthopedic", "Gynecology", "General Physician", "Dental", "ENT", "Dermatology", "Pediatrics", "Oncology"],
        location: { lat: 28.4710, lng: 77.4820 },
    },
    {
        name: "Max Super Speciality Hospital Vaishali",
        address: "W-3, Sector 1, Vaishali, Ghaziabad",
        city: "Ghaziabad",
        phone: "0120-4555000",
        rating: 4.7,
        type: "Private Hospital",
        departments: ["Cardiology", "Neurology", "Orthopedic", "Gynecology", "General Physician", "Dental", "ENT", "Dermatology", "Pediatrics", "Oncology"],
        location: { lat: 28.6460, lng: 77.3390 },
    },
    {
        name: "Jaypee Hospital Noida",
        address: "Sector 128, Noida, UP",
        city: "Noida",
        phone: "0120-4183000",
        rating: 4.6,
        type: "Multi-speciality",
        departments: ["Cardiology", "Neurology", "Orthopedic", "Gynecology", "General Physician", "Dental", "ENT", "Dermatology", "Pediatrics", "Oncology"],
        location: { lat: 28.5308, lng: 77.3745 },
    },
    {
        name: "Apollo Hospital Noida",
        address: "E-2, Sector 26, Noida, UP",
        city: "Noida",
        phone: "0120-2408080",
        rating: 4.8,
        type: "Private Hospital",
        departments: ["Cardiology", "Neurology", "Orthopedic", "Gynecology", "General Physician", "Dental", "ENT", "Dermatology", "Pediatrics", "Oncology"],
        location: { lat: 28.5745, lng: 77.3480 },
    },
    {
        name: "Felix Hospital Noida",
        address: "NH-1, Sector 137, Noida, UP",
        city: "Noida",
        phone: "0120-4444444",
        rating: 4.3,
        type: "Private Hospital",
        departments: ["Cardiology", "Neurology", "Orthopedic", "Gynecology", "General Physician", "Dental", "ENT", "Dermatology", "Pediatrics", "Oncology"],
        location: { lat: 28.5640, lng: 77.3560 },
    },
    {
        name: "AIIMS Delhi",
        address: "Ansari Nagar East, New Delhi",
        city: "New Delhi",
        phone: "011-26588500",
        rating: 4.9,
        type: "Government Hospital",
        departments: ["Cardiology", "Neurology", "Orthopedic", "Gynecology", "General Physician", "Dental", "ENT", "Dermatology", "Pediatrics", "Oncology"],
        location: { lat: 28.5672, lng: 77.2100 },
    },
    {
        name: "Safdarjung Hospital Delhi",
        address: "Ansari Nagar West, New Delhi",
        city: "New Delhi",
        phone: "011-26707444",
        rating: 4.5,
        type: "Government Hospital",
        departments: ["Cardiology", "Neurology", "Orthopedic", "Gynecology", "General Physician", "Dental", "ENT", "Dermatology", "Pediatrics", "Oncology"],
        location: { lat: 28.5700, lng: 77.2070 },
    },
    {
        name: "Apollo Hospital Delhi",
        address: "Sarita Vihar, Delhi-Mathura Road, New Delhi",
        city: "New Delhi",
        phone: "011-71791090",
        rating: 4.8,
        type: "Private Hospital",
        departments: ["Cardiology", "Neurology", "Orthopedic", "Gynecology", "General Physician", "Dental", "ENT", "Dermatology", "Pediatrics", "Oncology"],
        location: { lat: 28.5400, lng: 77.2830 },
    },
    {
        name: "BLK-Max Super Speciality Hospital",
        address: "Pusa Road, New Delhi",
        city: "New Delhi",
        phone: "011-30403040",
        rating: 4.7,
        type: "Private Hospital",
        departments: ["Cardiology", "Neurology", "Orthopedic", "Gynecology", "General Physician", "Dental", "ENT", "Dermatology", "Pediatrics", "Oncology"],
        location: { lat: 28.6448, lng: 77.1890 },
    },
];

mongoose
    .connect(process.env.MONGO_URI)
    .then(async () => {
        console.log("MongoDB connected ✅");
        await Hospital.deleteMany();
        await Hospital.insertMany(hospitals);
        console.log(`${hospitals.length} Hospitals seeded successfully 🏥`);
        process.exit();
    })
    .catch((err) => {
        console.log("Error:", err);
        process.exit(1);
    });