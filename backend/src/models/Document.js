import mongoose from 'mongoose';

const documentSchema = new mongoose.Schema({
  documentId: {
    type: String,
    required: true,
    unique: true,
    index: true,
    trim: true,
    maxlength: 100
  },
  filename: {
    type: String,
    required: true,
    trim: true,
    maxlength: 255
  },
  extractedText: {
    type: String,
    default: '',
    maxlength: 500_000
  },
  mimeType: {
    type: String,
    required: true,
    enum: [
      'application/pdf',
      'text/plain',
      'text/markdown',
      'text/csv',
      'application/json',
      'text/html',
      'application/xml',
      'text/xml',
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif'
    ]
  },
  fileData: {
    type: Buffer,
    required: false,
    select: false
  },
  fileSize: {
    type: Number,
    required: true,
    min: 1
  },
  expiresAt: {
    type: Date,
    default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    index: { expires: 0 }
  }
}, {
  timestamps: true,
  versionKey: false
});

export default mongoose.models.Document || mongoose.model('Document', documentSchema);
