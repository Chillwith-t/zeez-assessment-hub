
import React from 'react';
import { GraduationCap } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Brand({ light = false }) {
  return (
    <Link className={`brand ${light ? 'brand-light' : ''}`} to="/">
      <span className="brand-mark">
        <GraduationCap size={25} />
      </span>
      <span className="brand-copy">
        <strong>ZEEZ</strong>
        <small>ASSESSMENT HUB</small>
      </span>
    </Link>
  );
}
