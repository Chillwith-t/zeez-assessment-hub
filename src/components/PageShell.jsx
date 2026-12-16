
import React from 'react';
import Brand from './Brand';

export default function PageShell({ eyebrow, title, description, children }) {
  return (
    <main className="auth-page">
      <section className="auth-card">
        <Brand />

        <div className="auth-heading">
          {eyebrow && <span className="eyebrow">{eyebrow}</span>}
          <h1>{title}</h1>
          {description && <p>{description}</p>}
        </div>

        {children}
      </section>

      <p className="copyright">
        © {new Date().getFullYear()} Zeez Assessment Hub
      </p>
    </main>
  );
}
