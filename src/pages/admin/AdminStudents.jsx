import React, { useMemo, useState } from 'react';
import { Users, Download, ShieldBan, Eye, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useThemeLang } from '../../context/ThemeLangContext';
import { store } from '../../lib/store';
import { deleteUserAndSync } from '../../lib/firestoreUsers';
import { TEAMS, getTeamName, calculateAge } from '../../lib/constants';
import { Avatar } from '../../components/Avatar';
import { StudentDetailModal } from '../../components/StudentDetailModal';

export function AdminStudents({ initialQuery = '' }) {
  const { db, currentUser, perms, toast } = useAuth();
  const { lang } = useThemeLang();
  const [query, setQuery] = useState(initialQuery);
  const [teamFilter, setTeamFilter] = useState('all');
  const [schoolFilter, setSchoolFilter] = useState('all');
  const [selected, setSelected] = useState(null);

  const members = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (db.users || []).filter((u) => {
      if (!(perms.isGeneralAdmin || perms.canManageTeam(u.team))) return false;
      if (teamFilter !== 'all' && u.team !== teamFilter) return false;
      if (schoolFilter !== 'all' && u.school !== schoolFilter) return false;
      if (q && !`${u.name} ${u.phone} ${u.shortCode} ${u.area}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [db.users, perms, teamFilter, schoolFilter, query]);

  // Arabic-safe CSV export with UTF-8 BOM
  const exportCsv = () => {
    const headers = ['الاسم', 'الكود', 'المجموعة', 'المدرسة', 'التليفون', 'الواتساب', 'العمر', 'المنطقة', 'الحالة', 'النقاط'];
    const rows = members.map((u) => [
      u.name,
      u.shortCode,
      getTeamName(u.team, 'ar'),
      u.school || '',
      u.phone,
      u.whatsapp || u.phone,
      calculateAge(u.dob),
      u.area || '',
      u.isBlocked ? 'محظور' : u.status,
      store.getMemberPoints(u.id)
    ]);
    const csv = '\uFEFF' + [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `IMPACT-Members-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast(lang === 'ar' ? 'تم تصدير ملف CSV عربي سليم!' : 'CSV exported!', 'success');
  };

  return (
    <div className="stack">
      <div className="card">
        <div className="row-between" style={{ marginBottom: 12 }}>
          <h3 className="card-title">
            <Users size={19} color="var(--brand-primary-soft)" />
            {lang === 'ar' ? `الأعضاء (${members.length})` : `Members (${members.length})`}
          </h3>
          <button className="btn btn-success btn-sm" onClick={exportCsv}>
            <Download size={15} /> {lang === 'ar' ? 'تصدير CSV عربي' : 'Export CSV'}
          </button>
        </div>

        <div className="grid grid-3" style={{ gap: 10 }}>
          <input className="input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={lang === 'ar' ? 'بحث بالاسم أو الهاتف أو الكود...' : 'Search...'} />
          <select className="select" value={teamFilter} onChange={(e) => setTeamFilter(e.target.value)}>
            <option value="all">{lang === 'ar' ? 'كل المجموعات' : 'All Groups'}</option>
            {TEAMS.map((t) => <option key={t.id} value={t.id}>{lang === 'ar' ? t.nameAr : t.nameEn}</option>)}
          </select>
          <select className="select" value={schoolFilter} onChange={(e) => setSchoolFilter(e.target.value)}>
            <option value="all">{lang === 'ar' ? 'كل المدارس' : 'All Schools'}</option>
            {(db.schools || []).map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
          </select>
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>{lang === 'ar' ? 'العضو' : 'Member'}</th>
                <th>{lang === 'ar' ? 'المجموعة' : 'Group'}</th>
                <th>{lang === 'ar' ? 'التليفون' : 'Phone'}</th>
                <th>{lang === 'ar' ? 'النقاط' : 'Pts'}</th>
                <th>{lang === 'ar' ? 'الحالة' : 'Status'}</th>
                <th>{lang === 'ar' ? 'إجراء' : 'Action'}</th>
              </tr>
            </thead>
            <tbody>
              {members.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div className="row" style={{ gap: 9 }}>
                      <Avatar name={u.name} src={u.photo} size={34} />
                      <div>
                        <div className="fw-bold">{u.name}</div>
                        <div className="text-xs soft">{u.shortCode}</div>
                      </div>
                    </div>
                  </td>
                  <td>{getTeamName(u.team, lang)}</td>
                  <td>{u.phone}</td>
                  <td className="fw-bold">{store.getMemberPoints(u.id)}</td>
                  <td>
                    {u.isBlocked ? (
                      <span className="badge badge-danger"><ShieldBan size={12} /> {lang === 'ar' ? 'محظور' : 'Blocked'}</span>
                    ) : u.status === 'approved' ? (
                      <span className="badge badge-success">{lang === 'ar' ? 'نشط' : 'Active'}</span>
                    ) : (
                      <span className="badge badge-warning">{u.status}</span>
                    )}
                  </td>
                  <td>
                    <div className="row" style={{ gap: 6 }}>
                      <button className="btn btn-secondary btn-sm" onClick={() => setSelected(u)}>
                        <Eye size={14} /> {lang === 'ar' ? 'تعديل / تفاصيل' : 'Edit / View'}
                      </button>
                      {perms.isSuperAdmin && u.id !== currentUser.id && (
                        <button
                          className="btn btn-danger btn-sm"
                          title={lang === 'ar' ? 'حذف نهائي' : 'Delete'}
                          onClick={async () => {
                            if (!window.confirm(lang === 'ar' ? `حذف العضو "${u.name}" نهائياً؟` : `Delete "${u.name}"?`)) return;
                            try {
                              await deleteUserAndSync(u.id);
                              toast(lang === 'ar' ? `تم حذف ${u.name}` : 'Deleted', 'info');
                            } catch (err) {
                              toast(lang === 'ar' ? `تعذر الحذف: ${err?.message || ''}` : 'Delete failed', 'error');
                            }
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selected && <StudentDetailModal member={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
