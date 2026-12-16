
import React from 'react';
import { Routes, Route } from 'react-router-dom';

import Landing from './pages/Landing';
import StudentLogin from './pages/StudentLogin';
import StudentRegister from './pages/StudentRegister';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import AdminManagement from './pages/AdminManagement';
import StudentDashboard from './pages/StudentDashboard';
import Students from './pages/Students';
import Exams from './pages/Exams';
import Results from './pages/Results';
import NotFound from './pages/NotFound';
import ProtectedRoute from './components/ProtectedRoute';
import TakeExam from './pages/TakeExam';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/student/login" element={<StudentLogin />} />
      <Route path="/student/register" element={<StudentRegister />} />
      <Route path="/admin/login" element={<AdminLogin />} />

      <Route element={<ProtectedRoute role="admin" />}>
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/students" element={<Students />} />
        <Route path="/admin/exams" element={<Exams />} />
        <Route path="/admin/results" element={<Results />} />
        <Route path="/admin/management" element={<AdminManagement />} />
      </Route>

      <Route element={<ProtectedRoute role="student" />}>
        <Route path="/student" element={<StudentDashboard />} />
        <Route path="/student/results" element={<Results student />} />
      </Route>

      <Route path="/student/exam/:examId" element={<TakeExam />} />

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
