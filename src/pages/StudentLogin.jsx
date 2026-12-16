
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserRound, LockKeyhole, ArrowRight } from 'lucide-react';
import PageShell from '../components/PageShell';
import { supabase, isSupabaseConfigured } from '../services/supabase';

export default function StudentLogin() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  async function submit(e) {
    e.preventDefault();
    setError('');

    if (!isSupabaseConfigured) {
      setError('Registration service is not configured.');
      return;
    }

    setLoading(true);

    try {
      const cleanUsername = username.trim().toLowerCase();

      const { data, error: authError } =
        await supabase.auth.signInWithPassword({
          email: `${cleanUsername}@students.zeezassessmenthub.local`,
          password
        });

      if (authError) throw authError;

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', data.user.id)
        .single();

      if (profileError || profile?.role !== 'student') {
        await supabase.auth.signOut();
        throw new Error('This account is not registered as a student.');
      }

      navigate('/student');
    } catch (err) {
      setError(err.message || 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <PageShell
      eyebrow="STUDENT PORTAL"
      title="Welcome back"
      description="Sign in to continue to your learning space."
    >
      <form className="form-stack" onSubmit={submit}>
        <label>
          Username
          <div className="input-icon">
            <UserRound size={18} />
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your username"
              autoComplete="username"
              required
            />
          </div>
        </label>

        <label>
          Password
          <div className="input-icon">
            <LockKeyhole size={18} />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
            />
          </div>
        </label>

        {error && <div className="alert-error">{error}</div>}

        <button className="button button-full" disabled={loading}>
          {loading ? 'Signing in...' : 'Sign In'}
          <ArrowRight size={18} />
        </button>
      </form>

      <p className="auth-switch">
        New student? <Link to="/student/register">Create an account</Link>
      </p>
    </PageShell>
  );
}
