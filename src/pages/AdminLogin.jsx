
import React, { useState } from 'react';
import { LockKeyhole, Mail, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PageShell from '../components/PageShell';
import { supabase, isSupabaseConfigured } from '../services/supabase';

export default function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  async function submit(e) {
    e.preventDefault();
    setError('');

    if (!isSupabaseConfigured) {
      return setError('Connect your new Supabase project first.');
    }

    setLoading(true);

    try {
      const { data, error: authError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (authError) throw authError;

      const { data: profile, error: profileError } =
        await supabase
          .from('profiles')
          .select('role')
          .eq('id', data.user.id)
          .single();

      if (profileError || profile?.role !== 'admin') {
        await supabase.auth.signOut();
        throw new Error('This account does not have administrator access.');
      }

      navigate('/admin');
    } catch (err) {
      setError(err.message || 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <PageShell
      eyebrow="ADMINISTRATION"
      title="Administrator sign in"
      description="Access the assessment management dashboard."
    >
      <form className="form-stack" onSubmit={submit}>
        <label>
          Email address
          <div className="input-icon">
            <Mail size={18} />
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="Administrator email"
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
              onChange={e => setPassword(e.target.value)}
              placeholder="Your password"
              required
            />
          </div>
        </label>

        {error && <div className="alert-error">{error}</div>}

        <button className="button button-full" disabled={loading}>
          {loading ? 'Signing in…' : 'Sign in securely'}
          <ArrowRight size={18} />
        </button>
      </form>
    </PageShell>
  );
}
