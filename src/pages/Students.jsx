
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  ArrowLeft,
  Search,
  RefreshCw,
  UserRound,
  CalendarDays,
  AlertCircle,
  GraduationCap,
  Trash2
} from 'lucide-react';
import { supabase } from '../services/supabase';
import { getRemovedAdminIds, removeAdminViewRecord, restoreAdminView } from '../services/adminViewRecords';
import Brand from '../components/Brand';

export default function Students() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [deletingId, setDeletingId] = useState(null);
  const [notice, setNotice] = useState('');
  const [removedCount, setRemovedCount] = useState(0);

  async function deleteStudent(student) {
    const name = student.full_name || student.username || 'this student';
    if (!window.confirm(`Remove ${name} from this admin view? The Supabase record will remain.`)) return;
    setDeletingId(student.id);
    setError('');
    setNotice('');
    try {
      setRemovedCount(await removeAdminViewRecord('student', student.id));
      setStudents(previous => previous.filter(item => item.id !== student.id));
      setNotice('Student record removed from this admin view.');
    } catch (err) {
      setError(err.message || 'Could not delete the student.');
    } finally {
      setDeletingId(null);
    }
  }

  async function restoreStudents() {
    try {
      await restoreAdminView('student');
      setNotice('Hidden student records restored.');
      await loadStudents();
    } catch (err) {
      setError(err.message || 'Could not restore student records.');
    }
  }

  async function loadStudents() {
    setLoading(true);
    setError('');

    try {
      const { data, error } = await supabase.functions.invoke(
        'list-students'
      );

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      const removed = await getRemovedAdminIds('student');
      setRemovedCount(removed.size);
      setStudents((data?.students || []).filter(item => !removed.has(item.id)));
    } catch (err) {
      setError(err.message || 'Could not load student records.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStudents();
  }, []);

  const filteredStudents = students.filter(student => {
    const term = search.toLowerCase();

    return (
      student.full_name?.toLowerCase().includes(term) ||
      student.username?.toLowerCase().includes(term)
    );
  });

  function formatDate(date) {
    if (!date) return 'Not available';

    return new Date(date).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  }

  return (
    <div className="students-page">
      <header className="students-topbar">
        <Link to="/admin" className="students-back">
          <ArrowLeft size={18} />
          Back to dashboard
        </Link>
        <Brand />
      </header>

      <main className="students-container">
        <section className="students-heading">
          <div>
            <span className="students-eyebrow">
              ADMINISTRATION CENTRE
            </span>
            <h1>Student Management</h1>
            <p>
              View and monitor students registered on Zeez Assessment Hub.
            </p>
          </div>

          <div className="students-heading-icon">
            <GraduationCap size={34} />
          </div>
        </section>

        {error && (
          <div className="students-alert">
            <AlertCircle size={19} />
            {error}
          </div>
        )}
        {notice && <div className="admin-delete-notice" role="status">{notice}</div>}

        <section className="students-summary">
          <div className="students-summary-icon">
            <Users size={25} />
          </div>
          <div>
            <span>REGISTERED STUDENTS</span>
            <strong>{loading ? '...' : students.length}</strong>
            <small>Total student accounts</small>
          </div>
        </section>

        <section className="students-records">
          <div className="students-records-heading">
            <div>
              <h2>Student records</h2>
              <p>Delete removes a student from this browser’s admin view. Their Supabase record stays saved.</p>
            </div>

            <div className="admin-view-actions">
            {removedCount > 0 && <button className="students-refresh" type="button" onClick={restoreStudents}>Restore removed</button>}
            <button
              className="students-refresh"
              onClick={loadStudents}
              disabled={loading}
              title="Refresh students"
            >
              <RefreshCw size={18} />
              Refresh
            </button>
            </div>
          </div>

          <div className="students-search">
            <Search size={19} />
            <input
              type="search"
              placeholder="Search by student name or username..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          {loading ? (
            <div className="students-empty">
              <RefreshCw size={27} />
              <p>Loading student records...</p>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="students-empty">
              <UserRound size={32} />
              <h3>
                {search ? 'No matching students' : 'No students registered yet'}
              </h3>
              <p>
                {search
                  ? 'Try another name or username.'
                  : 'Student accounts will appear here after registration.'}
              </p>
            </div>
          ) : (
            <div className="students-table-wrap">
              <table className="students-table">
                <thead>
                  <tr>
                    <th>STUDENT</th>
                    <th>USERNAME</th>
                    <th>REGISTRATION DATE</th>
                    <th>ACCOUNT TYPE</th>
                    <th>ACTION</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredStudents.map(student => (
                    <tr key={student.id}>
                      <td>
                        <div className="students-name">
                          <div className="students-avatar">
                            {student.full_name?.charAt(0)?.toUpperCase() || 'S'}
                          </div>
                          <strong>{student.full_name || 'Unnamed student'}</strong>
                        </div>
                      </td>

                      <td>{student.username || 'Not assigned'}</td>

                      <td>
                        <span className="students-date">
                          <CalendarDays size={15} />
                          {formatDate(student.created_at)}
                        </span>
                      </td>

                      <td>
                        <span className="students-status">Student</span>
                      </td>
                      <td>
                        <button className="admin-delete-button" type="button" disabled={deletingId !== null} onClick={() => deleteStudent(student)}>
                          <Trash2 size={15} /> {deletingId === student.id ? 'Deleting…' : 'Delete'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="students-records-footer">
            Showing {filteredStudents.length} of {students.length} students
          </div>
        </section>
      </main>
    </div>
  );
}
