const router = require('express').Router();
const User = require('../models/User');
const File = require('../models/File');
const Document = require('../models/Document');
const ActivityLog = require('../models/ActivityLog');
const { auth, adminOnly } = require('../middleware/auth');

router.use(auth, adminOnly);

router.get('/users', async (req, res) => {
  const users = await User.find().select('-password').sort({ createdAt: -1 });
  const usersWithStats = await Promise.all(users.map(async u => {
    const fileCount = await File.countDocuments({ userId: u._id });
    const docCount  = await Document.countDocuments({ userId: u._id });
    return { ...u.toObject(), fileCount, docCount };
  }));
  res.json(usersWithStats);
});

router.get('/stats', async (req, res) => {
  const [userCount, fileCount, docCount, storageAgg] = await Promise.all([
    User.countDocuments(),
    File.countDocuments(),
    Document.countDocuments(),
    File.aggregate([{ $group: { _id: null, total: { $sum: '$size' } } }]),
  ]);
  const today = new Date(); today.setHours(0,0,0,0);
  const activeToday = await User.countDocuments({ lastLogin: { $gte: today } });
  res.json({ userCount, fileCount, docCount, totalStorage: storageAgg[0]?.total || 0, activeToday });
});

router.get('/activity', async (req, res) => {
  const logs = await ActivityLog.find().sort({ createdAt: -1 }).limit(50).populate('userId', 'name email');
  res.json(logs.map(l => ({ ...l.toObject(), userName: l.userId?.name, userEmail: l.userId?.email })));
});

router.put('/user/:id/role', async (req, res) => {
  const user = await User.findByIdAndUpdate(req.params.id, { role: req.body.role }, { new: true }).select('-password');
  if (!user) return res.status(404).json({ msg: 'User not found' });
  res.json(user);
});

router.put('/user/:id/status', async (req, res) => {
  if (req.params.id === req.user._id.toString()) return res.status(400).json({ msg: 'Cannot deactivate yourself' });
  await User.findByIdAndUpdate(req.params.id, { isActive: req.body.isActive });
  res.json({ msg: 'Status updated' });
});

router.put('/user/:id/storage', async (req, res) => {
  const limitBytes = parseInt(req.body.limitGB) * 1024 * 1024 * 1024;
  await User.findByIdAndUpdate(req.params.id, { storageLimit: limitBytes });
  res.json({ msg: 'Storage limit updated' });
});

router.delete('/user/:id', async (req, res) => {
  if (req.params.id === req.user._id.toString()) return res.status(400).json({ msg: 'Cannot delete yourself' });
  await User.findByIdAndDelete(req.params.id);
  await File.deleteMany({ userId: req.params.id });
  await Document.deleteMany({ userId: req.params.id });
  await ActivityLog.deleteMany({ userId: req.params.id });
  res.json({ msg: 'User deleted' });
});

module.exports = router;
