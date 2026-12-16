
import React, { useEffect, useState } from 'react';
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadExams() {
    setLoading(true);
    setError('');

    try {
      const { data, error: functionError } =
        await supabase.functions.invoke('get-available-exams');

      if (functionError) throw functionError;

      if (!data?.success) {
        throw new Error(data?.error || 'Unable to load examinations.');
      }

      setExams(data.exams || []);
    } catch (err) {
      setError(err.message || 'Unable to load examinations.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadExams();
  }, []);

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
        <h1>Your learning space</h1>
        <p className="muted">
          View your available examinations and track your performance.
        </p>

        <div className="dashboard-grid">
          <Link className="dashboard-tile" to="/student">
            <span className="tile-icon"><BookOpenCheck /></span>
            <h2>Available exams</h2>
            <p>{exams.length} published examination(s) available.</p>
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
              <h2>Available examinations</h2>
            </div>

            <button
              className="text-button"
              onClick={loadExams}
              disabled={loading}
            >
              <RefreshCw size={16} /> Refresh
            </button>
          </div>

          {loading && (
            <p className="muted">Loading examinations...</p>
          )}

          {error && (
            <div className="alert-error">{error}</div>
          )}

          {!loading && !error && exams.length === 0 && (
            <div className="empty-state">
              <BookOpenCheck size={32} />
              <h3>No examinations available yet</h3>
              <p>Published examinations will appear here.</p>
            </div>
          )}

          {!loading && !error && exams.length > 0 && (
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
                    to={`/student/exam/${exam.id}`}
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
