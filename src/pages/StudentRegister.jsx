
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  UserRound,
  LockKeyhole,
  UserPlus,
  ArrowRight,
  CheckCircle2,
  Hash
} from 'lucide-react';

import PageShell from '../components/PageShell';
import { supabase, isSupabaseConfigured } from '../services/supabase';

export default function StudentRegister() {
  const [form, setForm] = useState({
    fullName: '',
    username: '',
    password: '',
    confirmPassword: ''
  });

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [admission, setAdmission] = useState('');

  function change(e) {
    setForm((previous) => ({
      ...previous,
      [e.target.name]: e.target.value
    }));
  }

  async function submit(e) {
    e.preventDefault();
    setError('');

    if (!isSupabaseConfigured) {
      setError('Registration service is not configured.');
      return;
    }

    if (form.password.length < 8) {
      setError('Password must contain at least 8 characters.');
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError('Your passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      const { data, error: functionError } =
        await supabase.functions.invoke('student-registration', {
          body: {
            fullName: form.fullName.trim(),
            username: form.username.trim().toLowerCase(),
            password: form.password
          }
        });

      if (functionError) throw functionError;
      if (data?.error) throw new Error(data.error);

      setAdmission(data.admissionNumber);
      setForm({
        fullName: '',
        username: '',
        password: '',
        confirmPassword: ''
      });
    } catch (err) {
      console.error('Registration error:', err);
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <PageShell
      eyebrow="STUDENT ENROLMENT"
      title={admission ? 'You are registered!' : 'Create your account'}
      description={
        admission
          ? 'Your student account has been created successfully.'
          : 'Set up your student account to access assessments.'
      }
    >
      {admission ? (
        <div className="success-panel">
          <CheckCircle2 size={48} />

          <h2>Registration successful!</h2>
          <p>Your admission number is:</p>

          <div className="admission-number">
            <Hash size={20} />
            {admission}
          </div>

          <p>Keep this number for your records. You will use your username and password to log in.</p>

          <Link className="button button-full" to="/student/login">
            Continue to login
            <ArrowRight size={18} />
          </Link>
        </div>
      ) : (
        <form className="form-stack" onSubmit={submit}>
          <label>
            Full name
            <div className="input-icon">
              <UserRound size={18} />
              <input
                name="fullName"
                value={form.fullName}
                onChange={change}
                placeholder="Enter your full name"
                autoComplete="name"
                required
              />
            </div>
          </label>

          <label>
            Username
            <div className="input-icon">
              <UserPlus size={18} />
              <input
                name="username"
                value={form.username}
                onChange={change}
                placeholder="Choose a username"
                minLength={3}
                maxLength={20}
                pattern="[a-zA-Z0-9_]+"
                autoComplete="username"
                required
              />
            </div>
            <small>Use 3–20 letters, numbers or underscores.</small>
          </label>

          <label>
            Password
            <div className="input-icon">
              <LockKeyhole size={18} />
              <input
                name="password"
                type="password"
                value={form.password}
                onChange={change}
                placeholder="At least 8 characters"
                minLength={8}
                autoComplete="new-password"
                required
              />
            </div>
          </label>

          <label>
            Confirm password
            <div className="input-icon">
              <LockKeyhole size={18} />
              <input
                name="confirmPassword"
                type="password"
                value={form.confirmPassword}
                onChange={change}
                placeholder="Enter password again"
                autoComplete="new-password"
                required
              />
            </div>
          </label>

          {error && <div className="alert-error">{error}</div>}

          <button className="button button-full" disabled={loading}>
            {loading ? 'Creating account...' : 'Create my account'}
            <ArrowRight size={18} />
          </button>

          <p className="auth-switch">
            Already registered? <Link to="/student/login">Sign in</Link>
          </p>
        </form>
      )}
    </PageShell>
  );
}
