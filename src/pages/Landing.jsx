
import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpenCheck, ShieldCheck, Trophy, GraduationCap } from 'lucide-react';
import Brand from '../components/Brand';

export default function Landing() {
  return (
    <div className="landing">
      <header className="topbar wrap">
        <Brand />
        <nav>
          <Link to="/admin/login" className="nav-admin">Administrator</Link>
          <Link to="/student/login" className="button button-small">Student Login</Link>
        </nav>
      </header>

      <main className="hero wrap">
        <div className="hero-copy">
          <span className="eyebrow"><span className="eyebrow-dot" /> YOUR LEARNING. YOUR NEXT LEVEL.</span>
          <h1>Prepare with purpose.<br /><span>Perform with confidence.</span></h1>
          <p className="hero-description">A focused digital assessment experience that helps students practise, take examinations and track their progress.</p>
          <div className="hero-actions">
            <Link to="/student/register" className="button">Create Student Account <ArrowRight size={18} /></Link>
            <Link to="/student/login" className="button button-outline">Student Login</Link>
          </div>
          <div className="hero-note"><ShieldCheck size={17} /> A simple, secure space for learning and assessment.</div>
        </div>

        <div className="hero-visual">
          <div className="visual-glow" />
          <div className="visual-card">
            <div className="visual-top">
              <span className="visual-icon"><GraduationCap size={23} /></span>
              <span className="live-pill">ASSESSMENT HUB</span>
            </div>
            <p className="visual-kicker">YOUR PROGRESS STARTS HERE</p>
            <h2>Learn.<br />Practice.<br /><span>Excel.</span></h2>
            <div className="visual-rule" />
            <div className="visual-bottom"><span>FOCUSED LEARNING</span><BookOpenCheck size={20} /></div>
          </div>
          <div className="floating-badge">
            <Trophy size={18} />
            <span><b>Keep improving</b><small>One step at a time</small></span>
          </div>
        </div>
      </main>

      <section className="feature-strip wrap">
        <div><BookOpenCheck /><span><b>Structured practice</b><small>Build confidence through preparation.</small></span></div>
        <div><ShieldCheck /><span><b>Focused assessments</b><small>A clear space for taking exams.</small></span></div>
        <div><Trophy /><span><b>Track your progress</b><small>Review your results and keep growing.</small></span></div>
      </section>

      <footer className="landing-footer wrap">
        <span>© {new Date().getFullYear()} Zeez Assessment Hub</span>
        <span>Learn. Practice. Excel.</span>
      </footer>
    </div>
  );
}
