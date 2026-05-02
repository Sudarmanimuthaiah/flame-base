const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');
const { auth } = require('../middleware/auth');

const SECRET = process.env.JWT_SECRET || 'secret123';

async function log(userId, action, detail) {
  try { await ActivityLog.create({ userId, action, detail }); } catch(e) {}
}

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ msg: 'Please fill all fields' });
    if (password.length < 6) return res.status(400).json({ msg: 'Password must be at least 6 characters' });

    if (await User.findOne({ email: email.toLowerCase() }))
      return res.status(400).json({ msg: 'Email already registered' });

    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({ name: name.trim(), email: email.toLowerCase().trim(), password: hash });

    await log(user._id, 'REGISTER', 'Account created');
    const token = jwt.sign({ id: user._id }, SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (err) { res.status(500).json({ msg: err.message }); }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(400).json({ msg: 'Invalid credentials' });
    if (!user.isActive) return res.status(403).json({ msg: 'Account has been deactivated' });

    if (!await bcrypt.compare(password, user.password))
      return res.status(400).json({ msg: 'Invalid credentials' });

    user.lastLogin = new Date();
    await user.save();
    await log(user._id, 'LOGIN', 'User logged in');

    const token = jwt.sign({ id: user._id }, SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role, avatar: user.avatar, bio: user.bio } });
  } catch (err) { res.status(500).json({ msg: err.message }); }
});

// GET /api/auth/me
router.get('/me', auth, async (req, res) => {
  const user = await User.findById(req.user._id).select('-password');
  res.json({ user });
});

// PUT /api/auth/profile
router.put('/profile', auth, async (req, res) => {
  try {
    const { name, bio, avatar } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { name: name || req.user.name, bio: bio || '', avatar: avatar || null },
      { new: true }
    ).select('-password');
    await log(req.user._id, 'PROFILE_UPDATE', 'Profile updated');
    res.json({ user });
  } catch (err) { res.status(500).json({ msg: err.message }); }
});

// PUT /api/auth/password
router.put('/password', auth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) return res.status(400).json({ msg: 'Both fields required' });
    if (newPassword.length < 6) return res.status(400).json({ msg: 'Min 6 characters' });

    const user = await User.findById(req.user._id);
    if (!await bcrypt.compare(currentPassword, user.password))
      return res.status(400).json({ msg: 'Current password is incorrect' });

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
    await log(req.user._id, 'PASSWORD_CHANGE', 'Password changed');
    res.json({ msg: 'Password updated successfully' });
  } catch (err) { res.status(500).json({ msg: err.message }); }
});

// GET /api/auth/activity
router.get('/activity', auth, async (req, res) => {
  const logs = await ActivityLog.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(20);
  res.json(logs);
});

module.exports = router;
