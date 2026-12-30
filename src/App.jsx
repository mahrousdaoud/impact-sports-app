import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeLangProvider } from './context/ThemeLangContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastHost } from './components/ToastHost';
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { PendingApproval } from './pages/PendingApproval';
import { StudentDashboard } from './pages/StudentDashboard';
import { Devotionals } from './pages/Devotionals';
import { PrayerWall } from './pages/PrayerWall';
import { CommunityGroup } from './pages/CommunityGroup';
import { Meetings } from './pages/Meetings';
import { Tournaments } from './pages/Tournaments';
import { DrillsLibrary } from './pages/DrillsLibrary';
import { Memories } from './pages/Memories';
import { WeeklyQuiz } from './pages/WeeklyQuiz';
import { MediaLibrary } from './pages/MediaLibrary';
import { Reports } from './pages/Reports';
import { Leaders } from './pages/Leaders';
import { AdminDashboard } from './pages/AdminDashboard';

function ProtectedApp() {
  const { currentUser, authLoading, needsProfileCompletion, perms } = useAuth();

  if (authLoading) {
    return (
      <div className="auth-screen">
        <div className="card" style={{ padding: '28px 36px', textAlign: 'center', fontWeight: 800 }}>
          IMPACT...
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  // Google Sign-In users must complete their group + phone + DOB before Approval Gate
  if (needsProfileCompletion) {
    return <Register googleMode />;
  }

  // Approval Gate before entering the app
  if (!perms.isApproved) {
    return <PendingApproval />;
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<StudentDashboard />} />
        <Route path="/devotionals" element={<Devotionals />} />
        <Route path="/prayers" element={<PrayerWall />} />
        <Route path="/community" element={<CommunityGroup />} />
        <Route path="/meetings" element={<Meetings />} />
        <Route path="/tournaments" element={<Tournaments />} />
        <Route path="/drills" element={<DrillsLibrary />} />
        <Route path="/memories" element={<Memories />} />
        <Route path="/quiz" element={<WeeklyQuiz />} />
        <Route path="/media" element={<MediaLibrary />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/leaders" element={<Leaders />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeLangProvider>
      <AuthProvider>
        <BrowserRouter>
          <ProtectedApp />
          <ToastHost />
        </BrowserRouter>
      </AuthProvider>
    </ThemeLangProvider>
  );
}
