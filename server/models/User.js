const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name:         { type: String, required: true, trim: true },
  email:        { type: String, required: true, unique: true, lowercase: true, trim: true },
  password:     { type: String, required: true },
  role:         { type: String, enum: ['user', 'admin'], default: 'user' },
  avatar:       { type: String, default: null },
  bio:          { type: String, default: '' },
  storageUsed:  { type: Number, default: 0 },
  storageLimit: { type: Number, default: 1073741824 }, // 1GB default
  isActive:     { type: Boolean, default: true },
  lastLogin:    { type: Date, default: null },
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
