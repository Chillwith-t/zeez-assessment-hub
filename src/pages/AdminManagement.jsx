
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  UserPlus,
  Trash2,
  ArrowLeft,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Users,
  LockKeyhole,
  Mail,
  UserRound,
  Crown,
  ArrowUpRight
} from 'lucide-react';
import { supabase } from '../services/supabase';

export default function AdminManagement() {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');

  // LOAD ALL ADMINISTRATORS
  async function loadAdmins() {
    setLoading(true);
    setError('');

    try {
      const { data, error } = await supabase.functions.invoke(
        'list-admins'
      );

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      setAdmins(data?.admins || []);
    } catch (err) {
      setError(err.message || 'Could not load administrators.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAdmins();
  }, []);

  // CREATE ADMINISTRATOR
  async function addAdmin(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const { data, error } = await supabase.functions.invoke(
        'create-admin',
        {
          body: {
            email: email.trim(),
            password,
            full_name: fullName.trim()
          }
        }
      );

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      setSuccess('Administrator created successfully.');
      setEmail('');
      setFullName('');
      setPassword('');

      await loadAdmins();
    } catch (err) {
      setError(err.message || 'Could not create administrator.');
    } finally {
      setSaving(false);
    }
  }

  // REMOVE ADMINISTRATOR
  async function deleteAdmin(admin) {
    if (admins.length <= 1) {
      setError('You cannot delete the last administrator.');
      return;
    }

    const confirmed = window.confirm(
      `Remove administrator ${admin.full_name}?`
    );

    if (!confirmed) return;

    setError('');
    setSuccess('');

    const { data, error } = await supabase.functions.invoke(
      'delete-admin',
      { body: { user_id: admin.id } }
    );

    if (error || data?.error) {
      setError(error?.message || data.error);
      return;
    }

    setSuccess('Administrator removed successfully.');
    await loadAdmins();
  }

  return (
    <div className="admin-management-page">

      <header className="am-topbar">
        <Link to="/admin" className="am-back">
          <ArrowLeft size={18} />
          <span>Dashboard</span>
        </Link>

        <div className="am-brand">
          <ShieldCheck size={23} />
          <span>
            ZEEZ
            <small>ASSESSMENT HUB</small>
          </span>
        </div>
      </header>

      <main className="am-container">

        <section className="am-heading">
          <div>
            <span className="am-eyebrow">
              ADMINISTRATION CENTRE
            </span>

            <h1>Administrator Management</h1>

            <p>
              Control who has administrative access to your assessment
              platform.
            </p>
          </div>

          <div className="am-heading-icon">
            <ShieldCheck size={34} />
          </div>
        </section>

        {error && (
          <div className="am-alert am-error">
            <AlertCircle size={19} />
            {error}
          </div>
        )}

        {success && (
          <div className="am-alert am-success">
            <CheckCircle2 size={19} />
            {success}
          </div>
        )}

        <section className="am-overview">
          <div className="am-overview-icon">
            <Users size={24} />
          </div>

          <div>
            <span>REGISTERED ADMINISTRATORS</span>
            <strong>{loading ? '...' : admins.length}</strong>
            <small>Authorised platform managers</small>
          </div>

          <div className="am-overview-note">
            <LockKeyhole size={17} />
            Restricted access
          </div>
        </section>

        <div className="am-grid">

          {/* CREATE ADMINISTRATOR */}
          <section className="am-card am-create-card">

            <div className="am-card-heading">
              <div className="am-card-icon">
                <UserPlus size={22} />
              </div>

              <div>
                <h2>Add administrator</h2>
                <p>Give another trusted person admin access.</p>
              </div>
            </div>

            <form className="am-form" onSubmit={addAdmin}>

              <label>
                Full name

                <div className="am-input-wrap">
                  <UserRound size={18} />

                  <input
                    value={fullName}
                    onChange={e => setFullName(e.target.value)}
                    required
                    placeholder="Enter full name"
                  />
                </div>
              </label>

              <label>
                Email address

                <div className="am-input-wrap">
                  <Mail size={18} />

                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                    placeholder="Enter email address"
                  />
                </div>
              </label>

              <label>
                Temporary password

                <div className="am-input-wrap">
                  <LockKeyhole size={18} />

                  <input
                    type="password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    required
                    minLength={8}
                    placeholder="Minimum 8 characters"
                  />
                </div>
              </label>

              <div className="am-password-note">
                <AlertCircle size={15} />
                Share the temporary password securely. The new
                administrator should change it after signing in.
              </div>

              <button className="am-submit" disabled={saving}>
                {saving
                  ? 'Creating account...'
                  : 'Create administrator'}

                {!saving && <ArrowUpRight size={18} />}
              </button>

            </form>
          </section>

          {/* ADMINISTRATOR LIST */}
          <section className="am-card am-list-card">

            <div className="am-list-heading">
              <div>
                <span className="am-eyebrow">
                  ACCESS CONTROL
                </span>

                <h2>Registered administrators</h2>
              </div>

              <button
                className="am-refresh"
                onClick={loadAdmins}
                disabled={loading}
                title="Refresh list"
              >
                <RefreshCw size={18} />
              </button>
            </div>

            {loading ? (
              <div className="am-empty">
                <RefreshCw size={25} />
                <p>Loading administrators...</p>
              </div>
            ) : admins.length === 0 ? (
              <div className="am-empty">
                <Users size={30} />
                <p>No administrators found.</p>
              </div>
            ) : (
              <div className="am-admin-list">

                {admins.map((admin, index) => (
                  <div className="am-admin-person" key={admin.id}>

                    <div className="am-avatar">
                      {admin.full_name?.charAt(0)?.toUpperCase() || 'A'}
                    </div>

                    <div className="am-admin-info">
                      <strong>{admin.full_name}</strong>

                      <span>
                        {index === 0
                          ? 'Primary administrator'
                          : 'Administrator'}
                      </span>
                    </div>

                    <div className="am-admin-actions">
                      {index === 0 && (
                        <Crown className="am-crown" size={18} />
                      )}

                      <button
                        className="am-remove"
                        onClick={() => deleteAdmin(admin)}
                        disabled={admins.length <= 1}
                        title="Remove administrator"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>

                  </div>
                ))}

              </div>
            )}

            <div className="am-list-footer">
              <LockKeyhole size={16} />
              Only authorised administrators can manage access.
            </div>

          </section>
        </div>

        <section className="am-bottom-note">
          <ShieldCheck size={21} />

          <div>
            <strong>Keep your platform secure</strong>

            <p>
              Only give administrator access to people you trust.
              Administrator accounts can access sensitive platform
              information.
            </p>
          </div>
        </section>

      </main>
    </div>
  );
}
