const mongoose = require('mongoose');
require('dotenv').config();
const User = require('../models/User');

async function seedAdmin() {
  try {
    console.log('Connecting to database...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('DB Connected.');

    const adminEmail = 'murari9@gmail.com';
    const adminPassword = 'murari';

    let admin = await User.findOne({ email: adminEmail }).select('+password');
    if (admin) {
      admin.password = adminPassword;
      admin.role = 'admin';
      admin.approvalStatus = 'approved';
      admin.isVerified = true;
      admin.isActive = true;
      await admin.save();
      console.log(`Admin account [${adminEmail}] updated successfully with new password.`);
    } else {
      admin = await User.create({
        name: 'System Administrator',
        email: adminEmail,
        password: adminPassword,
        role: 'admin',
        approvalStatus: 'approved',
        isVerified: true,
        isActive: true
      });
      console.log(`Admin account [${adminEmail}] created successfully.`);
    }

    console.log({
      _id: admin._id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
      approvalStatus: admin.approvalStatus,
      isVerified: admin.isVerified
    });

    process.exit(0);
  } catch (err) {
    console.error('Seeding admin failed:', err);
    process.exit(1);
  }
}

seedAdmin();
