import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.utils.js';
import {
  readEnum,
  readIdentifier,
  readInteger,
  readString
} from '../utils/validation.utils.js';
import { generateQuiz, QUIZ_DIFFICULTIES, submitQuiz } from '../services/quiz.service.js';

export const generateQuizController = asyncHandler(async (req, res) => {
  const subject = readString(req.body?.subject, 'subject', { maxLength: 100 });
  const topic = readString(req.body?.topic, 'topic', { maxLength: 200 });
  const difficulty = readEnum(req.body?.difficulty, 'difficulty', QUIZ_DIFFICULTIES);
  const numberOfQuestions = readInteger(req.body?.numberOfQuestions, 'numberOfQuestions', {
    min: 1,
    max: 20
  });

  const quiz = await generateQuiz({ subject, topic, difficulty, numberOfQuestions });
  sendSuccess(res, { quiz }, 201);
});

export const submitQuizController = asyncHandler(async (req, res) => {
  const quizId = readIdentifier(req.body?.quizId, 'quizId');
  const result = await submitQuiz({
    quizId,
    answers: req.body?.answers
  });

  sendSuccess(res, result);
});
