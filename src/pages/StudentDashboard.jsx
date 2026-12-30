import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, CalendarCheck, CheckCircle2, XCircle, Cake, Send,
  UserCog, Camera, Copy, FileWarning, Sparkles, Lock, X, Crown, UserCheck, MessageCircle
} from 'lucide-react';
import { DailyVerseCard } from '../components/DailyVerseCard';
import { OccasionBanner } from '../components/OccasionBanner';
import { QrCodeBox } from '../components/QrCodeBox';
import { CertificateModal } from '../components/CertificateModal';
import { Avatar } from '../components/Avatar';
import { useAuth } from '../context/AuthContext';
import { useThemeLang } from '../context/ThemeLangContext';
import { store } from '../lib/store';
import { buildWhatsAppUrl, updateUserAndSync } from '../lib/firestoreUsers';
import { sendNotificationsRemote } from '../lib/firestoreSync';
import {
  ATTENDANCE_POINTS, getDynamicYears, MONTHS_AR, MONTHS_EN,
  TEAMS, getTeamById, getTeamName, LOGO_URL, calculateAge
} from '../lib/constants';
import { compressImageSafe, copyTextSafe } from '../lib/media';

export function StudentDashboard() {
  const { db, currentUser, perms, publicBirthdays, publicMembers, toast } = useAuth();
  const { lang } = useThemeLang();
  const navigate = useNavigate();
  const currentYear = String(new Date().getFullYear());
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState('all');
  const [showCert, setShowCert] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [wishTarget, setWishTarget] = useState(null);
  const [wishText, setWishText] = useState('');

  const [profileForm, setProfileForm] = useState({
    name: currentUser?.name || '',
    team: currentUser?.team || 'tota',
    phone: currentUser?.phone || '',
    whatsapp: currentUser?.whatsapp || '',
    sameAsPhone: currentUser?.sameAsPhone ?? true,
    area: currentUser?.area || '',
    dob: currentUser?.dob || '',
    gender: currentUser?.gender || 'male',
    photo: currentUser?.photo || ''
  });

  const memberMap = useMemo(
    () => Object.fromEntries(publicMembers.map((m) => [m.id, m])),
    [publicMembers]
  );

  const myAttendance = useMemo(() => {
    const recs = (db.attendance || []).filter((a) => a.userId === currentUser.id);
    const meetingMap = Object.fromEntries((db.meetings || []).map((m) => [m.id, m]));
    return recs
      .map((r) => ({ ...r, meeting: meetingMap[r.meetingId] }))
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [db.attendance, db.meetings, currentUser.id]);

  const years = useMemo(
    () => getDynamicYears(myAttendance.map((a) => (a.date || '').slice(0, 4))),
    [myAttendance]
  );

  const filteredAttendance = useMemo(() => {
    return myAttendance.filter((a) => {
      const y = (a.date || '').slice(0, 4);
      const m = String(Number((a.date || '').slice(5, 7)));
      if (selectedYear !== 'all' && y !== String(selectedYear)) return false;
      if (selectedMonth !== 'all' && m !== String(selectedMonth)) return false;
      return true;
    });
  }, [myAttendance, selectedYear, selectedMonth]);

  const totalPoints = useMemo(() => store.getMemberPoints(currentUser.id), [db.attendance, currentUser.id]);
  const filteredPoints = filteredAttendance
    .filter((a) => a.status === 'present')
    .reduce((sum, a) => sum + (Number(a.points) || ATTENDANCE_POINTS), 0);
  const presentCount = filteredAttendance.filter((a) => a.status === 'present').length;
  const absentCount = filteredAttendance.filter((a) => a.status === 'absent').length;

  const myExcuses = useMemo(
    () => (db.excuses || []).filter((e) => e.userId === currentUser.id),
    [db.excuses, currentUser.id]
  );

  // Birthdays today & this month (from safe publicBirthdays projection!)
  const now = new Date();
  const todayMonth = now.getMonth() + 1;
  const todayDay = now.getDate();
  const todayBirthdays = publicBirthdays.filter((b) => b.month === todayMonth && b.day === todayDay);
  const monthBirthdays = publicBirthdays
    .filter((b) => b.month === todayMonth && b.day !== todayDay)
    .sort((a, b) => a.day - b.day);
  const isMyBirthdayToday = todayBirthdays.some((b) => b.id === currentUser.id);

  // Private birthday wishes (strictly recipient & sender only!)
  const myPrivateWishes = useMemo(
    () => (db.birthdayWishes || []).filter((w) => w.toUserId === currentUser.id || w.fromUserId === currentUser.id),
    [db.birthdayWishes, currentUser.id]
  );

  const teamMeta = getTeamById(currentUser.team);

  const copyCode = async () => {
    const ok = await copyTextSafe(currentUser.shortCode || '');
    toast(ok ? (lang === 'ar' ? 'تم نسخ الكود القصير!' : 'Short code copied!') : currentUser.shortCode, 'success');
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      await updateUserAndSync(currentUser, {
        name: profileForm.name.trim(),
        team: profileForm.team,
        phone: profileForm.phone.trim(),
        whatsapp: profileForm.sameAsPhone ? profileForm.phone.trim() : profileForm.whatsapp.trim(),
        sameAsPhone: profileForm.sameAsPhone,
        area: profileForm.area.trim(),
        dob: profileForm.dob,
        gender: profileForm.gender,
        photo: profileForm.photo
      });
      toast(lang === 'ar' ? 'تم تحديث بياناتك ومجموعتك وحفظها في Firebase ✓' : 'Profile updated!', 'success');
      setShowEditProfile(false);
    } catch (err) {
      toast(lang === 'ar' ? `تعذر حفظ التعديلات: ${err?.message || ''}` : 'Save failed', 'error');
    }
  };

  const handleProfilePhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageSafe(file, { maxWidth: 640, maxHeight: 640, quality: 0.72 });
      setProfileForm((p) => ({ ...p, photo: compressed }));
    } catch {
      toast(lang === 'ar' ? 'تعذر ضغط الصورة' : 'Image error', 'error');
    }
  };

  const getBirthdayPhone = (memberId) => {
    const u = (db.users || []).find((x) => x.id === memberId);
    return u?.whatsapp || u?.phone || '';
  };

  const openBirthdayWhatsApp = (member, message) => {
    const phone = getBirthdayPhone(member.id);
    const text =
      (message || '').trim() ||
      `كل سنة وإنت طيب يا ${member.name}! 🎂🎉 عائلة IMPACT بتتمنالك سنة مليانة فرح ونجاح وبركة ❤️`;
    const url = buildWhatsAppUrl({ phone, text });
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const sendBirthdayWish = (e, alsoOpenWhatsApp = false) => {
    if (e) e.preventDefault();
    if (!wishTarget || !wishText.trim()) return;
    const message = wishText.trim();
    const target = wishTarget;

    store.update((s) => ({
      ...s,
      birthdayWishes: [
        {
          id: store.uid('bw'),
          toUserId: target.id,
          fromUserId: currentUser.id,
          message,
          createdAt: new Date().toISOString()
        },
        ...(s.birthdayWishes || [])
      ]
    }));

    sendNotificationsRemote([target.id], {
      type: 'birthday',
      title: '🎂 تهنئة عيد ميلاد خاصة!',
      body: `${currentUser.name} أرسل لك تهنئة: "${message.slice(0, 80)}"`,
      link: '/?section=birthdays'
    });

    if (alsoOpenWhatsApp) {
      openBirthdayWhatsApp(target, message);
    }

    setWishText('');
    setWishTarget(null);
    toast(
      alsoOpenWhatsApp
        ? (lang === 'ar' ? 'تم حفظ التهنئة وفتح واتساب لإرسالها فوراً 🎉' : 'Saved & opened WhatsApp!')
        : (lang === 'ar' ? 'تم إرسال التهنئة الخاصة بنجاح 🎉' : 'Private wish sent!'),
      'success'
    );
  };

  return (
    <div className="stack">
      <OccasionBanner />
      <DailyVerseCard />

      {perms.isSuperAdmin && (
        <div
          className="card"
          style={{
            background: 'linear-gradient(135deg, rgba(249,115,22,0.14), rgba(91,33,182,0.12))',
            border: '1.5px solid var(--brand-orange)'
          }}
        >
          <div className="row-between" style={{ gap: 12 }}>
            <div>
              <div className="fw-bold row" style={{ gap: 6 }}>
                <Crown size={19} color="var(--brand-orange)" />
                {lang === 'ar' ? 'تحكم السوبر أدمن السريع' : 'Super Admin Quick Control'}
              </div>
              <div className="text-xs muted">
                {lang === 'ar'
                  ? 'عيّن أدمن عام أو أدمن لكل مجموعة (توتا / مشمش / الرجاله) أو اقبل الأعضاء الجدد'
                  : 'Assign general/group admins or approve new members'}
              </div>
            </div>
            <div className="row" style={{ gap: 8 }}>
              <button
                type="button"
                className="btn btn-orange btn-sm"
                onClick={() => navigate('/admin?tab=roles')}
              >
                <Crown size={15} />
                {lang === 'ar' ? 'الأدمنز والصلاحيات' : 'Admins & Roles'}
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => navigate('/admin?tab=access')}
              >
                <UserCheck size={15} />
                {lang === 'ar' ? 'بوابة الدخول' : 'Join Requests'}
              </button>
            </div>
          </div>
        </div>
      )}

      {isMyBirthdayToday && (
        <div className="card" style={{ background: 'linear-gradient(135deg,#F97316,#EC4899)', color: '#fff', border: 'none' }}>
          <div className="row" style={{ gap: 12 }}>
            <Cake size={34} />
            <div>
              <h3 style={{ margin: 0, fontWeight: 900 }}>
                {lang === 'ar' ? `🎉 كل سنة وإنت طيب يا ${currentUser.name}!` : `🎉 Happy Birthday, ${currentUser.name}!`}
              </h3>
              <p style={{ margin: 0, opacity: 0.95, fontSize: '0.9rem' }}>
                {lang === 'ar'
                  ? 'عائلة IMPACT بتتمنالك سنة مليانة فرح ونجاح وبركة!'
                  : 'Your IMPACT family wishes you a blessed and joyful year!'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Top row: Digital QR Card + Quick Stats */}
      <div className="grid grid-2">
        {/* Digital Membership Card */}
        <div
          className="card"
          style={{
            background: 'linear-gradient(135deg, #2E1065 0%, #4C1D95 60%, #0369A1 100%)',
            color: '#fff',
            border: 'none',
            position: 'relative',
            overflow: 'hidden'
          }}
        >
          <div className="row-between" style={{ alignItems: 'flex-start', gap: 14 }}>
            <div style={{ flex: 1, minWidth: 160 }}>
              <div className="row" style={{ gap: 8, marginBottom: 10 }}>
                <img src={LOGO_URL} alt="IMPACT" style={{ width: 34, height: 34, borderRadius: 9, objectFit: 'cover', border: '1.5px solid #00D4FF' }} />
                <div>
                  <div style={{ fontSize: '0.7rem', letterSpacing: '0.08em', opacity: 0.85, fontWeight: 800 }}>IMPACT MEMBERSHIP CARD</div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700 }}>{teamMeta.emoji} {getTeamName(currentUser.team, lang)}</div>
                </div>
              </div>

              <div className="row" style={{ gap: 10, marginBottom: 12 }}>
                <Avatar name={currentUser.name} src={currentUser.photo} size={50} />
                <div>
                  <div style={{ fontSize: '1.15rem', fontWeight: 900 }}>{currentUser.name}</div>
                  <div style={{ fontSize: '0.8rem', opacity: 0.88 }}>{currentUser.school || 'IMPACT'}</div>
                </div>
              </div>

              <button
                type="button"
                onClick={copyCode}
                className="btn btn-sm"
                style={{ background: 'rgba(255,255,255,0.18)', color: '#fff', border: '1px solid rgba(255,255,255,0.3)' }}
              >
                <Copy size={13} />
                <span style={{ letterSpacing: '0.08em' }}>{currentUser.shortCode}</span>
              </button>
            </div>

            <div style={{ textAlign: 'center' }}>
              <QrCodeBox value={currentUser.shortCode || currentUser.id} size={118} />
              <div style={{ fontSize: '0.68rem', opacity: 0.85, marginTop: 4 }}>
                {lang === 'ar' ? 'للتحضير السريع' : 'Fast Check-in'}
              </div>
            </div>
          </div>

          <div className="row" style={{ marginTop: 14, gap: 8 }}>
            <button type="button" className="btn btn-orange btn-sm" onClick={() => setShowCert(true)}>
              <Award size={15} />
              {lang === 'ar' ? 'شهادة تقدير PNG' : 'Certificate PNG'}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              style={{ background: 'rgba(255,255,255,0.16)', color: '#fff' }}
              onClick={() => {
                setProfileForm({
                  name: currentUser.name,
                  team: currentUser.team || 'tota',
                  phone: currentUser.phone,
                  whatsapp: currentUser.whatsapp,
                  sameAsPhone: currentUser.sameAsPhone ?? true,
                  area: currentUser.area,
                  dob: currentUser.dob,
                  gender: currentUser.gender || 'male',
                  photo: currentUser.photo || ''
                });
                setShowEditProfile(true);
              }}
            >
              <UserCog size={15} />
              {lang === 'ar' ? 'تعديل بياناتي' : 'Edit Profile'}
            </button>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-2" style={{ gap: 12 }}>
          <div className="card stat-card">
            <div className="stat-icon" style={{ background: 'rgba(249,115,22,0.15)', color: 'var(--brand-orange)' }}>
              <Sparkles size={22} />
            </div>
            <div>
              <div className="stat-value">{totalPoints}</div>
              <div className="stat-label">{lang === 'ar' ? 'إجمالي النقاط' : 'Total Points'}</div>
            </div>
          </div>
          <div className="card stat-card">
            <div className="stat-icon" style={{ background: 'var(--success-bg)', color: 'var(--success)' }}>
              <CheckCircle2 size={22} />
            </div>
            <div>
              <div className="stat-value">{presentCount}</div>
              <div className="stat-label">{lang === 'ar' ? 'حضور (الفترة)' : 'Present'}</div>
            </div>
          </div>
          <div className="card stat-card">
            <div className="stat-icon" style={{ background: 'var(--danger-bg)', color: 'var(--danger)' }}>
              <XCircle size={22} />
            </div>
            <div>
              <div className="stat-value">{absentCount}</div>
              <div className="stat-label">{lang === 'ar' ? 'غياب (الفترة)' : 'Absent'}</div>
            </div>
          </div>
          <div className="card stat-card">
            <div className="stat-icon" style={{ background: 'var(--info-bg)', color: 'var(--info)' }}>
              <FileWarning size={22} />
            </div>
            <div>
              <div className="stat-value">{myExcuses.length}</div>
              <div className="stat-label">{lang === 'ar' ? 'اعتذاراتي' : 'My Excuses'}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Attendance & Points Harvest */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">
            <CalendarCheck size={19} color="var(--brand-primary-soft)" />
            {lang === 'ar' ? 'حصاد الحضور والغياب والنقاط' : 'Attendance & Points Harvest'}
            <span className="badge badge-primary">+{filteredPoints} {lang === 'ar' ? 'نقطة' : 'pts'}</span>
          </h3>
          <div className="row" style={{ gap: 8 }}>
            <select className="select" style={{ width: 'auto' }} value={selectedYear} onChange={(e) => setSelectedYear(e.target.value)}>
              <option value="all">{lang === 'ar' ? 'كل السنوات' : 'All Years'}</option>
              {years.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
            <select className="select" style={{ width: 'auto' }} value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)}>
              <option value="all">{lang === 'ar' ? 'كل الشهور' : 'All Months'}</option>
              {(lang === 'ar' ? MONTHS_AR : MONTHS_EN).map((m, idx) => (
                <option key={m} value={idx + 1}>{m}</option>
              ))}
            </select>
          </div>
        </div>

        <p className="text-xs soft" style={{ marginTop: -8 }}>
          {lang === 'ar'
            ? `كل حضور = +${ATTENDANCE_POINTS} نقاط • الغياب = 0 نقاط`
            : `Present = +${ATTENDANCE_POINTS} pts • Absent = 0 pts`}
        </p>

        {filteredAttendance.length === 0 ? (
          <div className="empty-state text-sm">
            {lang === 'ar' ? 'لا توجد سجلات حضور في هذه الفترة' : 'No attendance records in this period'}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{lang === 'ar' ? 'اللقاء' : 'Meeting'}</th>
                  <th>{lang === 'ar' ? 'التاريخ' : 'Date'}</th>
                  <th>{lang === 'ar' ? 'الحالة' : 'Status'}</th>
                  <th>{lang === 'ar' ? 'النقاط' : 'Points'}</th>
                </tr>
              </thead>
              <tbody>
                {filteredAttendance.map((a) => (
                  <tr key={a.id}>
                    <td className="fw-bold">{a.meeting?.title || (lang === 'ar' ? 'لقاء IMPACT' : 'IMPACT Meeting')}</td>
                    <td>{a.date}</td>
                    <td>
                      {a.status === 'present' ? (
                        <span className="badge badge-success">✓ {lang === 'ar' ? 'حاضر' : 'Present'}</span>
                      ) : (
                        <span className="badge badge-danger">✕ {lang === 'ar' ? 'غائب' : 'Absent'}</span>
                      )}
                    </td>
                    <td className="fw-bold">
                      {a.status === 'present' ? `+${a.points ?? ATTENDANCE_POINTS}` : '0'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Birthdays + Private Wishes Box */}
      <div className="grid grid-2" id="birthdays">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <Cake size={19} color="#EC4899" />
              {lang === 'ar' ? 'أعياد الميلاد' : 'Birthdays'}
            </h3>
          </div>
          {todayBirthdays.length === 0 && monthBirthdays.length === 0 ? (
            <div className="empty-state text-sm">
              {lang === 'ar' ? 'لا توجد أعياد ميلاد هذا الشهر' : 'No birthdays this month'}
            </div>
          ) : (
            <div className="stack" style={{ gap: 10 }}>
              {[...todayBirthdays.map((b) => ({ ...b, isToday: true })), ...monthBirthdays].map((b) => (
                <div
                  key={b.id}
                  className="row-between"
                  style={{
                    padding: '10px 12px',
                    borderRadius: 12,
                    background: b.isToday ? 'rgba(236,72,153,0.12)' : 'var(--bg-subtle)',
                    border: b.isToday ? '1px solid rgba(236,72,153,0.4)' : '1px solid var(--border)'
                  }}
                >
                  <div className="row" style={{ gap: 10 }}>
                    <Avatar name={b.name} src={b.photo} size={38} />
                    <div>
                      <div className="fw-bold text-sm">{b.name} {b.isToday ? '🎉' : ''}</div>
                      <div className="text-xs soft">
                        {getTeamName(b.team, lang)} • {b.day}/{b.month}
                      </div>
                    </div>
                  </div>
                  {b.id !== currentUser.id && (
                    <div className="row" style={{ gap: 6 }}>
                      <button
                        type="button"
                        className="btn btn-success btn-sm"
                        title={lang === 'ar' ? 'تهنئة فورية على واتساب' : 'Send on WhatsApp'}
                        onClick={() => openBirthdayWhatsApp(b, '')}
                      >
                        <MessageCircle size={13} />
                        {lang === 'ar' ? 'واتساب' : 'WA'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => {
                          setWishText(`كل سنة وإنت طيب يا ${b.name}! 🎂🎉 عقبال سنين كتير مليانة فرح ونجاح وبركة ❤️`);
                          setWishTarget(b);
                        }}
                      >
                        <Send size={13} />
                        {lang === 'ar' ? 'تهنئة' : 'Wish'}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <Lock size={17} color="var(--brand-primary-soft)" />
              {lang === 'ar' ? 'صندوق التهاني الخاصة' : 'Private Birthday Wishes'}
            </h3>
          </div>
          {myPrivateWishes.length === 0 ? (
            <div className="empty-state text-sm">
              {lang === 'ar'
                ? 'التهاني الخاصة تظهر فقط لصاحب عيد الميلاد واللي بعتها'
                : 'Private wishes are visible only to sender & recipient'}
            </div>
          ) : (
            <div className="stack" style={{ gap: 10 }}>
              {myPrivateWishes.map((w) => {
                const isIncoming = w.toUserId === currentUser.id;
                const other = memberMap[isIncoming ? w.fromUserId : w.toUserId];
                return (
                  <div key={w.id} style={{ padding: 12, borderRadius: 12, background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}>
                    <div className="row-between" style={{ marginBottom: 4 }}>
                      <span className="fw-bold text-xs">
                        {isIncoming
                          ? `${lang === 'ar' ? 'من:' : 'From:'} ${other?.name || 'عضو'}`
                          : `${lang === 'ar' ? 'إلى:' : 'To:'} ${other?.name || 'عضو'}`}
                      </span>
                      <span className="badge badge-primary">
                        {isIncoming ? (lang === 'ar' ? 'واردة' : 'Received') : (lang === 'ar' ? 'مرسلة' : 'Sent')}
                      </span>
                    </div>
                    <div className="text-sm">{w.message}</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* My Excuses */}
      {myExcuses.length > 0 && (
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: 12 }}>
            <FileWarning size={18} />
            {lang === 'ar' ? 'حالة اعتذاراتي' : 'My Excuses'}
          </h3>
          <div className="stack" style={{ gap: 8 }}>
            {myExcuses.map((ex) => {
              const meeting = (db.meetings || []).find((m) => m.id === ex.meetingId);
              return (
                <div key={ex.id} className="row-between" style={{ padding: 12, borderRadius: 12, background: 'var(--bg-subtle)' }}>
                  <div>
                    <div className="fw-bold text-sm">{meeting?.title || 'لقاء'}</div>
                    <div className="text-xs muted">{ex.reason}</div>
                    {ex.status === 'rejected' && ex.reviewerPhone && (
                      <div className="text-xs" style={{ color: 'var(--danger)', marginTop: 4 }}>
                        {lang === 'ar'
                          ? `للاستفسار تواصل مع ${ex.reviewedBy || 'أدمن الاعتذارات'}: ${ex.reviewerPhone}`
                          : `Contact ${ex.reviewedBy || 'Admin'}: ${ex.reviewerPhone}`}
                      </div>
                    )}
                  </div>
                  <span className={`badge ${ex.status === 'approved' ? 'badge-success' : ex.status === 'rejected' ? 'badge-danger' : 'badge-warning'}`}>
                    {ex.status === 'approved'
                      ? (lang === 'ar' ? 'مقبول' : 'Approved')
                      : ex.status === 'rejected'
                        ? (lang === 'ar' ? 'مرفوض' : 'Rejected')
                        : (lang === 'ar' ? 'قيد المراجعة' : 'Pending')}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {showCert && (
        <CertificateModal member={currentUser} points={totalPoints} onClose={() => setShowCert(false)} />
      )}

      {wishTarget && (
        <div className="modal-backdrop" onClick={() => setWishTarget(null)}>
          <div className="modal-panel" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <div className="row-between" style={{ marginBottom: 12 }}>
              <h3 className="card-title">
                🎂 {lang === 'ar' ? `تهنئة خاصة لـ ${wishTarget.name}` : `Private wish for ${wishTarget.name}`}
              </h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setWishTarget(null)}><X size={18} /></button>
            </div>
            <form onSubmit={(e) => sendBirthdayWish(e, true)} className="stack">
              <textarea
                className="textarea"
                required
                value={wishText}
                onChange={(e) => setWishText(e.target.value)}
                placeholder={lang === 'ar' ? 'اكتب تهنئتك...' : 'Write your birthday wish...'}
              />
              {getBirthdayPhone(wishTarget.id) ? (
                <div className="text-xs soft">
                  📱 {lang === 'ar' ? 'هيفتحلك شات واتساب العضو مباشرة برقم:' : 'Opens WhatsApp directly:'} {getBirthdayPhone(wishTarget.id)}
                </div>
              ) : (
                <div className="text-xs soft">
                  {lang === 'ar' ? 'سيتم فتح واتساب مع الرسالة جاهزة لاختيار جهة الاتصال (حفاظاً على خصوصية الأرقام).' : 'Opens WhatsApp with your message ready.'}
                </div>
              )}
              <div className="grid grid-2" style={{ gap: 8 }}>
                <button type="submit" className="btn btn-success">
                  <MessageCircle size={15} />
                  {lang === 'ar' ? 'إرسال على واتساب فوراً' : 'Send via WhatsApp'}
                </button>
                <button type="button" className="btn btn-primary" onClick={() => sendBirthdayWish(null, false)}>
                  <Send size={15} />
                  {lang === 'ar' ? 'تهنئة خاصة بالتطبيق' : 'In-App Only'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditProfile && (
        <div className="modal-backdrop" onClick={() => setShowEditProfile(false)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="row-between" style={{ marginBottom: 12 }}>
              <h3 className="card-title">
                <UserCog size={18} />
                {lang === 'ar' ? 'تعديل البيانات الشخصية' : 'Edit Profile'}
              </h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowEditProfile(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleSaveProfile} className="stack">
              <div className="row" style={{ gap: 12 }}>
                <Avatar name={profileForm.name} src={profileForm.photo} size={62} />
                <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                  <Camera size={15} />
                  {lang === 'ar' ? 'تغيير الصورة' : 'Change Photo'}
                  <input type="file" accept="image/*" hidden onChange={handleProfilePhoto} />
                </label>
              </div>
              <div className="grid grid-2">
                <div className="field">
                  <label>{lang === 'ar' ? 'الاسم' : 'Name'}</label>
                  <input className="input" required value={profileForm.name} onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))} />
                </div>
                <div className="field">
                  <label>{lang === 'ar' ? 'المجموعة' : 'Group'}</label>
                  <select className="select" value={profileForm.team} onChange={(e) => setProfileForm((p) => ({ ...p, team: e.target.value }))}>
                    {TEAMS.map((t) => (
                      <option key={t.id} value={t.id}>{t.emoji} {lang === 'ar' ? t.nameAr : t.nameEn}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>{lang === 'ar' ? 'المنطقة' : 'Area'}</label>
                  <input className="input" value={profileForm.area} onChange={(e) => setProfileForm((p) => ({ ...p, area: e.target.value }))} />
                </div>
                <div className="field">
                  <label>{lang === 'ar' ? 'رقم التليفون' : 'Phone'}</label>
                  <input className="input" value={profileForm.phone} onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))} />
                </div>
                <div className="field">
                  <label>{lang === 'ar' ? 'رقم الواتساب' : 'WhatsApp'}</label>
                  <input className="input" value={profileForm.sameAsPhone ? profileForm.phone : profileForm.whatsapp} disabled={profileForm.sameAsPhone} onChange={(e) => setProfileForm((p) => ({ ...p, whatsapp: e.target.value }))} />
                </div>
                <div className="field">
                  <label>{lang === 'ar' ? 'تاريخ الميلاد' : 'DOB'} {profileForm.dob ? `(${calculateAge(profileForm.dob)})` : ''}</label>
                  <input type="date" className="input" value={profileForm.dob} onChange={(e) => setProfileForm((p) => ({ ...p, dob: e.target.value }))} />
                </div>
              </div>
              <label className="row text-xs" style={{ gap: 6, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={profileForm.sameAsPhone}
                  onChange={(e) => setProfileForm((p) => ({ ...p, sameAsPhone: e.target.checked, whatsapp: e.target.checked ? p.phone : p.whatsapp }))}
                />
                {lang === 'ar' ? 'رقم الواتساب نفس رقم التليفون' : 'WhatsApp same as phone'}
              </label>
              <button type="submit" className="btn btn-primary">
                {lang === 'ar' ? 'حفظ التعديلات' : 'Save Changes'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
