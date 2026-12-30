import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, UserPlus, Moon, Sun, Globe, Sparkles } from 'lucide-react';
import { LOGO_URL, APP_NAME, APP_PHONE } from '../lib/constants';
import { useAuth } from '../context/AuthContext';
import { useThemeLang } from '../context/ThemeLangContext';
import { isFirebaseConfigured } from '../firebase';

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

export function Login() {
  const { login, loginWithGoogle, quickDemoLogin, toast } = useAuth();
  const { lang, toggleLang, theme, toggleTheme, t } = useThemeLang();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(email, password);
      toast(lang === 'ar' ? 'أهلاً بك في IMPACT!' : 'Welcome to IMPACT!', 'success');
      navigate('/');
    } catch {
      setError(
        lang === 'ar'
          ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة'
          : 'Invalid email or password'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setBusy(true);
    try {
      const profile = await loginWithGoogle();
      if (profile) {
        toast(lang === 'ar' ? `أهلاً بك يا ${profile.name}!` : `Welcome, ${profile.name}!`, 'success');
        navigate('/');
      }
    } catch (err) {
      if (err?.code === 'FIREBASE_NOT_CONFIGURED') {
        setError(
          lang === 'ar'
            ? 'تسجيل الدخول بجوجل جاهز في الكود — أضف مفاتيح Firebase (VITE_FIREBASE_*) في ملف .env أو Vercel ثم فعّل Google من Firebase Console.'
            : 'Google Sign-In is wired! Add VITE_FIREBASE_* keys in .env or Vercel and enable Google in Firebase Console.'
        );
      } else if (err?.code === 'auth/popup-closed-by-user') {
        // user closed popup
      } else {
        setError(
          lang === 'ar'
            ? `تعذر تسجيل الدخول بجوجل: ${err?.message || 'حاول مرة أخرى'}`
            : `Google sign-in failed: ${err?.message || 'Please try again'}`
        );
      }
    } finally {
      setBusy(false);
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

        {/* Google Sign-In Button */}
        <button
          type="button"
          disabled={busy}
          onClick={handleGoogle}
          className="btn btn-outline btn-lg"
          style={{
            width: '100%',
            background: 'var(--bg-elevated)',
            borderColor: 'var(--border-strong)',
            marginBottom: 14,
            boxShadow: 'var(--shadow-sm)'
          }}
        >
          <GoogleIcon />
          <span>{lang === 'ar' ? 'المتابعة بحساب جوجل' : 'Continue with Google'}</span>
        </button>

        <div className="row" style={{ gap: 10, marginBottom: 14 }}>
          <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
          <span className="text-xs soft">{lang === 'ar' ? 'أو بالإيميل' : 'or with email'}</span>
          <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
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
          {error && (
            <div className="badge badge-danger" style={{ borderRadius: 10, padding: 10, whiteSpace: 'normal', lineHeight: 1.5 }}>
              {error}
            </div>
          )}
          <button type="submit" disabled={busy} className="btn btn-primary btn-lg">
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
