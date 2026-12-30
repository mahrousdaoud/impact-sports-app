import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus, Camera, ArrowRight, Moon, Sun, Globe, LogOut } from 'lucide-react';
import { LOGO_URL, APP_NAME, TEAMS, calculateAge } from '../lib/constants';
import { compressImageSafe } from '../lib/media';
import { useAuth } from '../context/AuthContext';
import { useThemeLang } from '../context/ThemeLangContext';

export function Register({ googleMode = false }) {
  const { register, completeGoogleProfile, currentUser, logout, db, toast } = useAuth();
  const { lang, toggleLang, theme, toggleTheme, t } = useThemeLang();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: googleMode && currentUser ? currentUser.name || '' : '',
    email: googleMode && currentUser ? currentUser.email || '' : '',
    password: '',
    team: googleMode && currentUser ? currentUser.team || 'tota' : 'tota',
    school: db.schools?.[0]?.name || 'مدرسة IMPACT الرئيسية',
    phone: '',
    whatsapp: '',
    sameAsPhone: true,
    dob: '',
    area: '',
    gender: 'male',
    photo: googleMode && currentUser ? currentUser.photo || '' : ''
  });
  const [error, setError] = useState('');
  const [compressing, setCompressing] = useState(false);
  const [busy, setBusy] = useState(false);

  const age = calculateAge(form.dob);

  const handlePhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCompressing(true);
    try {
      const compressed = await compressImageSafe(file, { maxWidth: 640, maxHeight: 640, quality: 0.72 });
      setForm((p) => ({ ...p, photo: compressed }));
      toast(lang === 'ar' ? 'تم ضغط الصورة بنجاح وآمنة للآيفون!' : 'Photo compressed safely!', 'success');
    } catch {
      toast(lang === 'ar' ? 'تعذر معالجة الصورة، جرّب صورة أخرى' : 'Could not process image', 'error');
    } finally {
      setCompressing(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim() || !form.phone.trim() || !form.dob || !form.area.trim()) {
      setError(lang === 'ar' ? 'يرجى استكمال كل البيانات المطلوبة' : 'Please fill all required fields');
      return;
    }
    setBusy(true);
    try {
      if (googleMode) {
        await completeGoogleProfile(form);
      } else {
        await register(form);
      }
      toast(
        lang === 'ar'
          ? 'تم إرسال طلب الانضمام! بانتظار موافقة الإدارة'
          : 'Join request sent! Pending admin approval',
        'success'
      );
      navigate('/');
    } catch (err) {
      if (err?.message === 'EMAIL_EXISTS' || err?.code === 'auth/email-already-in-use') {
        setError(lang === 'ar' ? 'هذا البريد مسجّل بالفعل' : 'Email already registered');
      } else {
        setError(lang === 'ar' ? `حدث خطأ أثناء التسجيل: ${err?.message || ''}` : 'Registration error');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-screen">
      <div className="auth-card auth-card-wide">
        <div className="row-between" style={{ marginBottom: 14 }}>
          <div className="row" style={{ gap: 10 }}>
            <img src={LOGO_URL} alt={APP_NAME} style={{ width: 46, height: 46, borderRadius: 12, objectFit: 'cover', border: '2px solid var(--brand-cyan)' }} />
            <div>
              <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 900 }}>
                {googleMode
                  ? (lang === 'ar' ? 'استكمال بيانات حساب جوجل — IMPACT' : 'Complete Google Profile — IMPACT')
                  : (lang === 'ar' ? 'استمارة الانضمام — IMPACT' : 'Join Request — IMPACT')}
              </h2>
              <span className="text-xs soft">
                {lang === 'ar' ? 'اختر مجموعتك وأكمل بياناتك ليراجعها الأدمن' : 'Choose your group and complete your profile'}
              </span>
            </div>
          </div>
          <div className="row" style={{ gap: 6 }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={toggleLang}>
              <Globe size={14} /> {t('langSwitch')}
            </button>
            <button type="button" className="btn btn-secondary btn-icon" onClick={toggleTheme}>
              {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="stack">
          <div className="field">
            <label>{lang === 'ar' ? 'اختر المجموعة *' : 'Choose Group *'}</label>
            <div className="grid grid-3" style={{ gap: 10 }}>
              {TEAMS.map((tm) => {
                const selected = form.team === tm.id;
                return (
                  <button
                    key={tm.id}
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, team: tm.id }))}
                    className="btn"
                    style={{
                      padding: '14px 10px',
                      flexDirection: 'column',
                      background: selected ? tm.bg : 'var(--bg-subtle)',
                      borderColor: selected ? tm.color : 'var(--border-strong)',
                      borderWidth: 2,
                      color: 'var(--text)'
                    }}
                  >
                    <span style={{ fontSize: '1.4rem' }}>{tm.emoji}</span>
                    <span className="fw-bold">{lang === 'ar' ? tm.nameAr : tm.nameEn}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-2">
            <div className="field">
              <label>{lang === 'ar' ? 'الاسم الكامل *' : 'Full Name *'}</label>
              <input className="input" required value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder={lang === 'ar' ? 'مثال: أحمد سامي' : 'Full name'} />
            </div>
            <div className="field">
              <label>{lang === 'ar' ? 'البريد الإلكتروني *' : 'Email *'}</label>
              <input type="email" className="input" required disabled={googleMode} value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} placeholder="you@example.com" />
            </div>
            {!googleMode && (
              <div className="field">
                <label>{lang === 'ar' ? 'كلمة المرور *' : 'Password *'}</label>
                <input type="password" className="input" minLength={6} required value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} placeholder="6+ chars" />
              </div>
            )}
            <div className="field">
              <label>{lang === 'ar' ? 'المدرسة / الفرع' : 'School / Branch'}</label>
              <select className="select" value={form.school} onChange={(e) => setForm((p) => ({ ...p, school: e.target.value }))}>
                {(db.schools || []).length > 0 ? (
                  (db.schools || []).map((s) => (
                    <option key={s.id} value={s.name}>{s.name}</option>
                  ))
                ) : (
                  <option value="مدرسة IMPACT الرئيسية">مدرسة IMPACT الرئيسية</option>
                )}
              </select>
            </div>
            <div className="field">
              <label>{lang === 'ar' ? 'رقم التليفون *' : 'Phone Number *'}</label>
              <input type="tel" className="input" required value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value, whatsapp: p.sameAsPhone ? e.target.value : p.whatsapp }))} placeholder="010xxxxxxxx" />
            </div>
            <div className="field">
              <div className="row-between">
                <label>{lang === 'ar' ? 'رقم الواتساب' : 'WhatsApp'}</label>
                <label className="row text-xs" style={{ gap: 5, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={form.sameAsPhone}
                    onChange={(e) => setForm((p) => ({ ...p, sameAsPhone: e.target.checked, whatsapp: e.target.checked ? p.phone : p.whatsapp }))}
                  />
                  {lang === 'ar' ? 'نفس الرقم' : 'Same number'}
                </label>
              </div>
              <input
                type="tel"
                className="input"
                disabled={form.sameAsPhone}
                value={form.sameAsPhone ? form.phone : form.whatsapp}
                onChange={(e) => setForm((p) => ({ ...p, whatsapp: e.target.value }))}
                placeholder="010xxxxxxxx"
              />
            </div>
            <div className="field">
              <label>{lang === 'ar' ? 'تاريخ الميلاد *' : 'Date of Birth *'}</label>
              <div className="row" style={{ flexWrap: 'nowrap' }}>
                <input type="date" className="input" required value={form.dob} onChange={(e) => setForm((p) => ({ ...p, dob: e.target.value }))} />
                {age !== '' && (
                  <span className="badge badge-info" style={{ padding: '8px 12px' }}>
                    {age} {lang === 'ar' ? 'سنة' : 'yrs'}
                  </span>
                )}
              </div>
            </div>
            <div className="field">
              <label>{lang === 'ar' ? 'المنطقة / الحي *' : 'Area *'}</label>
              <input className="input" required value={form.area} onChange={(e) => setForm((p) => ({ ...p, area: e.target.value }))} placeholder={lang === 'ar' ? 'مثال: مصر الجديدة' : 'Cairo area'} />
            </div>
            <div className="field">
              <label>{lang === 'ar' ? 'النوع *' : 'Gender *'}</label>
              <select className="select" value={form.gender} onChange={(e) => setForm((p) => ({ ...p, gender: e.target.value }))}>
                <option value="male">{lang === 'ar' ? 'ذكر' : 'Male'}</option>
                <option value="female">{lang === 'ar' ? 'أنثى' : 'Female'}</option>
              </select>
            </div>
            <div className="field">
              <label>{lang === 'ar' ? 'الصورة الشخصية (تُضغط تلقائياً للآيفون)' : 'Profile Photo (auto-compressed)'}</label>
              <label className="btn btn-secondary" style={{ cursor: 'pointer' }}>
                <Camera size={16} />
                {compressing
                  ? (lang === 'ar' ? 'جارٍ الضغط...' : 'Compressing...')
                  : form.photo
                    ? (lang === 'ar' ? 'تم اختيار الصورة ✓' : 'Photo Ready ✓')
                    : (lang === 'ar' ? 'رفع صورة' : 'Upload Photo')}
                <input type="file" accept="image/*" hidden onChange={handlePhoto} />
              </label>
            </div>
          </div>

          {error && <div className="badge badge-danger" style={{ borderRadius: 10, padding: 10 }}>{error}</div>}

          <button type="submit" className="btn btn-primary btn-lg" disabled={compressing || busy}>
            <UserPlus size={18} />
            {googleMode
              ? (lang === 'ar' ? 'حفظ البيانات وإرسال طلب الانضمام' : 'Save & Submit Request')
              : (lang === 'ar' ? 'إرسال طلب الانضمام' : 'Submit Join Request')}
          </button>

          {googleMode ? (
            <button type="button" className="btn btn-ghost" style={{ alignSelf: 'center' }} onClick={logout}>
              <LogOut size={15} />
              {lang === 'ar' ? 'تسجيل الخروج' : 'Sign Out'}
            </button>
          ) : (
            <Link to="/login" className="btn btn-ghost" style={{ alignSelf: 'center' }}>
              <ArrowRight size={15} />
              {lang === 'ar' ? 'لديك حساب بالفعل؟ تسجيل الدخول' : 'Already have an account? Sign In'}
            </Link>
          )}
        </form>
      </div>
    </div>
  );
}
