const mongoose = require('mongoose');

const fileSchema = new mongoose.Schema({
  userId:       { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  originalName: { type: String, required: true },
  fileName:     { type: String, required: true },
  url:          { type: String, required: true },
  size:         { type: Number, required: true },
  mimeType:     { type: String },
  cloudinaryId: { type: String },
  isPublic:     { type: Boolean, default: false },
  downloads:    { type: Number, default: 0 },
}, { timestamps: true });

module.exports = mongoose.model('File', fileSchema);
