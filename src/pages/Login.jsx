import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, UserPlus, Moon, Sun, Globe, Sparkles } from 'lucide-react';
import { LOGO_URL, APP_NAME, APP_PHONE } from '../lib/constants';
import { useAuth } from '../context/AuthContext';
import { useThemeLang } from '../context/ThemeLangContext';
import { isFirebaseConfigured } from '../firebase';

export function Login() {
  const { login, quickDemoLogin, toast } = useAuth();
  const { lang, toggleLang, theme, toggleTheme, t } = useThemeLang();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    try {
      login(email, password);
      toast(lang === 'ar' ? 'أهلاً بك في IMPACT!' : 'Welcome to IMPACT!', 'success');
      navigate('/');
    } catch {
      setError(
        lang === 'ar'
          ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة'
          : 'Invalid email or password'
      );
    }
  };

  const handleDemo = (uid) => {
    quickDemoLogin(uid);
    navigate('/');
  };

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="row-between" style={{ marginBottom: 14 }}>
          <span className="badge badge-primary">
            <Sparkles size={13} />
            {isFirebaseConfigured ? 'Firebase Live' : t('demoMode')}
          </span>
          <div className="row" style={{ gap: 6 }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={toggleLang}>
              <Globe size={14} /> {t('langSwitch')}
            </button>
            <button type="button" className="btn btn-secondary btn-icon" onClick={toggleTheme} aria-label="Theme">
              {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
            </button>
          </div>
        </div>

        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <img
            src={LOGO_URL}
            alt={APP_NAME}
            style={{
              width: 112,
              height: 112,
              borderRadius: 24,
              objectFit: 'cover',
              margin: '0 auto 12px',
              border: '3px solid var(--brand-cyan)',
              boxShadow: 'var(--shadow-md)'
            }}
          />
          <h1 style={{ margin: 0, fontSize: '1.65rem', fontWeight: 900, background: 'var(--brand-gradient-accent)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            {APP_NAME}
          </h1>
          <p className="muted text-sm" style={{ margin: '4px 0 0' }}>{t('schoolTag')}</p>
        </div>

        <form onSubmit={handleSubmit} className="stack">
          <div className="field">
            <label>{lang === 'ar' ? 'البريد الإلكتروني' : 'Email'}</label>
            <input
              type="email"
              required
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@impact-egypt.org"
            />
          </div>
          <div className="field">
            <label>{lang === 'ar' ? 'كلمة المرور' : 'Password'}</label>
            <input
              type="password"
              required
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>
          {error && <div className="badge badge-danger" style={{ borderRadius: 10, padding: 10 }}>{error}</div>}
          <button type="submit" className="btn btn-primary btn-lg">
            <LogIn size={18} />
            {t('login')}
          </button>
        </form>

        <div className="divider" />

        <Link to="/register" className="btn btn-outline" style={{ width: '100%' }}>
          <UserPlus size={17} />
          {t('register')}
        </Link>

        {!isFirebaseConfigured && (
          <div style={{ marginTop: 18, padding: 12, borderRadius: 14, background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}>
            <div className="text-xs fw-bold muted" style={{ marginBottom: 8 }}>
              {lang === 'ar' ? 'دخول سريع لتجربة كل الصلاحيات:' : 'Quick Demo Login:'}
            </div>
            <div className="row" style={{ gap: 6 }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => handleDemo('u-super')}>
                {lang === 'ar' ? 'سوبر أدمن' : 'Super Admin'}
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleDemo('u-tota-admin')}>
                {lang === 'ar' ? 'أدمن توتا' : 'Tota Admin'}
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleDemo('u-mem-1')}>
                {lang === 'ar' ? 'عضو (الرجاله)' : 'Member'}
              </button>
            </div>
          </div>
        )}

        <div className="text-xs soft" style={{ textAlign: 'center', marginTop: 14 }}>
          {lang === 'ar' ? `للتواصل والحجز: ${APP_PHONE}` : `Contact: ${APP_PHONE}`}
        </div>
      </div>
    </div>
  );
}
