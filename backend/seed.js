/**
 * Jan Vanni - Master User Seed Script
 * Run: node seed.js
 * 
 * This creates the master admin account in MongoDB if it doesn't already exist.
 * Edit MASTER_EMAIL and MASTER_PASSWORD below to set your credentials.
 */

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// ─── CONFIGURE YOUR MASTER CREDENTIALS HERE ───────────────────────
const MASTER_EMAIL    = 'master@janvanni.gov.in';
const MASTER_PASSWORD = 'Master@2026!';
const MASTER_NAME     = 'Jan Vanni Master Admin';
// ──────────────────────────────────────────────────────────────────

const userSchema = new mongoose.Schema({
  name:     { type: String, required: true },
  email:    { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role:     { type: String, default: 'citizen' },
  state:    { type: String, default: 'National' },
  district: { type: String, default: 'All' },
  phone:    { type: String },
  avatar:   { type: String },
  status:   { type: String, default: 'Active' },
}, { timestamps: true });

const User = mongoose.model('User', userSchema);

async function seed() {
  try {
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/janvanni';
    await mongoose.connect(uri);
    console.log('✅ MongoDB Connected');

    const existing = await User.findOne({ email: MASTER_EMAIL });
    if (existing) {
      console.log(`⚠️  Master user already exists: ${MASTER_EMAIL}`);
      console.log(`   Role: ${existing.role} | Created: ${existing.createdAt}`);
    } else {
      const hashed = await bcrypt.hash(MASTER_PASSWORD, 10);
      const master = await User.create({
        name:     MASTER_NAME,
        email:    MASTER_EMAIL.toLowerCase(),
        password: hashed,
        role:     'master',
        state:    'National',
        district: 'All',
        avatar:   'M',
        status:   'Active',
      });
      console.log('');
      console.log('🎉 Master admin created successfully!');
      console.log('─────────────────────────────────────');
      console.log(`   Name    : ${master.name}`);
      console.log(`   Email   : ${master.email}`);
      console.log(`   Password: ${MASTER_PASSWORD}`);
      console.log(`   Role    : ${master.role}`);
      console.log(`   DB ID   : ${master._id}`);
      console.log('─────────────────────────────────────');
      console.log('✅ You can now log in at http://localhost:5173');
    }

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('❌ Seed failed:', err.message);
    process.exit(1);
  }
}

seed();
