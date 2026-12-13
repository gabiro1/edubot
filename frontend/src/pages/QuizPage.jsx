import { ArrowLeft, ArrowRight, CheckCircle2, ListChecks, RotateCcw, Trophy } from 'lucide-react';
import { useState } from 'react';

import { quizzesApi } from '../lib/api.js';
import { Button } from '../components/Button.jsx';
import { StatusMessage } from '../components/StatusMessage.jsx';

const difficulties = ['Beginner', 'Intermediate', 'Advanced'];

export function QuizPage() {
  const [form, setForm] = useState({ subject: '', topic: '', difficulty: 'Beginner', numberOfQuestions: 5 });
  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [result, setResult] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  function updateForm(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: name === 'numberOfQuestions' ? Number(value) : value }));
  }

  async function generateQuiz(event) {
    event.preventDefault();
    if (!form.subject.trim() || !form.topic.trim()) {
      setError('Add a subject and topic so EduBot can build a focused quiz.');
      return;
    }

    setError('');
    setIsGenerating(true);
    try {
      const response = await quizzesApi.generate(form);
      setQuiz(response.quiz);
      setAnswers({});
      setCurrentIndex(0);
      setResult(null);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsGenerating(false);
    }
  }

  function selectAnswer(questionId, selectedAnswer) {
    setAnswers((current) => ({ ...current, [questionId]: selectedAnswer }));
  }

  async function submitQuiz() {
    if (!quiz || isSubmitting) {
      return;
    }

    if (Object.keys(answers).length !== quiz.questions.length) {
      setError('Choose an answer for every question before submitting.');
      return;
    }

    setError('');
    setIsSubmitting(true);
    try {
      const response = await quizzesApi.submit({
        quizId: quiz.quizId,
        answers: quiz.questions.map((question) => ({ questionId: question.questionId, selectedAnswer: answers[question.questionId] }))
      });
      setResult(response);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  function resetQuiz() {
    setQuiz(null);
    setResult(null);
    setAnswers({});
    setCurrentIndex(0);
    setError('');
  }

  if (result && quiz) {
    return <QuizResults result={result} quiz={quiz} onReset={resetQuiz} />;
  }

  return (
    <div className="mx-auto w-full max-w-[1040px] px-4 pb-10 pt-6 sm:px-6 lg:px-8 lg:pt-2">
      <header className="max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-[0.13em] text-[var(--primary-600)]">Quiz Me</p>
        <h1 className="mt-2 text-3xl font-bold tracking-[-0.045em] text-[var(--text)] sm:text-4xl">See what you understand.</h1>
        <p className="mt-4 text-base leading-7 text-[var(--text-secondary)]">Choose a topic and let EduBot create a short knowledge check. The answer key stays hidden until you submit.</p>
      </header>

      {!quiz ? (
        <form onSubmit={generateQuiz} className="mt-10 max-w-2xl rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-7">
          <div className="grid size-11 place-items-center rounded-xl bg-[var(--primary-100)] text-[var(--primary-700)]"><ListChecks size={21} aria-hidden="true" /></div>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <label className="block sm:col-span-2"><span className="mb-2 block text-sm font-semibold text-[var(--text)]">Subject</span><input name="subject" value={form.subject} onChange={updateForm} className="field" placeholder="e.g. Biology" maxLength={100} /></label>
            <label className="block sm:col-span-2"><span className="mb-2 block text-sm font-semibold text-[var(--text)]">Topic</span><input name="topic" value={form.topic} onChange={updateForm} className="field" placeholder="e.g. Photosynthesis" maxLength={200} /></label>
            <label className="block"><span className="mb-2 block text-sm font-semibold text-[var(--text)]">Difficulty</span><select name="difficulty" value={form.difficulty} onChange={updateForm} className="field">{difficulties.map((difficulty) => <option key={difficulty}>{difficulty}</option>)}</select></label>
            <label className="block"><span className="mb-2 block text-sm font-semibold text-[var(--text)]">Questions</span><select name="numberOfQuestions" value={form.numberOfQuestions} onChange={updateForm} className="field">{[3, 5, 8, 10, 15, 20].map((count) => <option key={count} value={count}>{count} questions</option>)}</select></label>
          </div>
          {error && <StatusMessage className="mt-5" type="error">{error}</StatusMessage>}
          <Button type="submit" className="mt-6 w-full sm:w-auto" loading={isGenerating} icon={ListChecks}>Generate quiz</Button>
        </form>
      ) : (
        <section className="mt-10 max-w-3xl">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div><p className="text-sm font-semibold text-[var(--text)]">{quiz.subject} · {quiz.topic}</p><p className="mt-1 text-xs text-[var(--text-secondary)]">{quiz.difficulty} · Question {currentIndex + 1} of {quiz.questions.length}</p></div>
            <button type="button" onClick={resetQuiz} className="inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]"><RotateCcw size={16} aria-hidden="true" />Start over</button>
          </div>
          <div className="mb-6 h-1.5 overflow-hidden rounded-full bg-[var(--border)]"><div className="h-full rounded-full bg-[var(--primary-600)] transition-[width] duration-200" style={{ width: `${((currentIndex + 1) / quiz.questions.length) * 100}%` }} /></div>
          <QuizQuestion question={quiz.questions[currentIndex]} selectedAnswer={answers[quiz.questions[currentIndex].questionId]} onSelect={selectAnswer} />
          {error && <StatusMessage className="mt-5" type="error">{error}</StatusMessage>}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <Button variant="secondary" disabled={currentIndex === 0} onClick={() => setCurrentIndex((index) => index - 1)} icon={ArrowLeft}>Previous</Button>
            {currentIndex < quiz.questions.length - 1 ? <Button onClick={() => setCurrentIndex((index) => index + 1)} icon={ArrowRight}>Next question</Button> : <Button onClick={submitQuiz} loading={isSubmitting} icon={CheckCircle2}>Submit quiz</Button>}
          </div>
          <div className="mt-5 flex flex-wrap gap-2" aria-label="Quiz question navigation">
            {quiz.questions.map((question, index) => <button key={question.questionId} type="button" onClick={() => setCurrentIndex(index)} aria-label={`Go to question ${index + 1}`} aria-current={index === currentIndex ? 'step' : undefined} className={`grid size-9 place-items-center rounded-lg text-xs font-bold transition-colors ${index === currentIndex ? 'bg-[var(--primary-600)] text-white' : answers[question.questionId] !== undefined ? 'bg-[var(--success-bg)] text-[var(--success)]' : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:border-[var(--primary-300)]'}`}>{index + 1}</button>)}
          </div>
        </section>
      )}
    </div>
  );
}

function QuizQuestion({ question, selectedAnswer, onSelect }) {
  return (
    <article className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-7">
      <h2 className="text-xl font-bold leading-8 tracking-[-0.02em] text-[var(--text)]">{question.question}</h2>
      <div className="mt-7 space-y-3">
        {question.options.map((option, index) => {
          const selected = selectedAnswer === index;
          return <button key={option} type="button" onClick={() => onSelect(question.questionId, index)} className={`flex min-h-14 w-full items-center gap-3 rounded-xl border px-4 text-left text-sm font-medium transition-colors duration-150 ${selected ? 'border-[var(--primary-600)] bg-[var(--primary-100)] text-[var(--primary-700)]' : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:border-[var(--primary-300)] hover:text-[var(--text)]'}`} aria-pressed={selected}><span className={`grid size-7 shrink-0 place-items-center rounded-full border text-xs font-bold ${selected ? 'border-[var(--primary-600)] bg-[var(--primary-600)] text-white' : 'border-[var(--border-strong)] text-[var(--text-tertiary)]'}`}>{String.fromCharCode(65 + index)}</span><span>{option}</span></button>;
        })}
      </div>
    </article>
  );
}

function QuizResults({ result, quiz, onReset }) {
  return (
    <div className="mx-auto w-full max-w-[1040px] px-4 pb-10 pt-6 sm:px-6 lg:px-8 lg:pt-2">
      <div className="max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-[0.13em] text-[var(--primary-600)]">Quiz complete</p>
        <h1 className="mt-2 text-3xl font-bold tracking-[-0.045em] text-[var(--text)]">A useful checkpoint.</h1>
        <p className="mt-4 text-base leading-7 text-[var(--text-secondary)]">Review the explanations below, especially for questions that felt uncertain.</p>
      </div>
      <section className="mt-9 grid gap-4 sm:grid-cols-[180px_1fr]" aria-label="Quiz score">
        <div className="grid min-h-40 place-items-center rounded-2xl bg-[var(--primary-600)] p-5 text-center text-white"><Trophy size={24} aria-hidden="true" /><span className="mt-2 block text-4xl font-bold tracking-[-0.05em]">{result.percentage}%</span><span className="mt-1 text-sm text-white/75">{result.score} of {result.totalQuestions} correct</span></div>
        <div className="flex flex-col justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"><p className="text-sm font-bold text-[var(--text)]">Your feedback</p><p className="mt-2 text-sm leading-7 text-[var(--text-secondary)]">{result.feedback}</p><Button variant="secondary" className="mt-5 self-start" onClick={onReset} icon={RotateCcw}>Try another quiz</Button></div>
      </section>
      <section className="mt-8 space-y-4" aria-labelledby="review-heading"><h2 id="review-heading" className="text-xl font-bold text-[var(--text)]">Review your answers</h2>{result.results.map((item, index) => <article key={item.questionId} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"><div className="flex items-start gap-3"><span className={`grid size-7 shrink-0 place-items-center rounded-full ${item.isCorrect ? 'bg-[var(--success-bg)] text-[var(--success)]' : 'bg-[var(--danger-bg)] text-[var(--danger)]'}`}>{item.isCorrect ? <CheckCircle2 size={16} aria-hidden="true" /> : <span className="text-sm font-bold">{index + 1}</span>}</span><div><h3 className="font-bold leading-6 text-[var(--text)]">{item.question}</h3><p className="mt-2 text-sm text-[var(--text-secondary)]">Your answer: {item.selectedAnswer === null ? 'Not answered' : item.options[item.selectedAnswer]}</p><p className="mt-1 text-sm font-semibold text-[var(--success)]">Correct answer: {item.options[item.correctAnswer]}</p><p className="mt-3 border-t border-[var(--border)] pt-3 text-sm leading-6 text-[var(--text-secondary)]">{item.explanation}</p></div></div></article>)}</section>
    </div>
  );
}
