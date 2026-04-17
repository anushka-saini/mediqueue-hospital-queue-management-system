const mongoose = require("mongoose");
const Doctor = require("../models/Doctor");
const Hospital = require("../models/Hospital");
const bcrypt = require("bcryptjs");
require("dotenv").config();

const doctorsByDept = {
    Cardiology: [
        { name: "Dr. Ankit Sharma", qualification: "MBBS, MD Cardiology", experience: 10, rating: 4.7 },
        { name: "Dr. Rohan Mehta", qualification: "DM Cardiology", experience: 12, rating: 4.6 },
        { name: "Dr. Neha Kapoor", qualification: "MBBS, DM", experience: 8, rating: 4.4 },
        { name: "Dr. Kunal Verma", qualification: "MD Cardiology", experience: 11, rating: 4.8 },
        { name: "Dr. Priya Nair", qualification: "MBBS, MD", experience: 7, rating: 4.3 },
        { name: "Dr. Vivek Gupta", qualification: "MD Cardiology", experience: 9, rating: 4.5 },
    ],
    Neurology: [
        { name: "Dr. Sanjay Tripathi", qualification: "DM Neurology", experience: 14, rating: 4.8 },
        { name: "Dr. Aarti Bhandari", qualification: "MBBS, MD", experience: 9, rating: 4.5 },
        { name: "Dr. Rajesh Khanna", qualification: "MD Neurology", experience: 11, rating: 4.6 },
        { name: "Dr. Meena Iyer", qualification: "DM", experience: 8, rating: 4.4 },
        { name: "Dr. Amit Srivastava", qualification: "MBBS, DM", experience: 13, rating: 4.7 },
        { name: "Dr. Pooja Reddy", qualification: "MD", experience: 6, rating: 4.3 },
    ],
    Orthopedic: [
        { name: "Dr. Rahul Verma", qualification: "MS Orthopedic", experience: 12, rating: 4.5 },
        { name: "Dr. Ajay Singh", qualification: "MBBS, MS", experience: 9, rating: 4.4 },
        { name: "Dr. Karan Malhotra", qualification: "MS", experience: 11, rating: 4.6 },
        { name: "Dr. Pankaj Sharma", qualification: "MBBS, MS Ortho", experience: 10, rating: 4.3 },
        { name: "Dr. Rakesh Gupta", qualification: "MS", experience: 14, rating: 4.7 },
        { name: "Dr. Deepak Yadav", qualification: "MBBS", experience: 8, rating: 4.2 },
    ],
    Gynecology: [
        { name: "Dr. Sneha Mehta", qualification: "MS Gynecology", experience: 9, rating: 4.5 },
        { name: "Dr. Kavita Singh", qualification: "MBBS, DGO", experience: 11, rating: 4.7 },
        { name: "Dr. Pooja Sharma", qualification: "MS", experience: 6, rating: 4.4 },
        { name: "Dr. Ritu Malhotra", qualification: "MD", experience: 13, rating: 4.8 },
        { name: "Dr. Anjali Kapoor", qualification: "MS Gynecology", experience: 8, rating: 4.3 },
        { name: "Dr. Meera Nair", qualification: "MD, DGO", experience: 10, rating: 4.6 },
    ],
    "General Physician": [
        { name: "Dr. Suresh Kumar", qualification: "MBBS, MD", experience: 15, rating: 4.7 },
        { name: "Dr. Kavya Pillai", qualification: "MBBS", experience: 8, rating: 4.4 },
        { name: "Dr. Ramesh Yadav", qualification: "MD", experience: 12, rating: 4.5 },
        { name: "Dr. Sunita Joshi", qualification: "MBBS, MD", experience: 10, rating: 4.6 },
        { name: "Dr. Anil Tiwari", qualification: "MBBS", experience: 7, rating: 4.3 },
        { name: "Dr. Geeta Pandey", qualification: "MD", experience: 9, rating: 4.5 },
    ],
    Dental: [
        { name: "Dr. Priyanka Das", qualification: "BDS, MDS", experience: 8, rating: 4.6 },
        { name: "Dr. Rohit Jain", qualification: "BDS", experience: 6, rating: 4.3 },
        { name: "Dr. Swati Agarwal", qualification: "MDS", experience: 10, rating: 4.7 },
        { name: "Dr. Manish Verma", qualification: "BDS, MDS", experience: 9, rating: 4.5 },
        { name: "Dr. Nidhi Sharma", qualification: "BDS", experience: 5, rating: 4.2 },
        { name: "Dr. Tarun Mishra", qualification: "MDS", experience: 11, rating: 4.6 },
    ],
    ENT: [
        { name: "Dr. Vijay Prakash", qualification: "MS ENT", experience: 12, rating: 4.6 },
        { name: "Dr. Lalita Kumari", qualification: "MBBS, MS", experience: 8, rating: 4.4 },
        { name: "Dr. Harish Chandra", qualification: "MS", experience: 10, rating: 4.5 },
        { name: "Dr. Smita Rao", qualification: "MS ENT", experience: 9, rating: 4.7 },
        { name: "Dr. Deepak Joshi", qualification: "MBBS, MS", experience: 7, rating: 4.3 },
        { name: "Dr. Rekha Gupta", qualification: "MS", experience: 11, rating: 4.5 },
    ],
    Dermatology: [
        { name: "Dr. Nisha Patel", qualification: "MD Dermatology", experience: 9, rating: 4.7 },
        { name: "Dr. Arjun Mehta", qualification: "MBBS, MD", experience: 7, rating: 4.4 },
        { name: "Dr. Divya Sharma", qualification: "MD", experience: 11, rating: 4.6 },
        { name: "Dr. Siddharth Roy", qualification: "MD Dermatology", experience: 8, rating: 4.5 },
        { name: "Dr. Pallavi Singh", qualification: "MBBS, MD", experience: 6, rating: 4.3 },
        { name: "Dr. Vishal Chopra", qualification: "MD", experience: 13, rating: 4.8 },
    ],
    Pediatrics: [
        { name: "Dr. Ananya Krishnan", qualification: "MD Pediatrics", experience: 10, rating: 4.8 },
        { name: "Dr. Sunil Bajaj", qualification: "MBBS, MD", experience: 12, rating: 4.6 },
        { name: "Dr. Ritika Saxena", qualification: "MD", experience: 8, rating: 4.5 },
        { name: "Dr. Prakash Nair", qualification: "MD Pediatrics", experience: 14, rating: 4.7 },
        { name: "Dr. Shweta Mishra", qualification: "MBBS, MD", experience: 7, rating: 4.4 },
        { name: "Dr. Gaurav Tiwari", qualification: "MD", experience: 9, rating: 4.5 },
    ],
    Oncology: [
        { name: "Dr. Rajiv Bose", qualification: "MD Oncology", experience: 15, rating: 4.9 },
        { name: "Dr. Sunanda Ghosh", qualification: "MBBS, MD", experience: 12, rating: 4.7 },
        { name: "Dr. Vikram Menon", qualification: "DM Oncology", experience: 14, rating: 4.8 },
        { name: "Dr. Preethi Rajan", qualification: "MD", experience: 10, rating: 4.6 },
        { name: "Dr. Ashok Kulkarni", qualification: "MD Oncology", experience: 16, rating: 4.9 },
        { name: "Dr. Namrata Desai", qualification: "MBBS, MD", experience: 11, rating: 4.7 },
    ],
};

mongoose.connect(process.env.MONGO_URI).then(async () => {
    console.log("MongoDB connected ✅");

    const hospitals = await Hospital.find();
    if (!hospitals.length) {
        console.log("No hospitals found! Run hospitalSeed.js first.");
        process.exit(1);
    }

    await Doctor.deleteMany();
    console.log("Old doctors cleared 🗑️");

    const hashedPassword = await bcrypt.hash("doctor123", 10);
    const allDoctors = [];

    // Add 3-6 doctors per department per hospital
    for (const hospital of hospitals) {
        for (const [specialization, doctors] of Object.entries(doctorsByDept)) {
            // Pick 3 doctors per department per hospital (rotating)
            const hospitalIndex = hospitals.indexOf(hospital);
            const startIdx = (hospitalIndex * 2) % doctors.length;
            const selectedDoctors = [];

            for (let i = 0; i < 3; i++) {
                selectedDoctors.push(doctors[(startIdx + i) % doctors.length]);
            }

            for (const doc of selectedDoctors) {
                const emailSuffix = hospital.name.toLowerCase().replace(/\s+/g, "").slice(0, 6);
                allDoctors.push({
                    ...doc,
                    name: doc.name,
                    email: `${doc.name.toLowerCase().replace(/\s+/g, "").replace("dr.", "")}${emailSuffix}@mediqueue.com`,
                    password: hashedPassword,
                    phone: `98${Math.floor(10000000 + Math.random() * 90000000)}`,
                    specialization,
                    hospital: hospital._id,
                    isApproved: true,
                });
            }
        }
    }

    await Doctor.insertMany(allDoctors);
    console.log(`${allDoctors.length} doctors seeded across ${hospitals.length} hospitals! 👨‍⚕️`);
    process.exit();
}).catch((err) => {
    console.log("Error:", err);
    process.exit(1);
});