
import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  ClipboardList,
  ChartNoAxesColumn,
  ShieldCheck,
  ArrowUpRight,
  LogOut,
  GraduationCap,
  Target,
  BookOpen,
  Clock3,
  RefreshCw
} from 'lucide-react';

import Brand from '../components/Brand';
import { supabase } from '../services/supabase';

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalExams: 0,
    resultsRecorded: 0
  });

  const [loadingStats, setLoadingStats] = useState(true);
  const [statsError, setStatsError] = useState('');

  const loadStats = useCallback(async () => {
    setLoadingStats(true);
    setStatsError('');

    try {
      const { data, error } = await supabase.functions.invoke(
        'admin-dashboard-stats'
      );

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      setStats(data.stats);
    } catch (error) {
      console.error('Dashboard statistics error:', error);
      setStatsError('Unable to load statistics');
    } finally {
      setLoadingStats(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  async function logout() {
    await supabase.auth.signOut();
    window.location.href = '/admin/login';
  }

  const sections = [
    {
      title: 'Students',
      description: 'View registered students and their admission details.',
      icon: Users,
      link: '/admin/students'
    },
    {
      title: 'Examinations',
      description: 'Create examinations, add questions and manage tests.',
      icon: ClipboardList,
      link: '/admin/exams'
    },
    {
      title: 'Results',
      description: 'View scores and monitor student performance.',
      icon: ChartNoAxesColumn,
      link: '/admin/results'
    },
    {
      title: 'Administrator Management',
      description: 'Add and manage authorised administrators.',
      icon: ShieldCheck,
      link: '/admin/management'
    }
  ];

  return (
    <div className="dashboard-page">
      <header className="dashboard-header">
        <Brand />
        <button className="text-button" onClick={logout}>
          <LogOut size={17} />
          Sign out
        </button>
      </header>

      <main className="dashboard-main">
        <section className="dashboard-welcome">
          <div>
            <span className="eyebrow">ADMINISTRATION CENTRE</span>
            <h1>Welcome to Zeez Assessment Hub</h1>
            <p className="muted">
              Manage your students, examinations and assessment activities
              from one central workspace.
            </p>
          </div>

          <div className="welcome-icon">
            <GraduationCap size={64} />
          </div>
        </section>

        <section className="dashboard-stats">
          <div className="stat-card">
            <span className="stat-icon"><Users /></span>
            <div>
              <p>Total Students</p>
              <h2>{loadingStats ? '...' : stats.totalStudents}</h2>
            </div>
          </div>

          <div className="stat-card">
            <span className="stat-icon"><BookOpen /></span>
            <div>
              <p>Examinations</p>
              <h2>{loadingStats ? '...' : stats.totalExams}</h2>
            </div>
          </div>

          <div className="stat-card">
            <span className="stat-icon"><Target /></span>
            <div>
              <p>Results Recorded</p>
              <h2>{loadingStats ? '...' : stats.resultsRecorded}</h2>
            </div>
          </div>

          <div className="stat-card">
            <span className="stat-icon"><Clock3 /></span>
            <div>
              <p>System Status</p>
              <h2>Active</h2>
            </div>
          </div>
        </section>

        {statsError && (
          <div className="error-message">
            <span>{statsError}</span>
            <button
              className="secondary-button"
              onClick={loadStats}
              disabled={loadingStats}
            >
              <RefreshCw size={16} />
              Retry
            </button>
          </div>
        )}

        <section className="dashboard-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">WORKSPACE</span>
              <h2>Administration Tools</h2>
            </div>
          </div>

          <div className="dashboard-grid">
            {sections.map((item) => {
              const Icon = item.icon;

              return (
                <Link
                  className="dashboard-tile"
                  to={item.link}
                  key={item.title}
                >
                  <span className="tile-icon"><Icon /></span>
                  <h2>{item.title}</h2>
                  <p>{item.description}</p>
                  <ArrowUpRight className="tile-arrow" />
                </Link>
              );
            })}
          </div>
        </section>

        <section className="dashboard-mission">
          <div>
            <span className="eyebrow">OUR MISSION</span>
            <h2>Learn. Practice. Excel.</h2>
            <p>
              Providing a simple, organised and reliable assessment
              experience for every student.
            </p>
          </div>

          <GraduationCap size={48} />
        </section>
      </main>
    </div>
  );
}
