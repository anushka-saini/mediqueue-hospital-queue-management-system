const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Hospital = require("../models/Hospital");
require("dotenv").config();

async function createReceptionStaff() {
    await mongoose.connect(process.env.MONGO_URI || "mongodb://localhost:27017/mediqueue");
    console.log("MongoDB connected");

    const hospitals = await Hospital.find({});
    console.log(`Found ${hospitals.length} hospitals`);

    let created = 0;
    let skipped = 0;
    const credentials = [];

    for (const hospital of hospitals) {
        const shortName = hospital.name
            .toLowerCase()
            .replace(/[^a-z0-9]/g, "")
            .slice(0, 15);
        const email = `reception.${shortName}@mediqueue.com`;
        const rawPassword = `recv${shortName}123`;
        const hashed = await bcrypt.hash(rawPassword, 10);

        const existing = await User.findOne({ email });
        if (existing) {
            // Fix role if it was saved wrongly before
            if (existing.role !== "reception") {
                existing.role = "reception";
                existing.hospitalId = hospital._id;
                existing.hospitalName = hospital.name;
                await existing.save();
                console.log(`🔧 Fixed role for: ${email}`);
            } else {
                console.log(`⏭️  Skipped (exists): ${email}`);
            }
            skipped++;
            credentials.push({ email, password: rawPassword, hospital: hospital.name });
            continue;
        }

        await User.create({
            name: `Reception — ${hospital.name}`,
            email,
            password: hashed,
            phone: "0000000000",
            role: "reception",
            hospitalId: hospital._id,
            hospitalName: hospital.name,
        });

        console.log(`✅ Created: ${email} | Password: ${rawPassword}`);
        credentials.push({ email, password: rawPassword, hospital: hospital.name });
        created++;
    }

    console.log(`\nDone! Created: ${created}, Skipped/Fixed: ${skipped}`);
    console.log("\n📋 All reception credentials:");
    credentials.forEach(c => {
        console.log(`   ${c.hospital}`);
        console.log(`   Email:    ${c.email}`);
        console.log(`   Password: ${c.password}\n`);
    });
    process.exit();
}

createReceptionStaff();
