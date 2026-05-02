const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
  userId:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  collection: { type: String, required: true, trim: true },
  data:       { type: mongoose.Schema.Types.Mixed, required: true },
}, { timestamps: true, suppressReservedKeysWarning: true });

module.exports = mongoose.model('Document', documentSchema);
