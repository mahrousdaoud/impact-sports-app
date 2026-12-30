import React from 'react';
import { Clock, ShieldAlert, LogOut } from 'lucide-react';
import { LOGO_URL, APP_PHONE, getTeamName } from '../lib/constants';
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

        <p className="muted text-sm" style={{ margin: '0 0 16px' }}>
          {blocked
            ? (lang === 'ar' ? 'يرجى التواصل مع إدارة IMPACT لمعرفة السبب.' : 'Please contact IMPACT administration.')
            : rejected
              ? (lang === 'ar' ? 'للاستفسار يمكنك التواصل مع الإدارة تليفونياً.' : 'Please contact the admins for details.')
              : (lang === 'ar'
                ? `أهلاً يا ${currentUser?.name}! تم استلام طلبك للانضمام إلى ${getTeamName(currentUser?.team, lang)}، ومحدش بيدخل غير بعد موافقة الأدمن.`
                : `Hi ${currentUser?.name}! Your request to join ${getTeamName(currentUser?.team, lang)} is awaiting admin approval.`)}
        </p>

        <div className="badge badge-info" style={{ marginBottom: 18, padding: '8px 14px' }}>
          {lang === 'ar' ? `للتواصل: ${APP_PHONE}` : `Contact: ${APP_PHONE}`}
        </div>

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
