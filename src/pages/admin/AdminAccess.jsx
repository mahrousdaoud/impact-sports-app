import React from 'react';
import { UserCheck, UserX, Clock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useThemeLang } from '../../context/ThemeLangContext';
import { store } from '../../lib/store';
import { updateUserAndSync } from '../../lib/firestoreUsers';
import { getTeamName, calculateAge } from '../../lib/constants';
import { Avatar } from '../../components/Avatar';

export function AdminAccess() {
  const { db, toast } = useAuth();
  const { lang } = useThemeLang();
  const pending = (db.users || []).filter((u) => u.status === 'pending');

  const setStatus = async (user, status) => {
    try {
      await updateUserAndSync(user, { status });
      store.addNotification({
        recipientId: user.id,
        type: 'access',
        title: status === 'approved' ? '🎉 تمت الموافقة على انضمامك!' : 'تحديث حالة الطلب',
        body: status === 'approved' ? 'أهلاً بك داخل IMPACT! تقدر تدخل الآن.' : 'تم رفض طلب الانضمام، تواصل مع قائد مجموعتك.',
        link: '/'
      });
      toast(
        status === 'approved'
          ? (lang === 'ar' ? `تمت الموافقة على ${user.name} وحفظها في Firebase ✓` : `Approved ${user.name}`)
          : (lang === 'ar' ? `تم رفض ${user.name}` : `Rejected ${user.name}`),
        status === 'approved' ? 'success' : 'info'
      );
    } catch (err) {
      toast(lang === 'ar' ? `تعذر حفظ القرار: ${err?.message || ''}` : 'Save failed', 'error');
    }
  };

  return (
    <div className="card">
      <div className="card-header">
        <h3 className="card-title">
          <Clock size={19} color="var(--warning)" />
          {lang === 'ar' ? `طلبات الانضمام بانتظار الموافقة (${pending.length})` : `Pending Join Requests (${pending.length})`}
        </h3>
      </div>

      {pending.length === 0 ? (
        <div className="empty-state text-sm">
          {lang === 'ar' ? 'لا توجد طلبات معلّقة حالياً ✅' : 'No pending requests ✅'}
        </div>
      ) : (
        <div className="stack" style={{ gap: 10 }}>
          {pending.map((u) => (
            <div key={u.id} className="row-between" style={{ padding: 14, borderRadius: 14, background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}>
              <div className="row" style={{ gap: 12 }}>
                <Avatar name={u.name} src={u.photo} size={46} />
                <div>
                  <div className="fw-bold">{u.name}</div>
                  <div className="text-xs muted">
                    {getTeamName(u.team, lang)} • {u.area} • {calculateAge(u.dob)} {lang === 'ar' ? 'سنة' : 'yrs'}
                  </div>
                  <div className="text-xs soft">📞 {u.phone} • {u.email}</div>
                </div>
              </div>
              <div className="row" style={{ gap: 8 }}>
                <button className="btn btn-success btn-sm" onClick={() => setStatus(u, 'approved')}>
                  <UserCheck size={15} /> {lang === 'ar' ? 'موافقة' : 'Approve'}
                </button>
                <button className="btn btn-danger btn-sm" onClick={() => setStatus(u, 'rejected')}>
                  <UserX size={15} /> {lang === 'ar' ? 'رفض' : 'Reject'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
