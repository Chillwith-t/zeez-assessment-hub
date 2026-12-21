
import React, { useCallback, useEffect, useState } from 'react';
import {
  ChartNoAxesColumn,
  Search,
  RefreshCw,
  ClipboardList,
  Users,
  Trophy,
  AlertCircle,
  ArrowLeft,
  GraduationCap,
  FileText,
  CalendarDays,
  Trash2
} from 'lucide-react';
import Brand from '../components/Brand';
import { supabase } from '../services/supabase';
import { getRemovedAdminIds, removeAdminViewRecord, restoreAdminView } from '../services/adminViewRecords';

export default function Results({ student = false }) {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState(null);
  const [notice, setNotice] = useState('');
  const [removedCount, setRemovedCount] = useState(0);

  async function deleteResult(result) {
    const name = result.student?.full_name || 'this student';
    const exam = result.exams?.title || 'this examination';
    if (!window.confirm(`Remove ${name}'s result for ${exam} from this admin view? The Supabase record will remain.`)) return;
    setDeletingId(result.id);
    setError('');
    setNotice('');
    try {
      setRemovedCount(await removeAdminViewRecord('result', result.id));
      setResults(previous => previous.filter(item => item.id !== result.id));
      setNotice('Student result removed from this admin view.');
    } catch (err) {
      setError(err.message || 'Could not delete the result.');
    } finally {
      setDeletingId(null);
    }
  }

  async function restoreResults() {
    try {
      await restoreAdminView('result');
      setNotice('Hidden results restored.');
      await loadResults();
    } catch (err) {
      setError(err.message || 'Could not restore results.');
    }
  }

  const loadResults = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const functionName = student ? 'student-results' : 'list-results';

      const { data, error: functionError } =
        await supabase.functions.invoke(functionName);

      if (functionError) throw functionError;
      if (data?.error) throw new Error(data.error);

      const removed = student ? new Set() : await getRemovedAdminIds('result');
      setRemovedCount(removed.size);
      setResults((data?.results || []).filter(item => !removed.has(item.id)));
    } catch (err) {
      console.error('Results loading error:', err);
      setError(err.message || 'Unable to load examination results.');
    } finally {
      setLoading(false);
    }
  }, [student]);

  useEffect(() => {
    loadResults();
  }, [loadResults]);

  const filteredResults = results.filter((result) => {
    const term = search.toLowerCase();

    if (student) {
      return (
        result.exams?.title?.toLowerCase().includes(term) ||
        result.exams?.subject?.toLowerCase().includes(term)
      );
    }

    return (
      result.student?.full_name?.toLowerCase().includes(term) ||
      result.student?.username?.toLowerCase().includes(term) ||
      result.exams?.title?.toLowerCase().includes(term) ||
      result.exams?.subject?.toLowerCase().includes(term)
    );
  });

  const totalSubmissions = results.filter(
    (result) => result.status === 'submitted'
  ).length;

  const averageScore = results.length
    ? (
        results.reduce(
          (total, result) => total + Number(result.percentage || 0),
          0
        ) / results.length
      ).toFixed(1)
    : '0.0';

  return (
    <div className="dashboard-page results-page">
      <header className="dashboard-header">
        <Brand />
        <a className="text-button" href={student ? '/student' : '/admin'}>
          <ArrowLeft size={16} />
          Back to dashboard
        </a>
      </header>

      <main className="dashboard-main results-main">
        <section className="results-heading">
          <div>
            <span className="eyebrow">
              {student ? 'STUDENT PORTAL' : 'ADMINISTRATION CENTRE'}
            </span>

            <h1>{student ? 'My Results' : 'Assessment Results'}</h1>

            <p>
              {student
                ? 'Review your examination performance and submitted assessments.'
                : 'Monitor student performance and review examination submissions in one place.'}
            </p>
          </div>

          <div className="results-heading-icon">
            <GraduationCap size={34} />
          </div>
        </section>

        {student ? (
          <>
            <section className="results-stats">
              <div className="results-stat-card">
                <div className="results-stat-top">
                  <span>Exams completed</span>
                  <div className="results-stat-icon blue">
                    <ClipboardList size={21} />
                  </div>
                </div>
                <strong>{totalSubmissions}</strong>
                <small>Your submitted examinations</small>
              </div>

              <div className="results-stat-card">
                <div className="results-stat-top">
                  <span>Average percentage</span>
                  <div className="results-stat-icon green">
                    <Trophy size={21} />
                  </div>
                </div>
                <strong>{averageScore}%</strong>
                <small>Your average performance</small>
              </div>
            </section>

            <section className="results-records">
              <div className="results-records-header">
                <div>
                  <span className="results-section-label">
                    YOUR PERFORMANCE
                  </span>
                  <h2>My examination records</h2>
                  <p>All your completed examinations appear here.</p>
                </div>

                <button
                  className="secondary-button results-refresh"
                  onClick={loadResults}
                  disabled={loading}
                >
                  <RefreshCw size={16} />
                  Refresh
                </button>
              </div>

              <div className="results-search-row">
                <div className="results-search">
                  <Search size={19} />
                  <input
                    type="text"
                    placeholder="Search examination or subject..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>

                <span className="results-count">
                  {filteredResults.length} record
                  {filteredResults.length === 1 ? '' : 's'}
                </span>
              </div>

              {error && (
                <div className="error-message">
                  <AlertCircle size={18} />
                  {error}
                </div>
              )}

              {loading ? (
                <div className="results-message">
                  <RefreshCw size={23} className="results-spinning" />
                  <p>Loading your results...</p>
                </div>
              ) : filteredResults.length === 0 ? (
                <div className="results-message">
                  <FileText size={34} />
                  <h3>No results yet</h3>
                  <p>
                    {search
                      ? 'Try another search term.'
                      : 'Your submitted examination results will appear here.'}
                  </p>
                </div>
              ) : (
                <div className="results-table-scroll">
                  <table className="data-table results-table">
                    <thead>
                      <tr>
                        <th>EXAMINATION</th>
                        <th>SUBJECT</th>
                        <th>SCORE</th>
                        <th>PERCENTAGE</th>
                        <th>SUBMITTED</th>
                        <th>STATUS</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredResults.map((result) => (
                        <tr key={result.id}>
                          <td className="results-exam-title">
                            {result.exams?.title || 'Unknown exam'}
                          </td>

                          <td>{result.exams?.subject || '—'}</td>

                          <td>
                            <strong>
                              {result.score} / {result.total_marks}
                            </strong>
                          </td>

                          <td>
                            <strong className="results-percentage">
                              {Number(result.percentage || 0).toFixed(1)}%
                            </strong>
                          </td>

                          <td>
                            <span className="results-date">
                              <CalendarDays size={14} />
                              {result.submitted_at
                                ? new Date(result.submitted_at).toLocaleDateString()
                                : '—'}
                            </span>
                          </td>

                          <td>
                            <span className="status-badge status-published">
                              Submitted
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        ) : (
          <>
            <section className="results-stats">
              <div className="results-stat-card">
                <div className="results-stat-top">
                  <span>Total attempts</span>
                  <div className="results-stat-icon blue">
                    <ClipboardList size={21} />
                  </div>
                </div>
                <strong>{results.length}</strong>
                <small>All examination attempts</small>
              </div>

              <div className="results-stat-card">
                <div className="results-stat-top">
                  <span>Submitted exams</span>
                  <div className="results-stat-icon green">
                    <Users size={21} />
                  </div>
                </div>
                <strong>{totalSubmissions}</strong>
                <small>Completed submissions</small>
              </div>

              <div className="results-stat-card">
                <div className="results-stat-top">
                  <span>Average percentage</span>
                  <div className="results-stat-icon yellow">
                    <Trophy size={21} />
                  </div>
                </div>
                <strong>{averageScore}%</strong>
                <small>Across all attempts</small>
              </div>
            </section>

            <section className="results-records">
              <div className="results-records-header">
                <div>
                  <span className="results-section-label">
                    PERFORMANCE OVERVIEW
                  </span>
                  <h2>Student examination records</h2>
                  <p>Delete removes a result from this browser’s admin view. The saved result stays in Supabase.</p>
                </div>

                <div className="admin-view-actions">
                {removedCount > 0 && <button className="secondary-button results-refresh" type="button" onClick={restoreResults}>Restore removed</button>}
                <button
                  className="secondary-button results-refresh"
                  onClick={loadResults}
                  disabled={loading}
                >
                  <RefreshCw size={16} />
                  Refresh
                </button>
                </div>
              </div>

              <div className="results-search-row">
                <div className="results-search">
                  <Search size={19} />
                  <input
                    type="text"
                    placeholder="Search by student, examination or subject..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>

                <span className="results-count">
                  {filteredResults.length} record
                  {filteredResults.length === 1 ? '' : 's'}
                </span>
              </div>

              {error && (
                <div className="error-message">
                  <AlertCircle size={18} />
                  {error}
                </div>
              )}
              {notice && <div className="admin-delete-notice" role="status">{notice}</div>}

              {loading ? (
                <div className="results-message">
                  <RefreshCw size={23} className="results-spinning" />
                  <p>Loading examination records...</p>
                </div>
              ) : filteredResults.length === 0 ? (
                <div className="results-message">
                  <FileText size={34} />
                  <h3>No results found</h3>
                  <p>
                    {search
                      ? 'Try another search term.'
                      : 'Submitted examination results will appear here.'}
                  </p>
                </div>
              ) : (
                <div className="results-table-scroll">
                  <table className="data-table results-table">
                    <thead>
                      <tr>
                        <th>STUDENT</th>
                        <th>EXAMINATION</th>
                        <th>SUBJECT</th>
                        <th>SCORE</th>
                        <th>PERCENTAGE</th>
                        <th>STATUS</th>
                        <th>ACTION</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredResults.map((result) => (
                        <tr key={result.id}>
                          <td>
                            <div className="results-student-cell">
                              <div className="results-avatar">
                                {(result.student?.full_name || 'S')
                                  .charAt(0)
                                  .toUpperCase()}
                              </div>
                              <div>
                                <strong>
                                  {result.student?.full_name || 'Unknown student'}
                                </strong>
                                <small>
                                  @{result.student?.username || 'No username'}
                                </small>
                              </div>
                            </div>
                          </td>

                          <td className="results-exam-title">
                            {result.exams?.title || 'Unknown exam'}
                          </td>

                          <td>{result.exams?.subject || '—'}</td>

                          <td>
                            <strong>
                              {result.score} / {result.total_marks}
                            </strong>
                          </td>

                          <td>
                            <strong className="results-percentage">
                              {Number(result.percentage || 0).toFixed(1)}%
                            </strong>
                          </td>

                          <td>
                            <span
                              className={`status-badge ${
                                result.status === 'submitted'
                                  ? 'status-published'
                                  : 'status-draft'
                              }`}
                            >
                              {result.status}
                            </span>
                          </td>
                          <td>
                            <button className="admin-delete-button" type="button" disabled={deletingId !== null} onClick={() => deleteResult(result)}>
                              <Trash2 size={15} /> {deletingId === result.id ? 'Deleting…' : 'Delete'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
