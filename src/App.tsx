import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar.tsx';
import Home from './components/Home.tsx';
import Login from './components/Login.tsx';
import Register from './components/Register.tsx';
import PatientDashboard from './components/PatientDashboard.tsx';
import DoctorDashboard from './components/DoctorDashboard.tsx';
import BookAppointment from './components/BookAppointment.tsx';
import PrescriptionsList from './components/PrescriptionsList.tsx';
import UserProfile from './components/UserProfile.tsx';
import AdminDashboard from './components/AdminDashboard.tsx';
import Pharmacy from './components/Pharmacy.tsx';
import LabTests from './components/LabTests.tsx';
import Hospitals from './components/Hospitals.tsx';
import EmergencySuite from './components/EmergencySuite.tsx';
import { api, getSavedUser, clearAuth } from './api.ts';
import { Stethoscope, AlertTriangle } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [currentView, setCurrentView] = useState<string>('home');
  const [preselectedDoctorId, setPreselectedDoctorId] = useState<string | null>(null);
  const [sessionChecking, setSessionChecking] = useState(true);
  const [language, setLanguage] = useState<string>(localStorage.getItem('hc_lang') || 'en');

  // Authenticate session on reload
  useEffect(() => {
    async function verifySession() {
      try {
        const saved = getSavedUser();
        if (saved) {
          // Verify with backend
          const res = await api.getMe();
          setUser(res.user);
        }
      } catch (err) {
        console.error('Session verification expired or failed:', err);
        clearAuth();
        setUser(null);
      } finally {
        setSessionChecking(false);
      }
    }
    verifySession();
  }, []);

  const handleLanguageChange = (lang: string) => {
    localStorage.setItem('hc_lang', lang);
    setLanguage(lang);
  };

  const handleLoginSuccess = (authenticatedUser: any) => {
    setUser(authenticatedUser);
    // Intuitively navigate them to their matching dashboard
    if (authenticatedUser.role === 'doctor') {
      setCurrentView('doctor-dashboard');
    } else if (authenticatedUser.role === 'admin') {
      setCurrentView('admin-dashboard');
    } else {
      setCurrentView('patient-dashboard');
    }
  };

  const handleRegisterSuccess = (authenticatedUser: any) => {
    setUser(authenticatedUser);
    if (authenticatedUser.role === 'doctor') {
      setCurrentView('doctor-dashboard');
    } else if (authenticatedUser.role === 'admin') {
      setCurrentView('admin-dashboard');
    } else {
      setCurrentView('patient-dashboard');
    }
  };

  const handleProfileUpdate = (updatedUser: any) => {
    setUser(updatedUser);
  };

  const handleLogout = () => {
    setUser(null);
    setCurrentView('home');
  };

  const handleNavigation = (view: string, doctorId: string | null = null) => {
    if (doctorId) {
      setPreselectedDoctorId(doctorId);
    } else {
      setPreselectedDoctorId(null);
    }
    setCurrentView(view);
  };

  // Guard routes based on authentication state
  const renderView = () => {
    if (sessionChecking) {
      return (
        <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
          <div className="flex items-center space-x-2 animate-pulse">
            <Stethoscope className="h-10 w-10 text-emerald-600 animate-spin text-emerald-650" />
            <span className="font-extrabold text-gray-900 text-lg">Securely syncing health records portal...</span>
          </div>
        </div>
      );
    }

    const needsAuth = ['patient-dashboard', 'doctor-dashboard', 'admin-dashboard', 'book', 'prescriptions', 'profile'].includes(currentView);
    if (needsAuth && !user) {
      // Force Login route
      return <Login onLoginSuccess={handleLoginSuccess} onNavigate={(v) => handleNavigation(v)} />;
    }

    switch (currentView) {
      case 'home':
        return <Home user={user} onNavigate={(v, docId) => handleNavigation(v, docId || null)} language={language} />;
      case 'login':
        return <Login onLoginSuccess={handleLoginSuccess} onNavigate={(v) => handleNavigation(v)} language={language} />;
      case 'register':
        return <Register onRegisterSuccess={handleRegisterSuccess} onNavigate={(v) => handleNavigation(v)} language={language} />;
      
      case 'patient-dashboard':
        if (user?.role !== 'patient') {
          if (user?.role === 'admin') {
            return <AdminDashboard user={user} onNavigate={(v) => handleNavigation(v)} language={language} />;
          }
          return <DoctorDashboard user={user} onNavigate={(v) => handleNavigation(v)} language={language} />;
        }
        return <PatientDashboard user={user} onNavigate={(v, extra) => handleNavigation(v, extra || null)} language={language} />;
      
      case 'doctor-dashboard':
        if (user?.role !== 'doctor') {
          if (user?.role === 'admin') {
            return <AdminDashboard user={user} onNavigate={(v) => handleNavigation(v)} language={language} />;
          }
          return <PatientDashboard user={user} onNavigate={(v) => handleNavigation(v)} language={language} />;
        }
        return <DoctorDashboard user={user} onNavigate={(v) => handleNavigation(v)} language={language} />;

      case 'admin-dashboard':
        if (user?.role !== 'admin') {
          return <Home user={user} onNavigate={(v, docId) => handleNavigation(v, docId || null)} language={language} />;
        }
        return <AdminDashboard user={user} onNavigate={(v) => handleNavigation(v)} language={language} />;
      
      case 'book':
        if (user?.role !== 'patient') {
          return (
            <div className="text-center py-24 bg-white m-10 border rounded-xl max-w-lg mx-auto space-y-4 shadow-sm p-6">
              <AlertTriangle className="h-12 w-12 text-amber-500 mx-auto" />
              <p className="font-bold text-gray-800">Only Patient accounts can schedule medical appointments.</p>
              <button onClick={() => setCurrentView('doctor-dashboard')} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer">
                Return to Doctor Dashboard
              </button>
            </div>
          );
        }
        return (
          <BookAppointment
            user={user}
            preselectedDoctorId={preselectedDoctorId}
            onNavigate={(v) => handleNavigation(v)}
            language={language}
          />
        );
      
      case 'prescriptions':
        return <PrescriptionsList user={user} onNavigate={(v) => handleNavigation(v)} language={language} />;
      
      case 'profile':
        return <UserProfile user={user} onProfileUpdate={handleProfileUpdate} language={language} />;

      case 'pharmacy':
        return <Pharmacy user={user} onNavigate={(v) => handleNavigation(v)} language={language} />;

      case 'labs':
        return <LabTests user={user} onNavigate={(v) => handleNavigation(v)} language={language} />;

      case 'hospitals':
        return <Hospitals user={user} onNavigate={(v) => handleNavigation(v)} language={language} />;

      case 'emergency':
        return <EmergencySuite user={user} onNavigate={(v) => handleNavigation(v)} language={language} />;
      
      default:
        return <Home user={user} onNavigate={(v, docId) => handleNavigation(v, docId || null)} language={language} />;
    }
  };

  return (
    <div className="font-sans antialiased bg-slate-50 min-h-screen text-gray-900">
      {/* 1. Global Navigation Bar */}
      <Navbar
        user={user}
        currentView={currentView}
        onNavigate={(v) => handleNavigation(v)}
        onLogout={handleLogout}
        language={language}
        onChangeLanguage={handleLanguageChange}
      />

      {/* 2. Page Canvas Frame */}
      <main className="min-h-[calc(100vh-4rem)]">
        {renderView()}
      </main>
    </div>
  );
}
