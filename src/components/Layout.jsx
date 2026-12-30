import React, { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  Home, BookOpen, HeartHandshake, MessageSquare, Calendar, Trophy,
  Dumbbell, Camera, Brain, Music, FileText, Star, ShieldCheck, Crown, UserCheck,
  Menu, X, Search, Moon, Sun, Globe, LogOut
} from 'lucide-react';
import { LOGO_URL, APP_NAME, getTeamName } from '../lib/constants';
import { useThemeLang } from '../context/ThemeLangContext';
import { useAuth } from '../context/AuthContext';
import { Avatar } from './Avatar';
import { NotificationBell } from './NotificationBell';
import { GlobalSearchModal } from './GlobalSearchModal';

export function Layout() {
  const { lang, toggleLang, theme, toggleTheme, t } = useThemeLang();
  const { currentUser, perms, logout, db } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const location = useLocation();

  const pendingAccessCount = (db.users || []).filter((u) => u.status === 'pending').length;

  const navGroups = [
    {
      label: lang === 'ar' ? 'الأساسية' : 'Main',
      items: [
        { to: '/', label: t('home'), icon: Home },
        { to: '/meetings', label: t('meetings'), icon: Calendar },
        { to: '/community', label: t('community'), icon: MessageSquare }
      ]
    },
    {
      label: lang === 'ar' ? 'الروحيات' : 'Spiritual',
      items: [
        { to: '/devotionals', label: t('devotionals'), icon: BookOpen },
        { to: '/prayers', label: t('prayers'), icon: HeartHandshake },
        { to: '/media', label: t('media'), icon: Music }
      ]
    },
    {
      label: lang === 'ar' ? 'الرياضة والمكتبات' : 'Sports & Libraries',
      items: [
        { to: '/tournaments', label: t('tournaments'), icon: Trophy },
        { to: '/drills', label: t('drills'), icon: Dumbbell },
        { to: '/memories', label: t('memories'), icon: Camera },
        { to: '/quiz', label: t('quiz'), icon: Brain },
        { to: '/reports', label: t('reports'), icon: FileText },
        { to: '/leaders', label: t('leaders'), icon: Star }
      ]
    }
  ];

  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="app-shell">
      <div className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`} onClick={closeSidebar} />

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <img src={LOGO_URL} alt={APP_NAME} className="sidebar-logo" />
          <div style={{ minWidth: 0, flex: 1 }}>
            <h1>{APP_NAME}</h1>
            <span>{lang === 'ar' ? 'الخدمة بالرياضة بمصر' : 'Youth Sports School'}</span>
          </div>
          <button className="btn btn-ghost btn-icon menu-btn" onClick={closeSidebar} aria-label="Close menu">
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {navGroups.map((group) => (
            <React.Fragment key={group.label}>
              <div className="nav-section-label">{group.label}</div>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={closeSidebar}
                    className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                  >
                    <Icon size={18} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </React.Fragment>
          ))}

          {perms.hasAnyAdminAccess && (
            <>
              <div className="nav-section-label">{lang === 'ar' ? 'الإدارة والتحكم' : 'Administration'}</div>
              <NavLink
                to="/admin"
                onClick={closeSidebar}
                className={() => `nav-link ${location.pathname === '/admin' && !location.search.includes('tab=roles') && !location.search.includes('tab=access') ? 'active' : ''}`}
              >
                <ShieldCheck size={18} />
                <span style={{ flex: 1 }}>{t('admin')}</span>
              </NavLink>
              {perms.isGeneralAdmin && (
                <NavLink
                  to="/admin?tab=access"
                  onClick={closeSidebar}
                  className={() => `nav-link ${location.pathname === '/admin' && location.search.includes('tab=access') ? 'active' : ''}`}
                >
                  <UserCheck size={18} />
                  <span style={{ flex: 1 }}>{lang === 'ar' ? 'بوابة الدخول' : 'Join Requests'}</span>
                  {pendingAccessCount > 0 && (
                    <span className="badge badge-danger">{pendingAccessCount}</span>
                  )}
                </NavLink>
              )}
              {perms.isSuperAdmin && (
                <NavLink
                  to="/admin?tab=roles"
                  onClick={closeSidebar}
                  className={() => `nav-link ${location.pathname === '/admin' && location.search.includes('tab=roles') ? 'active' : ''}`}
                >
                  <Crown size={18} color="#F97316" />
                  <span style={{ flex: 1 }}>{lang === 'ar' ? 'الأدمنز والصلاحيات' : 'Admins & Roles'}</span>
                </NavLink>
              )}
            </>
          )}
        </nav>

        <div className="sidebar-footer">
          <div className="row" style={{ gap: 9, minWidth: 0 }}>
            <Avatar name={currentUser?.name} src={currentUser?.photo} size={36} />
            <div style={{ minWidth: 0 }}>
              <div className="fw-bold text-sm" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {currentUser?.name}
              </div>
              <div className="text-xs soft">{getTeamName(currentUser?.team, lang)}</div>
            </div>
          </div>
          <button className="btn btn-ghost btn-icon" onClick={logout} title={t('logout')} aria-label={t('logout')}>
            <LogOut size={17} />
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="btn btn-secondary btn-icon menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={19} />
            </button>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => setSearchOpen(true)}
              style={{ gap: 8, paddingInline: 12 }}
            >
              <Search size={15} />
              <span className="muted" style={{ fontWeight: 600 }}>{t('search')}</span>
            </button>
          </div>

          <div className="topbar-right">
            <button className="btn btn-secondary btn-sm" onClick={toggleLang} title="Switch language">
              <Globe size={15} />
              <span>{t('langSwitch')}</span>
            </button>
            <button className="btn btn-secondary btn-icon" onClick={toggleTheme} title="Switch theme" aria-label="Theme">
              {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
            </button>
            <NotificationBell />
          </div>
        </header>

        <main className="page-content">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Quick Navigation */}
      <nav className="mobile-bottom-nav">
        {[
          { to: '/', label: t('home'), icon: Home },
          { to: '/devotionals', label: lang === 'ar' ? 'الخلوة' : 'Khulwa', icon: BookOpen },
          { to: '/meetings', label: t('meetings'), icon: Calendar },
          { to: '/community', label: t('community'), icon: MessageSquare },
          { to: perms.hasAnyAdminAccess ? '/admin' : '/prayers', label: perms.hasAnyAdminAccess ? t('admin') : t('prayers'), icon: perms.hasAnyAdminAccess ? ShieldCheck : HeartHandshake }
        ].map((item) => {
          const Icon = item.icon;
          const active = item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to);
          return (
            <NavLink key={item.to} to={item.to} className={`mobile-bottom-item ${active ? 'active' : ''}`}>
              <Icon size={19} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {searchOpen && <GlobalSearchModal onClose={() => setSearchOpen(false)} />}
    </div>
  );
}
