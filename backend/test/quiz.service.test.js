import assert from 'node:assert/strict';
import test from 'node:test';

import { scoreQuizAnswers } from '../src/services/quiz.service.js';

const questions = [
  {
    questionId: 'q1',
    question: 'Which process makes food in green plants?',
    options: ['Photosynthesis', 'Respiration', 'Digestion', 'Filtration'],
    correctAnswer: 0,
    explanation: 'Plants use photosynthesis to make food using light energy.'
  },
  {
    questionId: 'q2',
    question: 'What gas do plants use during photosynthesis?',
    options: ['Oxygen', 'Nitrogen', 'Carbon dioxide', 'Hydrogen'],
    correctAnswer: 2,
    explanation: 'Carbon dioxide is one of the raw materials used by plants.'
  }
];

test('scoreQuizAnswers calculates the score from stored answer keys', () => {
  const result = scoreQuizAnswers(questions, [
    { questionId: 'q1', selectedAnswer: 0 },
    { questionId: 'q2', selectedAnswer: 1 }
  ]);

  assert.equal(result.score, 1);
  assert.equal(result.totalQuestions, 2);
  assert.equal(result.percentage, 50);
  assert.equal(result.results[1].correctAnswer, 2);
  assert.equal(result.results[1].isCorrect, false);
});

test('scoreQuizAnswers marks omitted questions as unanswered', () => {
  const result = scoreQuizAnswers(questions, [
    { questionId: 'q1', selectedAnswer: 0 }
  ]);

  assert.equal(result.score, 1);
  assert.equal(result.results[1].selectedAnswer, null);
  assert.match(result.feedback, /unanswered/);
});

test('scoreQuizAnswers rejects unknown or duplicate question IDs', () => {
  assert.throws(
    () => scoreQuizAnswers(questions, [{ questionId: 'unknown', selectedAnswer: 0 }]),
    { code: 'INVALID_INPUT' }
  );

  assert.throws(
    () => scoreQuizAnswers(questions, [
      { questionId: 'q1', selectedAnswer: 0 },
      { questionId: 'q1', selectedAnswer: 0 }
    ]),
    { code: 'INVALID_INPUT' }
  );
});
