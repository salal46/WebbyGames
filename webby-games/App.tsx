import React from 'react';
import { HashRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import UploadPage from './pages/Upload';
import GameDetails from './pages/GameDetails';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import Courses from './pages/Courses';
import CourseDetails from './pages/CourseDetails';
import UploadCourse from './pages/UploadCourse';
import UpcomingGames from './pages/UpcomingGames';
import { LanguageProvider, useLanguage } from './contexts/LanguageContext';

// Footer component embedded for simplicity
const Footer = () => {
  const { t } = useLanguage();
  return (
    <footer className="bg-dark-900 border-t border-dark-700 py-8 mt-auto">
      <div className="container mx-auto px-4 text-center text-gray-500 text-sm">
        <p className="mb-2">{t.appTitle} &copy; {new Date().getFullYear()}</p>
      </div>
    </footer>
  );
};

const AppContent: React.FC = () => {
  const location = useLocation();
  // Don't show public navbar on admin dashboard to keep it clean
  const showNavbar = !location.pathname.startsWith('/admin/dashboard');

  return (
    <div className="flex flex-col min-h-screen bg-dark-900 text-gray-100 font-sans">
      {showNavbar && <Navbar />}
      <main className="flex-grow">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/upload" element={<UploadPage />} />
          <Route path="/upcoming" element={<UpcomingGames />} />
          <Route path="/game/:id" element={<GameDetails />} />
          <Route path="/courses" element={<Courses />} />
          <Route path="/upload-course" element={<UploadCourse />} />
          <Route path="/course/:id" element={<CourseDetails />} />
          <Route path="/admin" element={<AdminLogin />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
};

const App: React.FC = () => {
  return (
    <LanguageProvider>
      <Router>
        <AppContent />
      </Router>
    </LanguageProvider>
  );
};

export default App;