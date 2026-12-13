import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  role: {
    type: String,
    enum: ['user', 'assistant'],
    required: true
  },
  content: {
    type: String,
    required: true,
    trim: true,
    maxlength: 10_000
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  attachment: {
    documentId: {
      type: String,
      trim: true,
      maxlength: 100
    },
    filename: {
      type: String,
      trim: true,
      maxlength: 255
    }
  }
}, { _id: false });

const conversationSchema = new mongoose.Schema({
  sessionId: {
    type: String,
    required: true,
    unique: true,
    index: true,
    trim: true,
    maxlength: 100
  },
  userId: {
    type: String,
    index: true,
    trim: true,
    maxlength: 100
  },
  title: {
    type: String,
    trim: true,
    maxlength: 200
  },
  messages: {
    type: [messageSchema],
    default: []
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

conversationSchema.index({ userId: 1, updatedAt: -1 });

export default mongoose.models.Conversation || mongoose.model('Conversation', conversationSchema);
