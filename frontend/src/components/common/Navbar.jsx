import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Globe, LayoutDashboard, LogIn, LogOut, MapPin, Menu, UserPlus, X } from 'lucide-react';
import { getDashboardPathByRole, ROLE_LABELS } from '../../constants/roles.js';
import { useAppContext } from '../../context/AppContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import NotificationBellMenu from './NotificationBellMenu.jsx';

export default function Navbar() {
  const { appName } = useAppContext();
  const { user, isAuthenticated, logout } = useAuth();
  const { language, setLanguage, languages, t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const closeMobileMenu = () => setMobileMenuOpen(false);

  const handleLogout = async () => {
    closeMobileMenu();
    await logout();
    navigate('/login', { replace: true });
  };

  const dashboardPath = user ? getDashboardPathByRole(user.role) : '/';

  const sectionLinks = [
    { label: t('navSearch'), href: '/#search' },
    { label: t('navHowItWorks'), href: '/#how-it-works' },
    { label: t('navFeatures'), href: '/#features' },
    { label: t('navAbout'), href: '/#about' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3 sm:px-6 lg:px-8">
        <Link
          to="/"
          onClick={closeMobileMenu}
          className="group flex min-h-[44px] items-center gap-3 rounded-xl focus-visible:outline-none"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-sm shadow-emerald-600/25 transition-transform duration-200 group-hover:scale-105">
            <MapPin className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="flex flex-col">
            <span className="font-display text-base font-bold tracking-tight text-slate-900 sm:text-lg">
              {appName}
            </span>
            <span className="text-[11px] font-medium tracking-wide text-emerald-700 uppercase">
              Smart Urban Mobility
            </span>
          </div>
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
          <NavLink
            to="/map"
            className={({ isActive }) =>
              `inline-flex min-h-[40px] items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`
            }
          >
            {t('navLiveMap')}
          </NavLink>
          {sectionLinks.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="inline-flex min-h-[40px] items-center rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              {item.label}
            </a>
          ))}
          <NavLink
            to="/status"
            className={({ isActive }) =>
              `inline-flex min-h-[40px] items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`
            }
          >
            {t('navStatus')}
          </NavLink>
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {/* Marathi / Hindi / English Language Switcher */}
          <div
            role="group"
            aria-label={t('languageLabel')}
            className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1"
          >
            <Globe className="mx-1.5 h-4 w-4 text-slate-500" aria-hidden="true" />
            {languages.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => setLanguage(lang.code)}
                aria-pressed={language === lang.code}
                className={`min-h-[32px] cursor-pointer rounded-lg px-2 py-1 text-xs font-semibold transition ${
                  language === lang.code
                    ? 'bg-white text-emerald-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lang.shortLabel}
              </button>
            ))}
          </div>

          <NotificationBellMenu />

          {isAuthenticated ? (
            <>
              <Badge color="emerald" dot>
                {ROLE_LABELS[user.role] || user.role}
              </Badge>
              <Button to={dashboardPath} variant="primary" size="sm" leftIcon={LayoutDashboard}>
                {t('navDashboard')}
              </Button>
              <Button variant="outline" size="sm" leftIcon={LogOut} onClick={handleLogout}>
                {t('navLogout')}
              </Button>
            </>
          ) : (
            <>
              <Button to="/login" variant="outline" size="sm" leftIcon={LogIn}>
                {t('navSignIn')}
              </Button>
              <Button to="/register" variant="primary" size="sm" leftIcon={UserPlus}>
                {t('navRegister')}
              </Button>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <NotificationBellMenu />
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-700 transition hover:bg-slate-100"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 shadow-lg lg:hidden">
          {/* Mobile Language Switcher */}
          <div className="mb-3 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <Globe className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              {t('languageLabel')}
            </span>
            <div className="flex gap-1">
              {languages.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => setLanguage(lang.code)}
                  aria-pressed={language === lang.code}
                  className={`min-h-[36px] rounded-lg px-2.5 py-1 text-xs font-semibold ${
                    language === lang.code
                      ? 'bg-emerald-600 text-white'
                      : 'bg-white text-slate-700 ring-1 ring-slate-200'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </div>

          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            <NavLink
              to="/map"
              onClick={closeMobileMenu}
              className={({ isActive }) =>
                `min-h-[44px] rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              {t('navLiveMap')}
            </NavLink>
            {sectionLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={closeMobileMenu}
                className="min-h-[44px] rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
              >
                {item.label}
              </a>
            ))}
            <NavLink
              to="/status"
              onClick={closeMobileMenu}
              className={({ isActive }) =>
                `min-h-[44px] rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              {t('navStatus')}
            </NavLink>

            <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
              {isAuthenticated ? (
                <>
                  <div className="flex items-center justify-between px-1 pb-1">
                    <span className="text-xs font-medium text-slate-600">{user.fullName}</span>
                    <Badge color="emerald" dot>
                      {ROLE_LABELS[user.role] || user.role}
                    </Badge>
                  </div>
                  <Button
                    to={dashboardPath}
                    onClick={closeMobileMenu}
                    variant="primary"
                    size="md"
                    leftIcon={LayoutDashboard}
                    fullWidth
                  >
                    {t('navDashboard')}
                  </Button>
                  <Button
                    variant="outline"
                    size="md"
                    leftIcon={LogOut}
                    onClick={handleLogout}
                    fullWidth
                  >
                    {t('navLogout')}
                  </Button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    to="/login"
                    onClick={closeMobileMenu}
                    variant="outline"
                    size="md"
                    leftIcon={LogIn}
                    fullWidth
                  >
                    {t('navSignIn')}
                  </Button>
                  <Button
                    to="/register"
                    onClick={closeMobileMenu}
                    variant="primary"
                    size="md"
                    leftIcon={UserPlus}
                    fullWidth
                  >
                    {t('navRegister')}
                  </Button>
                </div>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
