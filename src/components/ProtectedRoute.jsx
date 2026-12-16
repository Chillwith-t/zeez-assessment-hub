
import React, { useEffect, useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { supabase, isSupabaseConfigured } from '../services/supabase';

export default function ProtectedRoute({ role }) {
  const [status, setStatus] = useState('checking');

  useEffect(() => {
    let active = true;

    async function checkAccess() {
      try {
        if (!isSupabaseConfigured) {
          if (active) setStatus('unconfigured');
          return;
        }

        const { data: { session }, error: sessionError } =
          await supabase.auth.getSession();

        if (sessionError) throw sessionError;

        if (!session) {
          if (active) setStatus('signed-out');
          return;
        }

        const { data: profile, error } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', session.user.id)
          .single();

        if (error) throw error;

        if (active) {
          setStatus(profile?.role === role ? 'allowed' : 'denied');
        }
      } catch (error) {
        console.error('Access check failed:', error);
        if (active) setStatus('denied');
      }
    }

    checkAccess();

    return () => {
      active = false;
    };
  }, [role]);

  if (status === 'checking') {
    return <div className="screen-message">Loading administrator account...</div>;
  }

  if (status === 'unconfigured') {
    return <Navigate to="/" replace />;
  }

  if (status !== 'allowed') {
    return (
      <Navigate
        to={role === 'admin' ? '/admin/login' : '/student/login'}
        replace
      />
    );
  }

  return <Outlet />;
}
