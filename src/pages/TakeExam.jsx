
import React, { useEffect, useState, useRef } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  LoaderCircle,
  LogOut,
  CheckCircle2,
  Circle,
  Send,
  Trophy,
  Award,
  ClipboardCheck,
  Home,
  ListChecks,
  ShieldAlert,
  Timer,
  Clock
} from 'lucide-react';

import Brand from '../components/Brand';
import { supabase } from '../services/supabase';

export default function TakeExam() {
  const { examId } = useParams();
  const [searchParams] = useSearchParams();
  const accessCode = searchParams.get('code') || '';
  const navigate = useNavigate();

  const [exam, setExam] = useState(null);
  const [attemptId, setAttemptId] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [timedOut, setTimedOut] = useState(false);
  const [attemptStartedAt, setAttemptStartedAt] = useState(null);
  const [secondsRemaining, setSecondsRemaining] = useState(null);

  const [showSecurityWarning, setShowSecurityWarning] = useState(false);

  const warningLock = useRef(false);
  const submissionLock = useRef(false);
  const timeoutTriggered = useRef(false);

  // EXAM SECURITY WARNING
  useEffect(() => {
    if (!exam || result || timedOut) return;

    function handleVisibilityChange() {
      if (document.hidden) {
        warningLock.current = true;
      } else if (warningLock.current) {
        setShowSecurityWarning(true);
      }
    }

    function handleBlur() {
      warningLock.current = true;
    }

    function handleFocus() {
      if (warningLock.current) {
        setShowSecurityWarning(true);
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
    };
  }, [exam, result, timedOut]);

  function continueExam() {
    setShowSecurityWarning(false);
    warningLock.current = false;
  }

  // LOAD EXAMINATION
  useEffect(() => {
    let active = true;

    async function loadExam() {
      try {
        const { data, error: functionError } =
          await supabase.functions.invoke('start-exam', {
            body: { examId, accessCode }
          });

        if (functionError) throw functionError;

        if (!data?.success) {
          throw new Error(data?.error || 'Unable to load examination.');
        }

        if (active) {
          const durationMinutes = Number(
            data.exam?.duration_minutes ??
            data.exam?.duration ??
            data.durationMinutes
          );
          if (!Number.isFinite(durationMinutes) || durationMinutes < 1) {
            throw new Error('This examination has an invalid duration. Please contact your administrator.');
          }
          const normalizedExam = {
            ...data.exam,
            duration_minutes: durationMinutes,
          };

          const attemptKey = `zeez-exam-start-${data.attemptId}`;
          const storedStart = window.localStorage.getItem(attemptKey);
          const serverStart =
            data.startedAt ||
            data.attempt?.started_at ||
            data.attempt?.startedAt ||
            data.started_at;
          const parsedServerStart = serverStart ? new Date(serverStart).getTime() : NaN;
          const storedStartMs = storedStart ? new Date(storedStart).getTime() : NaN;
          const now = Date.now();
          const serverDeadline = parsedServerStart + durationMinutes * 60_000;
          const storedDeadline = storedStartMs + durationMinutes * 60_000;

          // A stale attempt timestamp must not make a newly opened exam expire immediately.
          const startMs = Number.isFinite(storedStartMs) && storedDeadline > now
            ? storedStartMs
            : Number.isFinite(parsedServerStart) && serverDeadline > now
              ? parsedServerStart
              : now;
          const normalizedStart = new Date(startMs).toISOString();
          window.localStorage.setItem(attemptKey, normalizedStart);

          setExam(normalizedExam);
          setAttemptId(data.attemptId);
          setQuestions(data.questions || []);
          setAttemptStartedAt(normalizedStart);
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Unable to load examination.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadExam();

    return () => {
      active = false;
    };
  }, [examId, accessCode]);

  // COUNTDOWN TIMER
  useEffect(() => {
    if (!exam || !attemptStartedAt || result || timedOut) {
      return undefined;
    }

    const deadline =
      new Date(attemptStartedAt).getTime() +
      Number(exam.duration_minutes) * 60_000;

    const updateClock = () => {
      const remaining = Math.max(
        0,
        Math.ceil((deadline - Date.now()) / 1000)
      );

      setSecondsRemaining(remaining);

      if (remaining === 0 && !timeoutTriggered.current) {
        timeoutTriggered.current = true;
        submitExam(true);
      }
    };

    updateClock();

    const interval = window.setInterval(updateClock, 1000);

    return () => window.clearInterval(interval);
  }, [exam, attemptStartedAt, result, timedOut]);

  async function logout() {
    await supabase.auth.signOut();
    navigate('/student/login');
  }

  function selectAnswer(questionId, optionLetter) {
    if (submitting || result || timedOut) return;

    setAnswers((previous) => ({
      ...previous,
      [questionId]: optionLetter
    }));
  }

  function getOptions(options) {
    if (Array.isArray(options)) return options;

    if (options && typeof options === 'object') {
      return Object.entries(options).map(([key, value]) => ({
        label: key,
        text: typeof value === 'string' ? value : value?.text || ''
      }));
    }

    return [];
  }

  // SUBMIT EXAMINATION
  async function submitExam(autoSubmit = false) {
    if (
      submissionLock.current ||
      result ||
      timedOut ||
      !attemptId
    ) {
      return;
    }

    const confirmed = autoSubmit || window.confirm(
      'Are you sure you want to submit this examination? You cannot change your answers after submission.'
    );

    if (!confirmed) return;

    submissionLock.current = true;
    setSubmitting(true);
    setError('');

    try {
      const { data, error: functionError } =
        await supabase.functions.invoke('submit-exam', {
          body: { attemptId, answers }
        });

      // Check the response body even when Supabase returns an HTTP error.
      if (functionError) {
        let responseBody = null;

        try {
          const response = functionError.context;

          if (response && typeof response.clone === 'function') {
            responseBody = await response.clone().json();
          }
        } catch {
          responseBody = null;
        }

        if (
          responseBody?.timedOut === true ||
          data?.timedOut === true
        ) {
          setTimedOut(true);
          setSecondsRemaining(0);
          setError('');
          return;
        }

        throw new Error(
          responseBody?.error ||
          functionError.message ||
          'Unable to submit examination.'
        );
      }

      if (data?.timedOut === true) {
        setTimedOut(true);
        setSecondsRemaining(0);
        setError('');
        return;
      }

      if (!data?.success) {
        throw new Error(
          data?.error || 'Unable to submit examination.'
        );
      }

      setResult(data.result);
    } catch (err) {
      setError(err.message || 'Submission failed. Please try again.');

      // Allow a manual retry if submission failed for another reason.
      submissionLock.current = false;
      timeoutTriggered.current = false;
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="screen-message">
        <LoaderCircle className="animate-spin" />
        Loading examination...
      </div>
    );
  }

  if (error && !exam) {
    return (
      <div className="dashboard-page">
        <main className="dashboard-main">
          <div className="alert-error">{error}</div>

          <button
            className="button"
            onClick={() => navigate('/student')}
          >
            Return to dashboard
          </button>
        </main>
      </div>
    );
  }

  if (!exam || questions.length === 0) {
    return (
      <div className="dashboard-page">
        <main className="dashboard-main">
          <h2>No questions available</h2>
          <p className="muted">
            This examination has no questions yet.
          </p>

          <button
            className="button"
            onClick={() => navigate('/student')}
          >
            Return to dashboard
          </button>
        </main>
      </div>
    );
  }

  const answeredCount = questions.filter(
    (question) => answers[question.id]
  ).length;

  // TIME EXPIRED SCREEN
  if (timedOut) {
    return (
      <div className="dashboard-page exam-page">
        <header className="dashboard-header">
          <Brand />
          <span className="result-header-label">
            <Clock size={17} />
            Examination closed
          </span>
        </header>

        <main className="dashboard-main exam-main result-main">
          <section className="exam-result-card">
            <div
              className="result-success-icon"
              style={{
                background: '#fff4db',
                color: '#d69b18'
              }}
            >
              <Timer size={36} />
            </div>

            <span className="eyebrow">EXAMINATION ENDED</span>

            <h1>Time Expired</h1>

            <p className="result-description">
              The allocated time for this examination has ended.
              Your attempt has been closed and cannot be restarted.
            </p>

            <div className="result-exam-name">
              <BookOpenCheck size={19} />

              <div>
                <strong>{exam.title}</strong>
                <span>{exam.subject}</span>
              </div>
            </div>

            <div className="result-submitted-note">
              <Clock size={19} />

              <span>
                Your examination time has expired.
                Please return to your student dashboard.
              </span>
            </div>

            <button
              className="button result-dashboard-button"
              onClick={() => navigate('/student')}
            >
              <Home size={18} />
              Return to Student Dashboard
            </button>
          </section>
        </main>
      </div>
    );
  }

  // SUCCESSFUL RESULT SCREEN
  if (result) {
    return (
      <div className="dashboard-page exam-page">
        <header className="dashboard-header">
          <Brand />

          <span className="result-header-label">
            <CheckCircle2 size={17} />
            Submission successful
          </span>
        </header>

        <main className="dashboard-main exam-main result-main">
          <section className="exam-result-card">
            <div className="result-success-icon">
              <Trophy size={34} />
            </div>

            <span className="eyebrow">EXAMINATION COMPLETED</span>
            <h1>Well done!</h1>

            <p className="result-description">
              Your examination has been submitted and marked successfully.
              Here is your performance summary.
            </p>

            <div className="result-exam-name">
              <BookOpenCheck size={19} />

              <div>
                <strong>{exam.title}</strong>
                <span>{exam.subject}</span>
              </div>
            </div>

            <div className="result-score-panel">
              <span className="result-score-label">
                YOUR FINAL SCORE
              </span>

              <strong>
                {Number(result.percentage || 0).toFixed(1)}%
              </strong>

              <span className="result-score-caption">
                Overall percentage
              </span>
            </div>

            <div className="result-stat-grid">
              <div className="result-stat">
                <span>
                  <Award size={18} /> Score obtained
                </span>
                <strong>{result.score}</strong>
              </div>

              <div className="result-stat">
                <span>
                  <ClipboardCheck size={18} /> Total marks
                </span>
                <strong>{result.totalMarks}</strong>
              </div>

              <div className="result-stat result-stat-wide">
                <span>
                  <CheckCircle2 size={18} /> Questions answered
                </span>

                <strong>
                  {result.answered} / {result.totalQuestions}
                </strong>
              </div>
            </div>

            <div className="result-submitted-note">
              <CheckCircle2 size={19} />

              <span>
                Your answers have been submitted.
                You cannot retake this examination.
              </span>
            </div>

            <button
              className="button result-dashboard-button"
              onClick={() => navigate('/student')}
            >
              <Home size={18} />
              Return to Student Dashboard
            </button>
          </section>
        </main>
      </div>
    );
  }

  const currentQuestion = questions[currentIndex];
  const selectedAnswer = answers[currentQuestion.id];
  const options = getOptions(currentQuestion.options);

  return (
    <div className="dashboard-page exam-page">

      {/* SECURITY WARNING */}
      {showSecurityWarning && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="security-warning-title"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            background: 'rgba(10, 20, 40, 0.72)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px'
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '430px',
              background: '#ffffff',
              borderRadius: '18px',
              padding: '30px 24px',
              textAlign: 'center',
              boxShadow: '0 20px 60px rgba(0,0,0,0.2)'
            }}
          >
            <div
              style={{
                width: '65px',
                height: '65px',
                borderRadius: '50%',
                background: '#fff4db',
                color: '#d69b18',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 18px'
              }}
            >
              <ShieldAlert size={34} />
            </div>

            <span
              style={{
                fontSize: '12px',
                fontWeight: 800,
                letterSpacing: '1px',
                color: '#d69b18'
              }}
            >
              EXAMINATION NOTICE
            </span>

            <h2
              id="security-warning-title"
              style={{
                fontSize: '23px',
                color: '#172b4d',
                margin: '10px 0'
              }}
            >
              Please stay focused
            </h2>

            <p
              style={{
                color: '#64748b',
                fontSize: '14px',
                lineHeight: 1.7,
                marginBottom: '24px'
              }}
            >
              You have left the examination window or switched to another
              application. Please remain on the examination page while
              answering your questions.
            </p>

            <button
              type="button"
              className="button"
              onClick={continueExam}
              style={{
                width: '100%',
                justifyContent: 'center',
                padding: '13px 18px'
              }}
            >
              Continue Examination
              <ArrowRight size={18} />
            </button>

            <p
              style={{
                fontSize: '12px',
                color: '#94a3b8',
                marginTop: '15px',
                marginBottom: 0
              }}
            >
              Your answers are still here. You can continue your examination.
            </p>
          </div>
        </div>
      )}

      <header className="dashboard-header">
        <Brand />

        <button className="text-button" onClick={logout}>
          <LogOut size={17} />
          Sign out
        </button>
      </header>

      <main className="dashboard-main exam-main">
        <div className="exam-top-heading">
          <div>
            <span className="eyebrow">
              STUDENT EXAMINATION PORTAL
            </span>

            <h1>{exam.title}</h1>
            <p className="muted">{exam.subject}</p>
          </div>

          <div className="exam-status">
            <span className="exam-status-dot" />
            Examination in progress
          </div>
        </div>

        <div
          className={`exam-countdown ${
            secondsRemaining !== null && secondsRemaining <= 300
              ? 'exam-countdown-warning'
              : ''
          }`}
          role="timer"
        >
          <Timer size={19} />
          <span>TIME REMAINING</span>

          <strong>
            {secondsRemaining === null
              ? '--:--'
              : `${String(Math.floor(secondsRemaining / 60)).padStart(2, '0')}:${String(secondsRemaining % 60).padStart(2, '0')}`}
          </strong>
        </div>

        <section className="exam-section">
          <div className="exam-overview">
            <div>
              <span className="exam-small-label">
                YOUR PROGRESS
              </span>

              <h2>
                Question {currentIndex + 1}
                <span className="question-total">
                  {' '} / {questions.length}
                </span>
              </h2>
            </div>

            <div className="exam-answered-count">
              <strong>{answeredCount}</strong>
              <span>Answered</span>
            </div>
          </div>

          <div className="exam-progress">
            <div
              className="exam-progress-fill"
              style={{
                width: `${(answeredCount / questions.length) * 100}%`
              }}
            />
          </div>

          <div className="question-navigation-panel">
            <div className="question-navigation-heading">
              <div>
                <ListChecks size={20} />
                <strong>Question Navigator</strong>
              </div>

              <span>
                {answeredCount} of {questions.length} completed
              </span>
            </div>

            <div className="question-navigation-grid">
              {questions.map((question, index) => {
                const isAnswered = Boolean(answers[question.id]);
                const isCurrent = currentIndex === index;

                return (
                  <button
                    type="button"
                    key={question.id}
                    className={`question-nav-button
                      ${isAnswered ? 'answered' : 'unanswered'}
                      ${isCurrent ? 'current' : ''}`}
                    onClick={() => setCurrentIndex(index)}
                    disabled={submitting}
                    aria-label={`Go to question ${index + 1}${isAnswered ? ', answered' : ', unanswered'}`}
                    aria-current={isCurrent ? 'step' : undefined}
                  >
                    {isAnswered ? <CheckCircle2 size={14} /> : null}
                    {index + 1}
                  </button>
                );
              })}
            </div>

            <div className="question-navigation-legend">
              <span>
                <i className="legend-dot legend-answered" />
                Answered
              </span>

              <span>
                <i className="legend-dot legend-unanswered" />
                Unanswered
              </span>

              <span>
                <i className="legend-dot legend-current" />
                Current
              </span>
            </div>
          </div>

          <article className="question-card">
            <div className="question-card-heading">
              <span className="question-number">
                QUESTION {String(currentIndex + 1).padStart(2, '0')}
              </span>

              <span className="question-marks">
                {currentQuestion.marks} marks
              </span>
            </div>

            <h2 className="exam-question-text">
              {currentQuestion.question_text}
            </h2>

            <div className="answer-instruction">
              Select one answer. You can change your selection before submitting.
            </div>

            <div className="answer-options">
              {options.map((option, index) => {
                const letter = ['A', 'B', 'C', 'D'][index];

                const optionText =
                  typeof option === 'string'
                    ? option.replace(/^[A-D][.)]\s*/i, '')
                    : option.text || option.label || '';

                const selected = selectedAnswer === letter;

                return (
                  <button
                    type="button"
                    key={letter}
                    className={`answer-option ${selected ? 'selected' : ''}`}
                    onClick={() => selectAnswer(currentQuestion.id, letter)}
                    disabled={submitting}
                    aria-pressed={selected}
                  >
                    <span className="option-letter">
                      {letter}
                    </span>

                    <span className="option-text">
                      {optionText}
                    </span>

                    <span className="option-selection-icon">
                      {selected
                        ? <CheckCircle2 size={21} />
                        : <Circle size={21} />}
                    </span>
                  </button>
                );
              })}
            </div>

            {selectedAnswer && (
              <div className="selected-answer-notice">
                <CheckCircle2 size={20} />

                <div>
                  <strong>YOUR SELECTED ANSWER</strong>
                  <span>Option {selectedAnswer} selected.</span>
                </div>
              </div>
            )}
          </article>

          {error && (
            <div className="alert-error" style={{ marginTop: 18 }}>
              {error}
            </div>
          )}

          <div className="exam-navigation">
            <button
              type="button"
              className="button button-secondary"
              disabled={currentIndex === 0 || submitting}
              onClick={() => setCurrentIndex((index) => index - 1)}
            >
              <ArrowLeft size={17} />
              Previous
            </button>

            {currentIndex < questions.length - 1 ? (
              <button
                type="button"
                className="button"
                disabled={submitting}
                onClick={() => setCurrentIndex((index) => index + 1)}
              >
                Next
                <ArrowRight size={17} />
              </button>
            ) : (
              <button
                type="button"
                className="button"
                disabled={submitting}
                onClick={submitExam}
              >
                {submitting ? (
                  <>
                    <LoaderCircle className="animate-spin" size={18} />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Send size={17} />
                    Submit Examination
                  </>
                )}
              </button>
            )}
          </div>

          <div className="exam-footer-note">
            <BookOpenCheck size={18} />

            <span>
              {answeredCount} of {questions.length} questions answered.
              You can review your answers before submitting.
            </span>
          </div>
        </section>
      </main>
    </div>
  );
}
