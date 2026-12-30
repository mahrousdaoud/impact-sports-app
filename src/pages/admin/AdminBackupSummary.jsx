import React, { useMemo, useState } from 'react';
import { Printer, Download, RotateCcw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useThemeLang } from '../../context/ThemeLangContext';
import { store } from '../../lib/store';
import { TEAMS, getDynamicYears, getTeamName } from '../../lib/constants';

export function AdminBackupSummary() {
  const { db, perms, toast } = useAuth();
  const { lang } = useThemeLang();
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const years = getDynamicYears((db.meetings || []).map((m) => (m.date || '').slice(0, 4)));

  const stats = useMemo(() => {
    const yearMeetings = (db.meetings || []).filter((m) => (m.date || '').startsWith(year));
    const yearAtt = (db.attendance || []).filter((a) => (a.date || '').startsWith(year));
    const present = yearAtt.filter((a) => a.status === 'present').length;
    const absent = yearAtt.filter((a) => a.status === 'absent').length;
    const khalwas = (db.khalwaLogs || []).filter((k) => (k.date || '').startsWith(year)).length;
    const membersByTeam = TEAMS.map((t) => ({
      ...t,
      count: (db.users || []).filter((u) => u.status === 'approved' && u.team === t.id).length
    }));
    return { yearMeetings: yearMeetings.length, present, absent, khalwas, membersByTeam };
  }, [db, year]);

  const exportJson = () => {
    const json = JSON.stringify(db, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `IMPACT-Backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast(lang === 'ar' ? 'تم تصدير النسخة الاحتياطية JSON!' : 'Backup exported!', 'success');
  };

  return (
    <div className="stack">
      <div className="card">
        <div className="row-between no-print" style={{ marginBottom: 14 }}>
          <div className="row" style={{ gap: 8 }}>
            <h3 className="card-title">{lang === 'ar' ? 'الملخص السنوي والنسخ الاحتياطي' : 'Yearly Summary & Backup'}</h3>
            <select className="select" style={{ width: 'auto' }} value={year} onChange={(e) => setYear(e.target.value)}>
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          <div className="row" style={{ gap: 8 }}>
            <button className="btn btn-secondary btn-sm" onClick={() => window.print()}>
              <Printer size={15} /> {lang === 'ar' ? 'طباعة / PDF' : 'Print / PDF'}
            </button>
            {perms.isSuperAdmin && (
              <>
                <button className="btn btn-primary btn-sm" onClick={exportJson}>
                  <Download size={15} /> {lang === 'ar' ? 'تصدير Backup JSON' : 'Export JSON'}
                </button>
                <button
                  className="btn btn-outline btn-sm"
                  title={lang === 'ar' ? 'مسح الكاش المحلي' : 'Clear local cache'}
                  onClick={() => {
                    if (window.confirm(lang === 'ar' ? 'هل تريد مسح جميع البيانات المحلية وتصفير الكاش؟' : 'Clear all local cached data?')) {
                      store.resetDemoData();
                      toast(lang === 'ar' ? 'تم التصفير بنجاح' : 'Cleared', 'info');
                    }
                  }}
                >
                  <RotateCcw size={14} />
                </button>
              </>
            )}
          </div>
        </div>

        <h2 style={{ margin: '0 0 12px', fontSize: '1.2rem' }}>
          {lang === 'ar' ? `تقرير مدرسة IMPACT السنوي — ${year}` : `IMPACT Annual Report — ${year}`}
        </h2>

        <div className="grid grid-4" style={{ gap: 12, marginBottom: 16 }}>
          <div style={{ padding: 14, borderRadius: 14, background: 'var(--bg-subtle)' }}>
            <div className="stat-value">{stats.yearMeetings}</div>
            <div className="stat-label">{lang === 'ar' ? 'إجمالي اللقاءات' : 'Meetings'}</div>
          </div>
          <div style={{ padding: 14, borderRadius: 14, background: 'var(--success-bg)' }}>
            <div className="stat-value">{stats.present}</div>
            <div className="stat-label">{lang === 'ar' ? 'حالات الحضور' : 'Present'}</div>
          </div>
          <div style={{ padding: 14, borderRadius: 14, background: 'var(--danger-bg)' }}>
            <div className="stat-value">{stats.absent}</div>
            <div className="stat-label">{lang === 'ar' ? 'حالات الغياب' : 'Absent'}</div>
          </div>
          <div style={{ padding: 14, borderRadius: 14, background: 'var(--warning-bg)' }}>
            <div className="stat-value">{stats.khalwas}</div>
            <div className="stat-label">{lang === 'ar' ? 'سجلات الخلوة' : 'Khulwa Logs'}</div>
          </div>
        </div>

        <div className="grid grid-3" style={{ gap: 10 }}>
          {stats.membersByTeam.map((t) => (
            <div key={t.id} style={{ padding: 14, borderRadius: 14, background: t.bg, border: `1px solid ${t.color}` }}>
              <div className="fw-bold">{t.emoji} {getTeamName(t.id, lang)}</div>
              <div className="stat-value" style={{ marginTop: 4 }}>{t.count}</div>
              <div className="text-xs muted">{lang === 'ar' ? 'عضو نشط' : 'active members'}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
