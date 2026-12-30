import React from 'react';
import { Clock, ShieldAlert, LogOut } from 'lucide-react';
import { LOGO_URL, getTeamName } from '../lib/constants';
import { useAuth } from '../context/AuthContext';
import { useThemeLang } from '../context/ThemeLangContext';

export function PendingApproval() {
  const { currentUser, logout } = useAuth();
  const { lang } = useThemeLang();
  const blocked = currentUser?.isBlocked;
  const rejected = currentUser?.status === 'rejected';

  return (
    <div className="auth-screen">
      <div className="auth-card" style={{ textAlign: 'center' }}>
        <img
          src={LOGO_URL}
          alt="IMPACT"
          style={{ width: 92, height: 92, borderRadius: 20, objectFit: 'cover', margin: '0 auto 14px', border: '2px solid var(--brand-cyan)' }}
        />

        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: '50%',
            background: blocked || rejected ? 'var(--danger-bg)' : 'var(--warning-bg)',
            color: blocked || rejected ? 'var(--danger)' : 'var(--warning)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 12px'
          }}
        >
          {blocked || rejected ? <ShieldAlert size={28} /> : <Clock size={28} />}
        </div>

        <h2 style={{ margin: '0 0 8px' }}>
          {blocked
            ? (lang === 'ar' ? 'تم إيقاف الحساب مؤقتاً' : 'Account Blocked')
            : rejected
              ? (lang === 'ar' ? 'تم رفض طلب الانضمام' : 'Join Request Rejected')
              : (lang === 'ar' ? 'طلبك قيد المراجعة' : 'Awaiting Approval')}
        </h2>

        <p className="muted text-sm" style={{ margin: '0 0 16px', lineHeight: 1.8 }}>
          {blocked
            ? (lang === 'ar'
              ? 'تم إيقاف هذا الحساب مؤقتاً من قِبَل إدارة IMPACT. في حال وجود استفسار يمكنك مراجعة مسؤول مجموعتك.'
              : 'This account has been temporarily suspended by IMPACT administration. Please reach out to your group leader.')
            : rejected
              ? (lang === 'ar'
                ? 'نعتذر، لم تتم الموافقة على طلب الانضمام في الوقت الحالي. يمكنك مراجعة قائد مجموعتك لمزيد من التفاصيل.'
                : 'Sorry, your join request was not approved at this time. Please check with your group leader.')
              : (lang === 'ar'
                ? `أهلاً بك يا ${currentUser?.name}! شكراً لانضمامك إلى IMPACT (${getTeamName(currentUser?.team, lang)}). طلبك الآن قيد المراجعة من قِبَل الإدارة، وسيتم تفعيل حسابك ودخولك للتطبيق تلقائياً فور الموافقة عليه بإذن الله.`
                : `Welcome, ${currentUser?.name}! Thank you for joining IMPACT (${getTeamName(currentUser?.team, lang)}). Your request is being reviewed by the admins and you will get access automatically once approved.`)}
        </p>

        {!blocked && !rejected && (
          <div className="badge badge-info" style={{ marginBottom: 18, padding: '10px 14px', whiteSpace: 'normal', lineHeight: 1.6 }}>
            {lang === 'ar'
              ? '✨ يسعدنا انضمامك إلينا — افتح التطبيق لاحقاً أو اعمل تحديث للصفحة بعد القبول.'
              : '✨ We look forward to welcoming you — refresh the page after approval.'}
          </div>
        )}

        <div>
          <button className="btn btn-secondary" onClick={logout}>
            <LogOut size={16} />
            {lang === 'ar' ? 'تسجيل الخروج' : 'Sign Out'}
          </button>
        </div>
      </div>
    </div>
  );
}
