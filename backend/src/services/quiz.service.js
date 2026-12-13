import { randomUUID } from 'node:crypto';

import Quiz from '../models/Quiz.js';
import { AppError } from '../middleware/error.middleware.js';
import { generateQuizData } from './ai.service.js';

export const QUIZ_DIFFICULTIES = ['Beginner', 'Intermediate', 'Advanced'];
const MAX_ATTEMPTS_PER_QUIZ = 50;

function buildFeedback(percentage, unansweredCount) {
  let feedback;

  if (percentage >= 80) {
    feedback = 'Excellent work. Review the explanations to strengthen your understanding.';
  } else if (percentage >= 60) {
    feedback = 'Good effort. Review the questions you missed and try the topic again.';
  } else {
    feedback = 'Keep practicing. Revisit the topic and use the explanations to build your understanding.';
  }

  if (unansweredCount > 0) {
    feedback += ` You left ${unansweredCount} question${unansweredCount === 1 ? '' : 's'} unanswered.`;
  }

  return feedback;
}

function normalizeAnswers(questions, answers) {
  if (!Array.isArray(answers) || answers.length < 1 || answers.length > questions.length) {
    throw new AppError(
      `answers must contain between 1 and ${questions.length} answer(s).`,
      400,
      'INVALID_INPUT'
    );
  }

  const questionIds = new Set(questions.map((question) => question.questionId));
  const seenQuestionIds = new Set();

  return answers.map((answer) => {
    if (!answer || typeof answer !== 'object') {
      throw new AppError('Each answer must be an object.', 400, 'INVALID_INPUT');
    }

    const { questionId, selectedAnswer } = answer;

    if (
      typeof questionId !== 'string' ||
      !questionIds.has(questionId) ||
      seenQuestionIds.has(questionId)
    ) {
      throw new AppError('Each answer must reference a unique quiz question.', 400, 'INVALID_INPUT');
    }

    if (!Number.isInteger(selectedAnswer) || selectedAnswer < 0 || selectedAnswer > 3) {
      throw new AppError('selectedAnswer must be an integer between 0 and 3.', 400, 'INVALID_INPUT');
    }

    seenQuestionIds.add(questionId);
    return { questionId, selectedAnswer };
  });
}

export function scoreQuizAnswers(questions, answers) {
  const normalizedAnswers = normalizeAnswers(questions, answers);
  const answerMap = new Map(
    normalizedAnswers.map((answer) => [answer.questionId, answer.selectedAnswer])
  );
  let score = 0;
  let unansweredCount = 0;

  const results = questions.map((question) => {
    const selectedAnswer = answerMap.has(question.questionId)
      ? answerMap.get(question.questionId)
      : null;
    const isCorrect = selectedAnswer !== null && selectedAnswer === question.correctAnswer;

    if (selectedAnswer === null) {
      unansweredCount += 1;
    }

    if (isCorrect) {
      score += 1;
    }

    return {
      questionId: question.questionId,
      question: question.question,
      options: question.options,
      selectedAnswer,
      correctAnswer: question.correctAnswer,
      isCorrect,
      explanation: question.explanation
    };
  });

  const totalQuestions = questions.length;
  const percentage = Math.round((score / totalQuestions) * 100);
  const feedback = buildFeedback(percentage, unansweredCount);

  return {
    score,
    totalQuestions,
    percentage,
    feedback,
    results,
    answers: normalizedAnswers
  };
}

function toPublicQuiz(quiz) {
  return {
    quizId: quiz.quizId,
    subject: quiz.subject,
    topic: quiz.topic,
    difficulty: quiz.difficulty,
    questions: quiz.questions.map((question) => ({
      questionId: question.questionId,
      question: question.question,
      options: question.options
    }))
  };
}

export async function generateQuiz({ subject, topic, difficulty, numberOfQuestions }) {
  const generatedQuiz = await generateQuizData({
    subject,
    topic,
    difficulty,
    numberOfQuestions
  });

  const quiz = await Quiz.create({
    quizId: `quiz_${randomUUID()}`,
    subject,
    topic,
    difficulty,
    questions: generatedQuiz.questions.map((question) => ({
      questionId: `q_${randomUUID()}`,
      ...question
    }))
  });

  return toPublicQuiz(quiz);
}

export async function submitQuiz({ quizId, answers }) {
  const quiz = await Quiz.findOne({ quizId })
    .select('+questions.correctAnswer +questions.explanation');

  if (!quiz) {
    throw new AppError('The requested quiz was not found.', 404, 'QUIZ_NOT_FOUND');
  }

  const result = scoreQuizAnswers(quiz.questions, answers);
  const attempt = {
    attemptId: `attempt_${randomUUID()}`,
    answers: result.answers,
    score: result.score,
    totalQuestions: result.totalQuestions,
    percentage: result.percentage,
    feedback: result.feedback,
    submittedAt: new Date()
  };

  quiz.attempts = [...quiz.attempts.slice(-(MAX_ATTEMPTS_PER_QUIZ - 1)), attempt];
  await quiz.save();

  return {
    quizId: quiz.quizId,
    attemptId: attempt.attemptId,
    score: result.score,
    totalQuestions: result.totalQuestions,
    percentage: result.percentage,
    feedback: result.feedback,
    results: result.results
  };
}

export { buildFeedback, normalizeAnswers, toPublicQuiz };
