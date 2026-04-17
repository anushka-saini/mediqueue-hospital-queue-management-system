const mongoose = require("mongoose");
const User = require("./models/User");
const Hospital = require("./models/Hospital");
require("dotenv").config();

async function fix() {
    await mongoose.connect(process.env.MONGO_URI || "mongodb://localhost:27017/mediqueue");
    console.log("Connected");

    const hospitals = await Hospital.find({});
    console.log(`Found ${hospitals.length} hospitals`);

    for (const hospital of hospitals) {
        const shortName = hospital.name
            .toLowerCase()
            .replace(/[^a-z0-9]/g, "")
            .slice(0, 15);
        const email = `reception.${shortName}@mediqueue.com`;

        const result = await User.findOneAndUpdate(
            { email },
            {
                role: "reception",
                hospitalId: hospital._id,
                hospitalName: hospital.name,
            },
            { new: true }
        );

        if (result) {
            console.log(`✅ Fixed: ${email} → hospitalId: ${hospital._id}`);
        } else {
            console.log(`❌ Not found: ${email}`);
        }
    }

    console.log("Done!");
    process.exit();
}

fix();