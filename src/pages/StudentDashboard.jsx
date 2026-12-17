
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpenCheck,
  ChartNoAxesColumn,
  LogOut,
  Clock,
  RefreshCw
} from 'lucide-react';
import Brand from '../components/Brand';
import { supabase } from '../services/supabase';

export default function StudentDashboard() {
  const [exams, setExams] = useState([]);
  const [error, setError] = useState('');
  const [accessCode, setAccessCode] = useState('');
  const [checkingCode, setCheckingCode] = useState(false);

  async function loadExams(event) {
    event?.preventDefault();
    const code = accessCode.trim().toUpperCase();
    if (!code) return;
    setCheckingCode(true);
    setError('');
    setExams([]);

    try {
      const { data, error: functionError } = await supabase.rpc(
        'student_exam_by_access_code',
        { code_input: code }
      );

      if (functionError) throw functionError;
      if (!data || data.error) throw new Error(data?.error || 'That code is invalid, or its examination is not available.');
      setExams([data]);
    } catch (err) {
      setError(err.message || 'Unable to check that code.');
    } finally {
      setCheckingCode(false);
    }
  }

  async function logout() {
    await supabase.auth.signOut();
    window.location.href = '/student/login';
  }

  return (
    <div className="dashboard-page">
      <header className="dashboard-header">
        <Brand />
        <button className="text-button" onClick={logout}>
          <LogOut size={17} /> Sign out
        </button>
      </header>

      <main className="dashboard-main">
        <span className="eyebrow">STUDENT PORTAL</span>
        <h1>Enter your exam code</h1>
        <p className="muted">
          Enter the code provided by your administrator to open your examination.
        </p>

        <div className="dashboard-grid">
          <Link className="dashboard-tile" to="/student">
            <span className="tile-icon"><BookOpenCheck /></span>
            <h2>Available exams</h2>
            <p>Use the exam code shared by your administrator to begin.</p>
          </Link>

          <Link className="dashboard-tile" to="/student/results">
            <span className="tile-icon"><ChartNoAxesColumn /></span>
            <h2>My results</h2>
            <p>Review your submitted assessments.</p>
          </Link>
        </div>

        <section className="exam-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">ASSESSMENTS</span>
              <h2>Find your examination</h2>
            </div>

            <button
              className="text-button"
              onClick={() => { setExams([]); setAccessCode(''); setError(''); }}
              disabled={checkingCode}
            >
              <RefreshCw size={16} /> Clear
            </button>
          </div>

          <form className="exam-code-form" onSubmit={loadExams}>
            <label htmlFor="exam-access-code">Examination access code</label>
            <div className="exam-code-input-row">
              <input
                id="exam-access-code"
                value={accessCode}
                onChange={(event) => setAccessCode(event.target.value.toUpperCase())}
                placeholder="e.g. 7K4M9P"
                autoComplete="off"
                maxLength={8}
                required
              />
              <button className="button" type="submit" disabled={checkingCode || !accessCode.trim()}>
                {checkingCode ? 'Checking…' : 'Find examination'}
              </button>
            </div>
          </form>

          {error && (
            <div className="alert-error">{error}</div>
          )}

          {!checkingCode && !error && exams.length === 0 && (
            <div className="empty-state">
              <BookOpenCheck size={32} />
              <h3>Your examination will appear here</h3>
              <p>Enter the access code shared by your administrator.</p>
            </div>
          )}

          {!error && exams.length > 0 && (
            <div className="dashboard-grid">
              {exams.map((exam) => (
                <article className="dashboard-tile" key={exam.id}>
                  <span className="tile-icon">
                    <BookOpenCheck />
                  </span>

                  <h2>{exam.title}</h2>

                  <p>
                    <strong>Subject:</strong> {exam.subject}
                  </p>

                  <p>
                    <Clock size={15} /> {exam.duration_minutes} minutes
                  </p>

                  {exam.instructions && (
                    <p>{exam.instructions}</p>
                  )}

                  <Link
                    className="button"
                    to={`/student/exam/${exam.id}?code=${encodeURIComponent(accessCode.trim().toUpperCase())}`}
                  >
                    Start Exam <BookOpenCheck size={17} />
                  </Link>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
