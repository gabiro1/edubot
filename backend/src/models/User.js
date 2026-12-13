import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
    maxlength: 254
  },
  passwordHash: {
    type: String
  },
  passwordSalt: {
    type: String
  },
  googleId: {
    type: String,
    unique: true,
    sparse: true
  },
  passwordResetTokenHash: {
    type: String
  },
  passwordResetExpiresAt: {
    type: Date
  }
}, { timestamps: true });

export default mongoose.models.User || mongoose.model('User', userSchema);
