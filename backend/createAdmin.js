const mongoose = require('mongoose');
const bcrypt = require('bcryptjs'); // ✅ bcryptjs not bcrypt

require('dotenv').config();

const User = require('./models/User');

async function createAdmin() {
    await mongoose.connect('mongodb://localhost:27017/mediqueue');
    console.log('MongoDB connected');

    // Delete old admin if exists (to fix hash issue)
    await User.deleteOne({ email: 'admin@mediqueue.com' });
    console.log('Old admin removed');

    const hashed = await bcrypt.hash('admin123', 10);
    await User.create({
        name: 'Admin',
        email: 'admin@mediqueue.com',
        password: hashed,
        phone: '0000000000',
        role: 'admin'
    });

    console.log('✅ Admin recreated!');
    console.log('📧 Email: admin@mediqueue.com');
    console.log('🔑 Password: admin123');
    process.exit();
}

createAdmin();