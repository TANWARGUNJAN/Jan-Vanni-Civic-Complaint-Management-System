require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { connectDB, User, Complaint, Notification } = require('./database/db');
const { OAuth2Client } = require('google-auth-library');
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const app = express();
app.use(cors());
app.use(express.json());

// Main MongoDB Connection
connectDB();

const SECRET = process.env.JWT_SECRET || "JANVANNI_PRIVATE_SECRET_2026";

// --- ACTIVE USER PRESENCE TRACKING (In-Memory) ---
// Map of userId -> { lastSeen, name, email, role, state, district }
const activeUsers = new Map();
const PRESENCE_TIMEOUT_MS = 60000; // 60 seconds — user is "offline" if no heartbeat in this window

// Cleanup stale entries every 30s
setInterval(() => {
  const now = Date.now();
  for (const [uid, data] of activeUsers) {
    if (now - data.lastSeen > PRESENCE_TIMEOUT_MS) activeUsers.delete(uid);
  }
}, 30000);

// --- STORAGE SETUP (Local Folder) ---
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir);
app.use('/uploads', express.static(uploadsDir));

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => cb(null, Date.now() + "_" + file.originalname)
});
const upload = multer({ storage });

// --- AUTH ENDPOINTS ---

// Signup (Private)
app.post('/api/auth/signup', async (req, res) => {
  const { name, email, password, role, state, district, phone, permissions, approvalRequired, approvalPermission, restrictedAccess } = req.body;
  try {
    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) return res.status(400).json({ success: false, error: "Email already registered" });

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = await User.create({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      role: role || 'citizen',
      state: state || '',
      district: district || '',
      phone: phone || '',
      avatar: (name?.[0] || email[0]).toUpperCase(),
      permissions: permissions || {},
      approvalRequired: approvalRequired || false,
      approvalPermission: approvalPermission || false,
      restrictedAccess: restrictedAccess || false,
    });

    const token = jwt.sign({ id: newUser._id, role: newUser.role }, SECRET, { expiresIn: '7d' });
    const userToReturn = newUser.toObject();
    delete userToReturn.password;
    res.json({ success: true, token, user: userToReturn });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Login (Private)
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(400).json({ success: false, error: "User not found" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ success: false, error: "Invalid password" });

    const token = jwt.sign({ id: user._id, role: user.role }, SECRET, { expiresIn: '7d' });
    res.json({ success: true, token, user });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Google OAuth Login/Signup (Citizens Only)
app.post('/api/auth/google', async (req, res) => {
  const { credential } = req.body;
  if (!credential) return res.status(400).json({ success: false, error: 'No credential provided' });

  try {
    // Verify the Google ID token
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    const { email, name, picture, sub: googleId } = payload;

    // Find or create the citizen user
    let user = await User.findOne({ email: email.toLowerCase() });
    const isNewUser = !user;

    if (isNewUser) {
      // Auto-create as citizen
      const randomPw = await bcrypt.hash(googleId + SECRET, 10); // inaccessible password
      user = await User.create({
        name: name || email.split('@')[0],
        email: email.toLowerCase(),
        password: randomPw,
        role: 'citizen',
        avatar: name?.[0]?.toUpperCase() || 'G',
        googleId,
        picture: picture || '',
        state: '',
        district: '',
        phone: '',
      });
    } else if (!user.googleId) {
      // Existing email user — link Google account
      user.googleId = googleId;
      if (picture && !user.picture) user.picture = picture;
      await user.save();
    }

    // Only allow citizens to use Google login
    if (user.role !== 'citizen') {
      return res.status(403).json({ success: false, error: 'Google login is for citizens only. Staff must use email/password.' });
    }

    const token = jwt.sign({ id: user._id, role: user.role }, SECRET, { expiresIn: '7d' });
    const userToReturn = user.toObject();
    delete userToReturn.password;
    res.json({ success: true, token, user: userToReturn, isNewUser });
  } catch (err) {
    console.error('Google auth error:', err.message);
    res.status(401).json({ success: false, error: 'Google verification failed. Please try again.' });
  }
});

// Verify Token
app.get('/api/auth/me', async (req, res) => {
  const token = req.headers['authorization'];
  if (!token) return res.status(401).json({ success: false });

  try {
    const decoded = jwt.verify(token, SECRET);
    const user = await User.findById(decoded.id).select('-password');
    res.json({ success: true, user });
  } catch (err) {
    res.status(401).json({ success: false });
  }
});

// --- COMPLAINTS ENDPOINTS ---

app.get('/api/complaints', async (req, res) => {
  try {
    const complaints = await Complaint.find({}).sort({ createdAt: -1 });
    res.json(complaints);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/complaints', upload.single('imageFile'), async (req, res) => {
  try {
    const data = JSON.parse(req.body.data);
    const imageUrl = req.file ? `http://localhost:${process.env.PORT || 5001}/uploads/${req.file.filename}` : null;

    const freshComp = await Complaint.create({
      cid: "JV-" + Math.random().toString(36).substr(2, 6).toUpperCase(),
      userId: data.userId || null,
      title: data.title,
      desc: data.desc || data.description,
      category: data.category,
      status: 'pending',
      priority: data.priority,
      state: data.state,
      district: data.district,
      imageUrl: imageUrl,
      timeline: [{ status: 'submitted', note: 'Issue reported' }]
    });

    res.json({ success: true, complaint: freshComp });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.patch('/api/complaints/:cid', async (req, res) => {
  const { cid } = req.params;
  const updates = { ...req.body };
  const { status, note } = updates;
  
  try {
    const setQuery = { ...updates };
    // If status is resolved, also save the final note to resolutionNote for display
    if (status === 'resolved') setQuery.resolutionNote = note;

    const updated = await Complaint.findOneAndUpdate(
      { cid },
      {
        $set: setQuery,
        $push: { timeline: { status, note, date: new Date() } }
      },
      { new: true }
    );
  if (!updated) return res.status(404).json({ success: false, error: 'Complaint not found' });
  
  // --- Auto-create a persistent notification for feedback-worthy status changes ---
  const feedbackStatuses = ['resolved', 'rejected', 'verified', 'assigned', 'worker_assigned'];
  if (feedbackStatuses.includes(status)) {
    const typeMap = { resolved: 'success', rejected: 'danger', verified: 'info', assigned: 'info', worker_assigned: 'info' };
    const titleMap = {
      resolved: `✅ Complaint Resolved`,
      rejected: `❌ Complaint Rejected`,
      verified: `🔍 Complaint Verified`,
      assigned: `📋 Complaint Assigned`,
      worker_assigned: `👷 Worker Assigned`,
    };
    await Notification.create({
      type: typeMap[status] || 'info',
      title: titleMap[status] || `Status Update`,
      message: `[${updated.cid}] "${updated.title}" → ${status.toUpperCase()}${note ? ': ' + note : ''}`,
      cid: updated.cid,
      meta: { state: updated.state, district: updated.district, status },
    });
  }

  res.json({ success: true, complaint: updated });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.delete('/api/complaints/:cid', async (req, res) => {
  try {
    const deleted = await Complaint.findOneAndDelete({ cid: req.params.cid });
    if (!deleted) return res.status(404).json({ success: false });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// --- USER MANAGEMENT (Admin) ---
app.get('/api/users', async (req, res) => {
  try {
    const users = await User.find({}).select('-password');
    res.json(users);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Update user (name, role, state, district, permissions, password override)
app.patch('/api/users/:id', async (req, res) => {
  try {
    const updates = { ...req.body };
    // Handle password change if provided
    if (updates.newPassword && updates.newPassword.trim() !== '') {
      updates.password = await bcrypt.hash(updates.newPassword, 10);
    }
    delete updates.newPassword;
    delete updates._id;  // never overwrite _id
    delete updates.__v;
    const updated = await User.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true }
    ).select('-password');
    if (!updated) return res.status(404).json({ success: false, error: 'User not found' });
    res.json({ success: true, user: updated });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Delete user
app.delete('/api/users/:id', async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// --- LOGS (Security Audit Trail derived from complaint timelines) ---
app.get('/api/logs', async (req, res) => {
  try {
    const complaints = await Complaint.find({})
      .sort({ updatedAt: -1 })
      .limit(200)
      .select('cid title status timeline updatedAt');

    const logs = [];
    complaints.forEach(c => {
      (c.timeline || []).slice().reverse().forEach(t => {
        const status = (t.status || '').toLowerCase();
        const category = ['rejected', 'escalated'].includes(status) ? 'Danger'
          : ['resolved'].includes(status) ? 'Success'
          : 'Info';
        logs.push({
          date: t.date || c.updatedAt,
          category,
          message: `[${c.cid}] "${c.title}" → ${(t.status || '').toUpperCase()}${t.note ? ': ' + t.note : ''}`,
          user: 'System',
        });
      });
    });
    logs.sort((a, b) => new Date(b.date) - new Date(a.date));
    res.json(logs.slice(0, 100));
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// --- NOTIFICATIONS (Persistent DB-backed, newest first, auto-delete 15d via TTL) ---
app.get('/api/notifications', async (req, res) => {
  try {
    // Also auto-clean any older than 15 days as backup (TTL may have delay)
    const cutoff = new Date(Date.now() - 15 * 24 * 60 * 60 * 1000);
    await Notification.deleteMany({ createdAt: { $lt: cutoff } });

    const notifs = await Notification.find({}).sort({ createdAt: -1 }).limit(50);
    res.json(notifs);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Mark notification as read / dismiss
app.delete('/api/notifications/:id', async (req, res) => {
  try {
    await Notification.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Mark ALL notifications as read
app.patch('/api/notifications/mark-all-read', async (req, res) => {
  try {
    await Notification.updateMany({}, { $set: { read: true } });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// --- ACTIVE USER HEARTBEAT ---
app.post('/api/heartbeat', async (req, res) => {
  const token = req.headers['authorization'];
  if (!token) return res.status(401).json({ success: false });
  try {
    const decoded = jwt.verify(token, SECRET);
    const user = await User.findById(decoded.id).select('name email role state district avatar');
    if (user) {
      activeUsers.set(user._id.toString(), {
        lastSeen: Date.now(),
        name: user.name,
        email: user.email,
        role: user.role,
        state: user.state || '',
        district: user.district || '',
        avatar: user.avatar || user.name?.[0]?.toUpperCase() || '?',
      });
    }
    res.json({ success: true });
  } catch (err) {
    res.status(401).json({ success: false });
  }
});

app.get('/api/active-users', async (req, res) => {
  const now = Date.now();
  const list = [];
  for (const [uid, data] of activeUsers) {
    if (now - data.lastSeen <= PRESENCE_TIMEOUT_MS) {
      list.push({ _id: uid, ...data, lastSeen: data.lastSeen });
    }
  }
  res.json({ count: list.length, users: list });
});

// Server Listen
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Jan Vanni 100% Private Backend Running on http://localhost:${PORT}`);
});
