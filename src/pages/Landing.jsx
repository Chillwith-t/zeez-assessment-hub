
import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpenCheck, ShieldCheck, Trophy, GraduationCap, Check, ClipboardCheck, BarChart3 } from 'lucide-react';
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
          <span className="eyebrow"><span className="eyebrow-dot" /> A BETTER WAY TO ASSESS</span>
          <h1>Every assessment.<br /><span>Clearer progress.</span></h1>
          <p className="hero-description">A calm, reliable place for students to take examinations and for educators to manage assessments, review results and support progress.</p>
          <div className="hero-actions">
            <Link to="/student/register" className="button">Get started as a student <ArrowRight size={18} /></Link>
            <Link to="/student/login" className="button button-outline">Student sign in</Link>
          </div>
          <div className="hero-note"><ShieldCheck size={17} /> Built for focused exams and straightforward results.</div>
        </div>

        <div className="hero-visual">
          <div className="visual-glow" />
          <div className="visual-card">
            <div className="visual-top">
              <span className="visual-icon"><GraduationCap size={23} /></span>
              <span className="live-pill">MADE FOR LEARNING</span>
            </div>
            <p className="visual-kicker">A CLEARER ASSESSMENT JOURNEY</p>
            <h2>Prepare.<br />Take your<br /><span>next step.</span></h2>
            <div className="visual-rule" />
            <div className="visual-bottom"><span>YOUR WORKSPACE, ALL IN ONE PLACE</span><BookOpenCheck size={20} /></div>
          </div>
          <div className="floating-badge">
            <Trophy size={18} />
            <span><b>Progress you can follow</b><small>Results in one clear view</small></span>
          </div>
        </div>
      </main>

      <section className="landing-details wrap" aria-labelledby="journey-title">
        <div className="landing-details-heading">
          <span className="eyebrow">ONE CONNECTED WORKSPACE</span>
          <h2 id="journey-title">Everything you need to move forward.</h2>
          <p>Purposeful tools make every step feel clear, from setting up an assessment to reviewing outcomes.</p>
        </div>
        <div className="landing-detail-grid">
          <article className="landing-detail-card">
            <span className="detail-icon"><ClipboardCheck size={21} /></span>
            <span className="detail-step">01 / ASSESS</span>
            <h3>Take exams with focus</h3>
            <p>A dedicated student space keeps available assessments and instructions easy to find.</p>
            <span className="detail-check"><Check size={15} /> Clear exam instructions</span>
          </article>
          <article className="landing-detail-card">
            <span className="detail-icon"><BarChart3 size={21} /></span>
            <span className="detail-step">02 / UNDERSTAND</span>
            <h3>See your results</h3>
            <p>Students can revisit submitted assessments, while administrators get a central results view.</p>
            <span className="detail-check"><Check size={15} /> Results in one place</span>
          </article>
          <article className="landing-detail-card">
            <span className="detail-icon"><ShieldCheck size={21} /></span>
            <span className="detail-step">03 / MANAGE</span>
            <h3>Keep work organised</h3>
            <p>Administrative tools bring student records, examinations and access management together.</p>
            <span className="detail-check"><Check size={15} /> A focused admin workspace</span>
          </article>
        </div>
      </section>

      <section className="feature-strip wrap">
        <div><BookOpenCheck /><span><b>Structured practice</b><small>Build confidence through preparation.</small></span></div>
        <div><ShieldCheck /><span><b>Focused assessments</b><small>A clear space for taking exams.</small></span></div>
        <div><Trophy /><span><b>Track your progress</b><small>Review your results and keep growing.</small></span></div>
      </section>

      <footer className="landing-footer wrap">
        <span>© {new Date().getFullYear()} Zeez Assessment Hub</span>
        <Link to="/admin/login">Administrator access <ArrowRight size={13} /></Link>
      </footer>
    </div>
  );
}
