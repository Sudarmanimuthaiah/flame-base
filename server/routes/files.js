const router = require('express').Router();
const multer = require('multer');
const streamifier = require('streamifier');
const cloudinary = require('../cloudinary');
const File = require('../models/File');
const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');
const { auth } = require('../middleware/auth');

// ✅ memoryStorage = NO files ever touch disk
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB
});

// Stream buffer directly to Cloudinary — no temp files
function streamToCloudinary(buffer, originalName, userId) {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: `flamebase/${userId}`,
        resource_type: 'auto',       // handles images, videos, PDFs, etc.
        use_filename: true,
        unique_filename: true,
        overwrite: false,
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );
    // Pipe the in-memory buffer straight to Cloudinary
    streamifier.createReadStream(buffer).pipe(uploadStream);
  });
}

// POST /api/files/upload
router.post('/upload', auth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ msg: 'No file uploaded' });

    // Check quota
    const user = await User.findById(req.user._id);
    if (user.storageUsed + req.file.size > user.storageLimit)
      return res.status(400).json({ msg: `Storage quota exceeded. You have ${formatBytes(user.storageLimit - user.storageUsed)} remaining.` });

    // 🚀 Stream directly to Cloudinary — nothing written to disk
    const result = await streamToCloudinary(req.file.buffer, req.file.originalname, req.user._id.toString());

    // Save metadata only to MongoDB
    const file = await File.create({
      userId:       req.user._id,
      originalName: req.file.originalname,
      fileName:     result.public_id,
      url:          result.secure_url,
      size:         req.file.size,
      mimeType:     req.file.mimetype,
      cloudinaryId: result.public_id,
      isPublic:     req.body.isPublic === 'true',
    });

    // Update user storage counter in MongoDB
    await User.findByIdAndUpdate(req.user._id, { $inc: { storageUsed: req.file.size } });
    await ActivityLog.create({ userId: req.user._id, action: 'FILE_UPLOAD', detail: `Uploaded: ${req.file.originalname}` });

    res.json(file);
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ msg: err.message });
  }
});

// GET /api/files — user's own files
router.get('/', auth, async (req, res) => {
  const files = await File.find({ userId: req.user._id }).sort({ createdAt: -1 });
  res.json(files);
});

// GET /api/files/public — all public files from all users
router.get('/public', auth, async (req, res) => {
  const files = await File.find({ isPublic: true })
    .sort({ createdAt: -1 })
    .limit(50)
    .populate('userId', 'name');
  res.json(files.map(f => ({ ...f.toObject(), ownerName: f.userId?.name })));
});

// PUT /api/files/:id/visibility — toggle public/private
router.put('/:id/visibility', auth, async (req, res) => {
  const file = await File.findOne({ _id: req.params.id, userId: req.user._id });
  if (!file) return res.status(404).json({ msg: 'File not found' });
  file.isPublic = !file.isPublic;
  await file.save();
  res.json({ isPublic: file.isPublic });
});

// DELETE /api/files/:id — delete from Cloudinary AND MongoDB
router.delete('/:id', auth, async (req, res) => {
  try {
    const file = await File.findOne({ _id: req.params.id, userId: req.user._id });
    if (!file) return res.status(404).json({ msg: 'File not found' });

    // Delete from Cloudinary first
    if (file.cloudinaryId) {
      await cloudinary.uploader.destroy(file.cloudinaryId, { resource_type: 'auto' }).catch(() => {});
    }

    // Then remove from MongoDB
    await file.deleteOne();

    // Update storage counter
    await User.findByIdAndUpdate(req.user._id, { $inc: { storageUsed: -file.size } });
    await ActivityLog.create({ userId: req.user._id, action: 'FILE_DELETE', detail: `Deleted: ${file.originalName}` });

    res.json({ msg: 'File deleted from Cloudinary and database' });
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

function formatBytes(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  if (bytes < 1024 * 1024 * 1024) return (bytes / 1024 / 1024).toFixed(1) + ' MB';
  return (bytes / 1024 / 1024 / 1024).toFixed(2) + ' GB';
}

module.exports = router;
