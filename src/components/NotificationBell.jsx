import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Settings2, FlaskConical, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useThemeLang } from '../context/ThemeLangContext';
import { markAllNotifsReadRemote, markNotifReadRemote } from '../lib/firestoreSync';
import { sendQuizReminders } from '../lib/autoReminders';
import { store } from '../lib/store';

const PREF_KEYS = [
  { key: 'occasions', ar: 'تهاني المناسبات والأعياد المسيحية', en: 'Feasts & New Year greetings' },
  { key: 'devotionals', ar: 'التأملات الجديدة', en: 'New devotionals' },
  { key: 'khalwa', ar: 'إشعارات وتذكير الخلوة اليومية', en: 'Khulwa alerts & reminders' },
  { key: 'quiz', ar: 'تذكير سؤال اليوم والمسابقة', en: 'Daily quiz reminders' },
  { key: 'prayers', ar: 'طلبات الصلاة والصلوات', en: 'Prayer wall updates' },
  { key: 'meetings', ar: 'اللقاءات والاعتذارات', en: 'Meetings & excuses' },
  { key: 'community', ar: 'منشورات واستطلاعات المجموعة', en: 'Community posts & polls' },
  { key: 'mentions', ar: 'المنشن @ و @all', en: '@Mentions & @all' },
  { key: 'birthdays', ar: 'أعياد الميلاد والتهاني', en: 'Birthdays & wishes' }
];

export function NotificationBell() {
  const { db, currentUser, perms, publicMembers, toast } = useAuth();
  const { lang } = useThemeLang();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);

  const myNotifs = useMemo(() => {
    if (!currentUser) return [];
    return (db.notifications || [])
      .filter((n) => n.recipientId === currentUser.id)
      .slice(0, 40);
  }, [db.notifications, currentUser]);

  const unreadCount = myNotifs.filter((n) => !n.read).length;

  const markAllRead = () => {
    markAllNotifsReadRemote(myNotifs);
  };

  const openNotif = (n) => {
    markNotifReadRemote(n.id);
    setOpen(false);
    if (n.link) navigate(n.link);
  };

  const togglePref = (key) => {
    store.update((s) => ({
      ...s,
      users: s.users.map((u) => {
        if (u.id !== currentUser.id) return u;
        const nextPrefs = { ...(u.notifPrefs || {}), [key]: !(u.notifPrefs?.[key] ?? true) };
        return { ...u, notifPrefs: nextPrefs };
      })
    }));
  };

  const testWebPush = async () => {
    try {
      const res = await fetch('/api/send-push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: '🧪 اختبار إشعار Push — IMPACT',
          message: 'تم اختبار مسار إشعارات OneSignal بنجاح!',
          url: '/',
          sendToAll: false,
          targetUserIds: [currentUser.id]
        })
      });
      const data = await res.json();
      if (data.ok) {
        toast(lang === 'ar' ? 'تم إرسال إشعار Push تجريبي بنجاح!' : 'Test push sent!', 'success');
      } else {
        toast(
          lang === 'ar'
            ? 'مسار /api/send-push جاهز — أضف مفاتيح OneSignal في Vercel للتفعيل الفعلي.'
            : 'Push endpoint ready — add OneSignal env vars in Vercel.',
          'info'
        );
      }
    } catch {
      store.addNotification({
        recipientId: currentUser.id,
        type: 'info',
        title: '🧪 اختبار إشعار Push (وضع محلي)',
        body: 'الإشعارات الداخلية تعمل بنجاح! أضف مفاتيح OneSignal لتشغيل Push خارج التطبيق.',
        link: '/'
      });
      toast(lang === 'ar' ? 'تم إرسال إشعار اختبار داخلي (الـ Push الخارجي يحتاج OneSignal)' : 'Local test notification delivered!', 'success');
    }
  };

  return (
    <>
      <button
        type="button"
        className="btn btn-secondary btn-icon"
        onClick={() => setOpen(true)}
        aria-label="Notifications"
      >
        <Bell size={18} />
        {unreadCount > 0 && <span className="notif-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>}
      </button>

      {open && (
        <div className="modal-backdrop" onClick={() => { setOpen(false); setShowPrefs(false); }}>
          <div className="modal-panel" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <div className="row-between" style={{ marginBottom: 12 }}>
              <h3 className="card-title">
                <Bell size={18} />
                {lang === 'ar' ? 'الإشعارات' : 'Notifications'}
                {unreadCount > 0 && <span className="badge badge-danger">{unreadCount}</span>}
              </h3>
              <div className="row" style={{ gap: 4 }}>
                <button className="btn btn-ghost btn-sm" onClick={() => setShowPrefs((v) => !v)} title="Preferences">
                  <Settings2 size={16} />
                </button>
                {unreadCount > 0 && (
                  <button className="btn btn-ghost btn-sm" onClick={markAllRead} title="Mark all read">
                    <CheckCheck size={16} />
                  </button>
                )}
                <button className="btn btn-ghost btn-icon" onClick={() => { setOpen(false); setShowPrefs(false); }}>
                  <X size={18} />
                </button>
              </div>
            </div>

            {(perms.isSuperAdmin || perms.isGeneralAdmin) && (
              <div className="stack" style={{ gap: 6, marginBottom: 12 }}>
                <button
                  type="button"
                  onClick={async () => {
                    const activeQuiz = (db.quizzes || []).find((q) => q.active !== false) || (db.quizzes || [])[0];
                    if (!activeQuiz) {
                      toast(lang === 'ar' ? 'لا توجد مسابقة نشطة حالياً' : 'No active quiz', 'info');
                      return;
                    }
                    const count = await sendQuizReminders({ activeQuiz, publicMembers });
                    toast(
                      count > 0
                        ? (lang === 'ar' ? `تم إرسال تذكير المسابقة لـ ${count} عضو! 🧠` : `Sent to ${count} members!`)
                        : (lang === 'ar' ? 'كل الأعضاء حلّوا المسابقة بالفعل 🎉' : 'Everyone answered!'),
                      'success'
                    );
                  }}
                  className="btn btn-secondary btn-sm"
                  style={{ width: '100%' }}
                >
                  🧠 {lang === 'ar' ? 'تذكير كل من لم يحل المسابقة / سؤال اليوم' : 'Remind Pending Quiz Members'}
                </button>
                {perms.isSuperAdmin && (
                  <button
                    type="button"
                    onClick={testWebPush}
                    className="btn btn-outline btn-sm"
                    style={{ width: '100%' }}
                  >
                    <FlaskConical size={15} />
                    {lang === 'ar' ? '🧪 فحص واختبار إشعار Push (سوبر أدمن فقط)' : '🧪 Test Web Push (Super Admin)'}
                  </button>
                )}
              </div>
            )}

            {showPrefs ? (
              <div className="stack" style={{ gap: 8 }}>
                <div className="fw-bold text-sm muted" style={{ marginBottom: 4 }}>
                  {lang === 'ar' ? 'تخصيص الإشعارات' : 'Notification Preferences'}
                </div>
                {PREF_KEYS.map((p) => {
                  const enabled = currentUser?.notifPrefs?.[p.key] ?? true;
                  return (
                    <label
                      key={p.key}
                      className="row-between"
                      style={{ padding: '10px 12px', borderRadius: 12, background: 'var(--bg-subtle)', cursor: 'pointer' }}
                    >
                      <span className="fw-bold text-sm">{lang === 'ar' ? p.ar : p.en}</span>
                      <input type="checkbox" checked={enabled} onChange={() => togglePref(p.key)} />
                    </label>
                  );
                })}
              </div>
            ) : myNotifs.length === 0 ? (
              <div className="empty-state text-sm">
                {lang === 'ar' ? 'لا توجد إشعارات حالياً' : 'No notifications yet'}
              </div>
            ) : (
              <div className="stack" style={{ gap: 8 }}>
                {myNotifs.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => openNotif(n)}
                    style={{
                      width: '100%',
                      textAlign: 'start',
                      padding: '10px 12px',
                      borderRadius: 12,
                      border: n.read ? '1px solid var(--border)' : '1px solid var(--brand-cyan)',
                      background: n.read ? 'var(--bg-elevated)' : 'var(--info-bg)',
                      cursor: 'pointer'
                    }}
                  >
                    <div className="row-between" style={{ marginBottom: 2 }}>
                      <span className="fw-bold text-sm">{n.title}</span>
                      {!n.read && <span className="badge badge-info">{lang === 'ar' ? 'جديد' : 'New'}</span>}
                    </div>
                    <div className="text-sm muted">{n.body}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
