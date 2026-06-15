import React, { useState } from 'react';
import { Stethoscope, User as UserIcon, LogOut, Calendar, ShieldAlert, Award, Globe, ShieldCheck } from 'lucide-react';
import { clearAuth } from '../api.ts';

interface NavbarProps {
  user: any;
  currentView: string;
  onNavigate: (view: string) => void;
  onLogout: () => void;
  language?: string;
  onChangeLanguage?: (lang: string) => void;
}

export default function Navbar({ 
  user, 
  currentView, 
  onNavigate, 
  onLogout, 
  language = 'en', 
  onChangeLanguage 
}: NavbarProps) {
  const [langOpen, setLangOpen] = useState(false);

  const handleLogoutClick = () => {
    clearAuth();
    onLogout();
  };

  const handleLangSelect = (lang: string) => {
    if (onChangeLanguage) {
      onChangeLanguage(lang);
    }
    setLangOpen(false);
  };

  const languages = [
    { code: 'en', label: 'EN • English' },
    { code: 'te', label: 'TE • తెలుగు' },
    { code: 'hi', label: 'HI • हिन्दी' }
  ];

  const currentLangLabel = languages.find(l => l.code === language)?.label.split(' • ')[0] || 'EN';

  // Translations
  const navHome = { en: 'Home', te: 'హోమ్', hi: 'मुख्य पृष्ठ' };
  const navDash = { en: 'My Dashboard', te: 'నా డాష్‌బోర్డ్', hi: 'मेरा डैशबोर्ड' };
  const navBook = { en: 'Book Appointment', te: 'అపాయింట్మెంట్ బుక్ చేయండి', hi: 'अपॉइंटमेंट बुक करें' };
  const navAdmin = { en: 'Admin Console', te: 'అడ్మిన్ కన్సోల్', hi: 'एडमिन कंसोल' };
  const navPresc = { en: 'Prescriptions', te: 'ప్రిస్క్రిప్షన్లు', hi: 'नुस्खे' };
  const navPharmacy = { en: 'Pharmacy', te: 'ఫార్మసీ', hi: 'फार्मेसी' };
  const navLabs = { en: 'Diagnostics', te: 'రోగనిర్ధారణలు', hi: 'डायग्नोस्टिक्स' };
  const navHospitals = { en: 'Hospitals', te: 'ఆసుపత్రులు', hi: 'अस्पताल' };
  const navDoctor = { en: 'Doctor Dashboard', te: 'డాక్టర్ డాష్‌బోర్డ్', hi: 'डॉक्टर डैशबोर्ड' };

  // Mobile Translations
  const navHomeShort = { en: 'Home', te: 'హోమ్', hi: 'मुख्य' };
  const navDashShort = { en: 'Dashboard', te: 'డాష్‌బోర్డ్', hi: 'डैशबोर्ड' };
  const navBookShort = { en: 'Book', te: 'బుకింగ్', hi: 'बुक' };
  const navPrescShort = { en: 'Prescripts', te: 'మందులు', hi: 'पर्चे' };
  const navAdminShort = { en: 'Admin', te: 'అడ్మిన్', hi: 'एडमिन' };

  return (
    <nav className="sticky top-0 z-50 bg-white border-b border-gray-100 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo Brand / Title */}
          <div className="flex items-center">
            <button 
              id="btn-brand-logo"
              onClick={() => onNavigate('home')} 
              className="flex items-center space-x-2 cursor-pointer group text-left"
            >
              <div className="p-2 bg-emerald-50 rounded-lg group-hover:bg-emerald-100 transition-colors">
                <Stethoscope className="h-6 w-6 text-emerald-600" />
              </div>
              <div>
                <span className="font-bold text-lg text-gray-900 tracking-tight block">PrescribeFlow</span>
                <span className="text-[10px] text-gray-500 font-medium block">CARE PORTAL</span>
              </div>
            </button>
          </div>

          {/* Navigation Links */}
          <div className="hidden md:flex items-center space-x-2">
            <button
              id="nav-home"
              onClick={() => onNavigate('home')}
              className={`px-2.5 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                currentView === 'home' 
                  ? 'bg-emerald-50 text-emerald-700' 
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              {navHome[language as 'en'|'te'] || navHome.en}
            </button>

            <button
              id="nav-pharmacy"
              onClick={() => onNavigate('pharmacy')}
              className={`px-2.5 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                currentView === 'pharmacy' ? 'bg-emerald-50 text-emerald-700' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              {navPharmacy[language as 'en'|'te'] || navPharmacy.en}
            </button>

            <button
              id="nav-labs"
              onClick={() => onNavigate('labs')}
              className={`px-2.5 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                currentView === 'labs' ? 'bg-emerald-50 text-emerald-700' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              {navLabs[language as 'en'|'te'] || navLabs.en}
            </button>

            <button
              id="nav-hospitals"
              onClick={() => onNavigate('hospitals')}
              className={`px-2.5 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                currentView === 'hospitals' ? 'bg-emerald-50 text-emerald-700' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              {navHospitals[language as 'en'|'te'] || navHospitals.en}
            </button>

            {user ? (
              <>
                {user.role === 'admin' && (
                  <button
                    id="nav-admin-dashboard"
                    onClick={() => onNavigate('admin-dashboard')}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-extrabold transition-colors cursor-pointer ${
                      currentView === 'admin-dashboard' 
                        ? 'bg-purple-50 text-purple-700 border border-purple-100' 
                        : 'text-purple-600 hover:text-purple-900 hover:bg-purple-50/55'
                    }`}
                  >
                    <span>{navAdmin[language as 'en'|'te'] || navAdmin.en}</span>
                  </button>
                )}

                {user.role === 'patient' && (
                  <>
                    <button
                      id="nav-patient-dashboard"
                      onClick={() => onNavigate('patient-dashboard')}
                      className={`px-2.5 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                        currentView === 'patient-dashboard' 
                          ? 'bg-emerald-50 text-emerald-700' 
                          : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                      }`}
                    >
                      {navDash[language as 'en'|'te'] || navDash.en}
                    </button>
                    <button
                      id="nav-book-appointment"
                      onClick={() => onNavigate('book')}
                      className={`px-2.5 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                        currentView === 'book' 
                          ? 'bg-emerald-50 text-emerald-700' 
                          : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                      }`}
                    >
                      {navBook[language as 'en'|'te'] || navBook.en}
                    </button>
                  </>
                )}

                {user.role === 'doctor' && (
                  <button
                    id="nav-doctor-dashboard"
                    onClick={() => onNavigate('doctor-dashboard')}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                      currentView === 'doctor-dashboard' 
                        ? 'bg-emerald-50 text-emerald-700' 
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                    }`}
                  >
                    {navDoctor[language as 'en'|'te'] || navDoctor.en}
                  </button>
                )}

                <button
                  id="nav-prescriptions"
                  onClick={() => onNavigate('prescriptions')}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                    currentView === 'prescriptions' 
                      ? 'bg-emerald-50 text-emerald-700' 
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  {navPresc[language as 'en'|'te'] || navPresc.en}
                </button>
              </>
            ) : null}
          </div>

          {/* User Auth Buttons / Dropdown */}
          <div className="flex items-center space-x-3">
            
            {/* Language Bar Selector */}
            <div className="relative">
              <button
                id="btn-language-selector"
                onClick={() => setLangOpen(!langOpen)}
                className="p-2 border border-gray-100 rounded-lg text-xs font-bold text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition flex items-center cursor-pointer"
              >
                <span>{currentLangLabel}</span>
              </button>

              {langOpen && (
                <div id="language-dropdown-panel" className="absolute right-0 mt-1.5 w-32 bg-white border border-gray-150 rounded-xl shadow-lg ring-1 ring-black/5 z-55 overflow-hidden">
                  <div className="py-1">
                    {languages.map(lang => (
                      <button
                        id={`btn-lang-opt-${lang.code}`}
                        key={lang.code}
                        onClick={() => handleLangSelect(lang.code)}
                        className={`w-full text-left px-3 py-2 text-xs font-semibold hover:bg-emerald-50 cursor-pointer ${
                          language === lang.code ? 'text-emerald-700 bg-emerald-50/50' : 'text-gray-700'
                        }`}
                      >
                        {lang.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {user ? (
              <div className="flex items-center space-x-3">
                <button
                  id="nav-user-profile"
                  onClick={() => onNavigate('profile')}
                  className="flex items-center space-x-2 p-1.5 rounded-lg hover:bg-gray-50 transition-colors text-left"
                >
                  <img
                    id="user-avatar-tag"
                    src={user.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150'}
                    alt={user.name}
                    className="h-8 w-8 rounded-full border border-gray-250 object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="hidden sm:block">
                    <p className="text-xs font-semibold text-gray-800 leading-none">{user.name}</p>
                    <p className="text-[10px] uppercase font-bold text-emerald-600 tracking-wider">
                      {user.role === 'doctor' ? `DR. • ${user.doctorProfile?.specialization || 'MD'}` : user.role === 'admin' ? 'SYSTEM ADMIN' : 'PATIENT'}
                    </p>
                  </div>
                </button>

                <button
                  id="btn-auth-logout"
                  onClick={handleLogoutClick}
                  title="Sign Out"
                  className="px-2.5 py-1.5 text-xs font-bold text-gray-500 hover:text-red-500 rounded-lg hover:bg-red-50 transition-colors cursor-pointer border border-transparent hover:border-red-100"
                >
                  <span>{language === 'te' ? 'సైన్ అవుట్' : 'Sign Out'}</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <button
                  id="btn-nav-login"
                  onClick={() => onNavigate('login')}
                  className="px-3.5 py-1.5 text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-50 rounded-lg transition-colors cursor-pointer"
                >
                  {language === 'te' ? 'లాగిన్' : 'Log In'}
                </button>
                <button
                  id="btn-nav-register"
                  onClick={() => onNavigate('register')}
                  className="px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm hover:shadow-md transition-all cursor-pointer"
                >
                  {language === 'te' ? 'నమోదు' : 'Register'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Sub-Navigation Tray */}
      <div className="md:hidden border-t border-gray-50 bg-gray-50 px-4 py-2 flex justify-around">
        <button
          id="mobile-nav-home"
          onClick={() => onNavigate('home')}
          className={`flex flex-col items-center p-1 text-[11px] font-bold ${
            currentView === 'home' ? 'text-emerald-700 border-b-2 border-emerald-600' : 'text-gray-500'
          }`}
        >
          {navHomeShort[language as 'en'|'te'] || navHomeShort.en}
        </button>

        {user ? (
          <>
            {user.role === 'admin' && (
              <button
                id="mobile-nav-admin"
                onClick={() => onNavigate('admin-dashboard')}
                className={`flex flex-col items-center p-1 text-[11px] font-bold ${
                  currentView === 'admin-dashboard' ? 'text-purple-700 border-b-2 border-purple-600' : 'text-purple-500'
                }`}
              >
                {navAdminShort[language as 'en'|'te'] || navAdminShort.en}
              </button>
            )}

            {user.role === 'patient' && (
              <>
                <button
                  id="mobile-nav-patient-dashboard"
                  onClick={() => onNavigate('patient-dashboard')}
                  className={`flex flex-col items-center p-1 text-[11px] font-bold ${
                    currentView === 'patient-dashboard' ? 'text-emerald-700 border-b-2 border-emerald-600' : 'text-gray-500'
                  }`}
                >
                  {navDashShort[language as 'en'|'te'] || navDashShort.en}
                </button>
                <button
                  id="mobile-nav-book"
                  onClick={() => onNavigate('book')}
                  className={`flex flex-col items-center p-1 text-[11px] font-bold ${
                    currentView === 'book' ? 'text-emerald-700 border-b-2 border-emerald-600' : 'text-gray-500'
                  }`}
                >
                  {navBookShort[language as 'en'|'te'] || navBookShort.en}
                </button>
              </>
            )}

            {user.role === 'doctor' && (
              <button
                id="mobile-nav-doctor-dashboard"
                onClick={() => onNavigate('doctor-dashboard')}
                className={`flex flex-col items-center p-1 text-[11px] font-bold ${
                  currentView === 'doctor-dashboard' ? 'text-emerald-700 border-b-2 border-emerald-600' : 'text-gray-500'
                }`}
              >
                {navDashShort[language as 'en'|'te'] || navDashShort.en}
              </button>
            )}

            <button
              id="mobile-nav-prescriptions"
              onClick={() => onNavigate('prescriptions')}
              className={`flex flex-col items-center p-1 text-[11px] font-bold ${
                currentView === 'prescriptions' ? 'text-emerald-700 border-b-2 border-emerald-600' : 'text-gray-500'
              }`}
            >
              {navPrescShort[language as 'en'|'te'] || navPrescShort.en}
            </button>
          </>
        ) : null}
      </div>
    </nav>
  );
}
