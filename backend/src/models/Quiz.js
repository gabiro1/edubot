import mongoose from 'mongoose';

const quizQuestionSchema = new mongoose.Schema({
  questionId: {
    type: String,
    required: true,
    trim: true
  },
  question: {
    type: String,
    required: true,
    trim: true,
    maxlength: 1_000
  },
  options: {
    type: [String],
    required: true,
    validate: {
      validator: (options) => options.length === 4 && options.every((option) => option.trim()),
      message: 'Each quiz question must have exactly four non-empty options.'
    }
  },
  correctAnswer: {
    type: Number,
    required: true,
    min: 0,
    max: 3,
    select: false
  },
  explanation: {
    type: String,
    required: true,
    trim: true,
    maxlength: 2_000,
    select: false
  }
}, { _id: false });

const answerSchema = new mongoose.Schema({
  questionId: {
    type: String,
    required: true
  },
  selectedAnswer: {
    type: Number,
    required: true,
    min: 0,
    max: 3
  }
}, { _id: false });

const attemptSchema = new mongoose.Schema({
  attemptId: {
    type: String,
    required: true
  },
  answers: {
    type: [answerSchema],
    required: true
  },
  score: {
    type: Number,
    required: true,
    min: 0
  },
  totalQuestions: {
    type: Number,
    required: true,
    min: 1
  },
  percentage: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  },
  feedback: {
    type: String,
    required: true,
    maxlength: 500
  },
  submittedAt: {
    type: Date,
    default: Date.now
  }
}, { _id: false });

const quizSchema = new mongoose.Schema({
  quizId: {
    type: String,
    required: true,
    unique: true,
    index: true,
    trim: true,
    maxlength: 100
  },
  subject: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  topic: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  difficulty: {
    type: String,
    required: true,
    enum: ['Beginner', 'Intermediate', 'Advanced']
  },
  questions: {
    type: [quizQuestionSchema],
    required: true,
    validate: {
      validator: (questions) => questions.length >= 1 && questions.length <= 20,
      message: 'A quiz must contain between one and twenty questions.'
    }
  },
  attempts: {
    type: [attemptSchema],
    default: []
  },
  expiresAt: {
    type: Date,
    default: () => new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
    index: { expires: 0 }
  }
}, {
  timestamps: true,
  versionKey: false
});

export default mongoose.models.Quiz || mongoose.model('Quiz', quizSchema);
