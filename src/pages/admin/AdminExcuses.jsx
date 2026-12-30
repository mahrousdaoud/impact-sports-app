import React from 'react';
import { MailCheck, Check, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useThemeLang } from '../../context/ThemeLangContext';
import { store } from '../../lib/store';
import { getTeamName } from '../../lib/constants';

export function AdminExcuses() {
  const { db, currentUser, perms, toast } = useAuth();
  const { lang } = useThemeLang();

  const excuses = (db.excuses || []).filter(
    (ex) => perms.isGeneralAdmin || perms.canManageExcuses(ex.team)
  );

  const review = (ex, status) => {
    store.update((s) => ({
      ...s,
      excuses: s.excuses.map((x) =>
        x.id === ex.id
          ? {
              ...x,
              status,
              reviewedBy: currentUser.name,
              reviewerPhone: currentUser.phone || ''
            }
          : x
      )
    }));
    const meeting = (db.meetings || []).find((m) => m.id === ex.meetingId);
    store.addNotification({
      recipientId: ex.userId,
      type: 'meetings',
      title: status === 'approved' ? '✅ تم قبول اعتذارك' : '❌ تم رفض الاعتذار',
      body:
        status === 'approved'
          ? `تم قبول اعتذارك عن "${meeting?.title || 'اللقاء'}".`
          : `تم رفض اعتذارك عن "${meeting?.title || 'اللقاء'}". للاستفسار تواصل مع ${currentUser.name}: ${currentUser.phone || ''}`,
      link: '/'
    });
    toast(status === 'approved' ? (lang === 'ar' ? 'تم قبول الاعتذار' : 'Excuse approved') : (lang === 'ar' ? 'تم رفض الاعتذار وإرسال رقمك للتواصل' : 'Excuse rejected'), 'info');
  };

  return (
    <div className="card">
      <h3 className="card-title" style={{ marginBottom: 12 }}>
        <MailCheck size={19} color="var(--brand-primary-soft)" />
        {lang === 'ar' ? 'إدارة الاعتذارات' : 'Excuses Management'}
      </h3>
      {excuses.length === 0 ? (
        <div className="empty-state text-sm">{lang === 'ar' ? 'لا توجد اعتذارات' : 'No excuses'}</div>
      ) : (
        <div className="stack" style={{ gap: 10 }}>
          {excuses.map((ex) => {
            const member = (db.users || []).find((u) => u.id === ex.userId);
            const meeting = (db.meetings || []).find((m) => m.id === ex.meetingId);
            return (
              <div key={ex.id} className="row-between" style={{ padding: 14, borderRadius: 14, background: 'var(--bg-subtle)' }}>
                <div>
                  <div className="fw-bold">{member?.name || 'عضو'} • <span className="text-xs soft">{getTeamName(ex.team, lang)}</span></div>
                  <div className="text-xs soft">{meeting?.title || 'لقاء'} ({meeting?.date})</div>
                  <div className="text-sm" style={{ marginTop: 4 }}>{ex.reason}</div>
                </div>
                <div className="row" style={{ gap: 6 }}>
                  {ex.status === 'pending' ? (
                    <>
                      <button className="btn btn-success btn-sm" onClick={() => review(ex, 'approved')}>
                        <Check size={14} /> {lang === 'ar' ? 'قبول' : 'Approve'}
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => review(ex, 'rejected')}>
                        <X size={14} /> {lang === 'ar' ? 'رفض' : 'Reject'}
                      </button>
                    </>
                  ) : (
                    <span className={`badge ${ex.status === 'approved' ? 'badge-success' : 'badge-danger'}`}>
                      {ex.status === 'approved' ? (lang === 'ar' ? 'مقبول' : 'Approved') : (lang === 'ar' ? 'مرفوض' : 'Rejected')}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
