require('dotenv').config();
const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/janvanni';
    const conn = await mongoose.connect(uri);
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (err) {
    console.error(`❌ MongoDB Connection Failed!`);
    console.error(`Error: ${err.message}`);
  }
};

// --- USER MODEL ---
const userSchema = new mongoose.Schema({
  name:       { type: String, required: true },
  email:      { type: String, required: true, unique: true },
  password:   { type: String, required: true },
  role:       { type: String, default: 'citizen' }, // master | cm | dc | contractor | worker | citizen
  state:      { type: String, default: '' },
  district:   { type: String, default: '' },
  phone:      { type: String },
  avatar:     { type: String },
  status:     { type: String, default: 'Active' },
  // Role-based permissions stored per user
  permissions: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  approvalRequired:  { type: Boolean, default: false },
  approvalPermission:{ type: Boolean, default: false },
  restrictedAccess:  { type: Boolean, default: false },
  // Google OAuth fields
  googleId:  { type: String, sparse: true },
  picture:   { type: String, default: '' },
}, { timestamps: true });

const User = mongoose.model('User', userSchema);

// --- COMPLAINT MODEL ---
const complaintSchema = new mongoose.Schema({
  cid:          { type: String, required: true, unique: true },
  userId:       { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  title:        { type: String, required: true },
  desc:         { type: String, required: true },
  category:     { type: String, required: true },
  status:       { type: String, default: 'pending' },
  priority:     { type: String, default: 'medium' },
  state:        { type: String, required: true },
  district:     { type: String, required: true },
  imageUrl:     { type: String },
  contractorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  contractorName: { type: String },
  workerId:     { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  workerName:   { type: String },
  resolutionNote: { type: String },
  timeline: [
    {
      status: String,
      note:   String,
      date:   { type: Date, default: Date.now }
    }
  ]
}, { timestamps: true });

const Complaint = mongoose.model('Complaint', complaintSchema);

// --- NOTIFICATION MODEL ---
const notificationSchema = new mongoose.Schema({
  type:    { type: String, default: 'info' }, // info | success | warning | danger
  title:   { type: String, required: true },
  message: { type: String, required: true },
  cid:     { type: String },   // complaint ID if related
  read:    { type: Boolean, default: false },
  meta:    { type: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: true });

// Auto-expire after 15 days via MongoDB TTL index
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 15 });

const Notification = mongoose.model('Notification', notificationSchema);

module.exports = { connectDB, User, Complaint, Notification };
