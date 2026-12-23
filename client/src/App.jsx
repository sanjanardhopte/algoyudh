import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import './quiz.css';
import './site.css';
import { AuthProvider } from './context/AuthContext.jsx';
import { Particles } from './components/fx.jsx';
import SiteLayout from './components/layout/SiteLayout.jsx';
import RequireAuth from './components/layout/RequireAuth.jsx';
import HomePage from './pages/HomePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import CodingArenaPage from './pages/CodingArenaPage.jsx';
import JoinPage from './pages/JoinPage.jsx';
import LeaderboardPage from './pages/LeaderboardPage.jsx';
import ActivityPage from './pages/ActivityPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import AboutPage from './pages/AboutPage.jsx';
import QuizDashboard from './pages/quiz/QuizDashboard.jsx';
import QuizRoomPage from './pages/quiz/QuizRoomPage.jsx';
import { DashboardPage, AchievementsPage, JoinRoomPage, SettingsPage } from './pages/AccountPages.jsx';

// old invite links (?room=... and ?quiz=...) keep working
function Index() {
  const params = new URLSearchParams(useLocation().search);
  if (params.get('room')) return <Navigate to={`/coding/room/${params.get('room')}`} replace />;
  if (params.get('quiz')) return <Navigate to={`/quiz/room/${params.get('quiz')}`} replace />;
  return <HomePage />;
}

const NotFound = () => (
  <>
    <h1>Page not found</h1>
    <p className="subtitle">That page does not exist.</p>
  </>
);

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Particles />
        <Routes>
          <Route element={<SiteLayout />}>
            <Route index element={<Index />} />
            <Route path="coding" element={<CodingArenaPage />} />
            <Route path="quiz" element={<QuizDashboard />} />
            <Route path="leaderboard" element={<LeaderboardPage />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="activity" element={<RequireAuth><ActivityPage /></RequireAuth>} />
            <Route path="profile" element={<RequireAuth><ProfilePage /></RequireAuth>} />
            <Route path="dashboard" element={<RequireAuth><DashboardPage /></RequireAuth>} />
            <Route path="achievements" element={<RequireAuth><AchievementsPage /></RequireAuth>} />
            <Route path="join" element={<RequireAuth><JoinRoomPage /></RequireAuth>} />
            <Route path="settings" element={<RequireAuth><SettingsPage /></RequireAuth>} />
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<LoginPage initial="register" />} />
            <Route path="*" element={<NotFound />} />
          </Route>
          <Route path="coding/room/:roomId" element={<RequireAuth><JoinPage /></RequireAuth>} />
          <Route path="quiz/room/:roomId" element={<RequireAuth><QuizRoomPage /></RequireAuth>} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}