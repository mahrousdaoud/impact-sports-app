import React, { useMemo, useState } from 'react';
import { CheckCircle2, XCircle, Camera, QrCode, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useThemeLang } from '../../context/ThemeLangContext';
import { store } from '../../lib/store';
import { ATTENDANCE_POINTS, TEAMS, getTeamName } from '../../lib/constants';
import { Avatar } from '../../components/Avatar';
import { QrScannerModal } from '../../components/QrScannerModal';

export function AdminAttendance() {
  const { db, currentUser, perms, toast } = useAuth();
  const { lang } = useThemeLang();
  const meetings = [...(db.meetings || [])].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const [meetingId, setMeetingId] = useState(meetings[0]?.id || '');
  const [teamFilter, setTeamFilter] = useState('all');
  const [quickCode, setQuickCode] = useState('');
  const [scannerOpen, setScannerOpen] = useState(false);

  const selectedMeeting = meetings.find((m) => m.id === meetingId) || meetings[0];

  const members = useMemo(() => {
    return (db.users || []).filter(
      (u) =>
        u.status === 'approved' &&
        !u.isBlocked &&
        (perms.isGeneralAdmin || perms.canManageTeam(u.team)) &&
        (teamFilter === 'all' || u.team === teamFilter)
    );
  }, [db.users, perms, teamFilter]);

  const attMap = useMemo(() => {
    const map = {};
    (db.attendance || [])
      .filter((a) => a.meetingId === selectedMeeting?.id)
      .forEach((a) => { map[a.userId] = a; });
    return map;
  }, [db.attendance, selectedMeeting?.id]);

  const setStatus = (user, status) => {
    if (!selectedMeeting) return;
    store.update((s) => {
      const rest = (s.attendance || []).filter(
        (a) => !(a.meetingId === selectedMeeting.id && a.userId === user.id)
      );
      if (status === 'clear') return { ...s, attendance: rest };
      return {
        ...s,
        attendance: [
          ...rest,
          {
            id: store.uid('att'),
            meetingId: selectedMeeting.id,
            userId: user.id,
            team: user.team,
            status,
            points: status === 'present' ? ATTENDANCE_POINTS : 0,
            date: selectedMeeting.date,
            markedBy: currentUser.id
          }
        ]
      };
    });
  };

  const markAllPresent = () => {
    if (!selectedMeeting) return;
    store.update((s) => {
      const ids = new Set(members.map((m) => m.id));
      const rest = (s.attendance || []).filter(
        (a) => !(a.meetingId === selectedMeeting.id && ids.has(a.userId))
      );
      const added = members.map((u) => ({
        id: store.uid('att'),
        meetingId: selectedMeeting.id,
        userId: u.id,
        team: u.team,
        status: 'present',
        points: ATTENDANCE_POINTS,
        date: selectedMeeting.date,
        markedBy: currentUser.id
      }));
      return { ...s, attendance: [...rest, ...added] };
    });
    toast(lang === 'ar' ? `تم تحضير ${members.length} عضو (+${ATTENDANCE_POINTS} لكل عضو)` : 'All marked present!', 'success');
  };

  const checkInByCode = (code) => {
    const clean = (code || '').trim().toLowerCase();
    if (!clean) return;
    const found = (db.users || []).find(
      (u) => (u.shortCode || '').toLowerCase() === clean || u.id.toLowerCase() === clean
    );
    if (!found) {
      toast(lang === 'ar' ? 'لم يتم العثور على عضو بهذا الكود' : 'Code not found', 'error');
      return;
    }
    setStatus(found, 'present');
    setQuickCode('');
    toast(lang === 'ar' ? `✓ تم تحضير ${found.name} (+${ATTENDANCE_POINTS} نقاط)` : `Checked in ${found.name}!`, 'success');
  };

  return (
    <div className="stack">
      <div className="card">
        <div className="grid grid-2" style={{ marginBottom: 12 }}>
          <div className="field">
            <label>{lang === 'ar' ? 'اختر اللقاء' : 'Meeting'}</label>
            <select className="select" value={selectedMeeting?.id || ''} onChange={(e) => setMeetingId(e.target.value)}>
              {meetings.map((m) => (
                <option key={m.id} value={m.id}>{m.title} ({m.date})</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>{lang === 'ar' ? 'تصفية حسب المجموعة' : 'Group Filter'}</label>
            <select className="select" value={teamFilter} onChange={(e) => setTeamFilter(e.target.value)}>
              <option value="all">{lang === 'ar' ? 'كل المجموعات' : 'All Groups'}</option>
              {TEAMS.map((t) => <option key={t.id} value={t.id}>{lang === 'ar' ? t.nameAr : t.nameEn}</option>)}
            </select>
          </div>
        </div>

        <div className="row" style={{ gap: 8 }}>
          <form
            className="row"
            style={{ flex: 1, flexWrap: 'nowrap', minWidth: 220 }}
            onSubmit={(e) => { e.preventDefault(); checkInByCode(quickCode); }}
          >
            <QrCode size={18} color="var(--brand-primary-soft)" />
            <input
              className="input"
              value={quickCode}
              onChange={(e) => setQuickCode(e.target.value)}
              placeholder={lang === 'ar' ? 'تحضير سريع بالكود القصير (IMP-...)' : 'Fast check-in code...'}
            />
            <button type="submit" className="btn btn-primary btn-sm">✓</button>
          </form>
          <button className="btn btn-cyan btn-sm" onClick={() => setScannerOpen(true)}>
            <Camera size={15} /> {lang === 'ar' ? '📷 ماسح QR' : 'Scan QR'}
          </button>
          <button className="btn btn-success btn-sm" onClick={markAllPresent}>
            <Users size={15} /> {lang === 'ar' ? 'تحضير الكل' : 'Mark All'}
          </button>
        </div>
      </div>

      <div className="card">
        <div className="stack" style={{ gap: 8 }}>
          {members.map((u) => {
            const rec = attMap[u.id];
            return (
              <div key={u.id} className="row-between" style={{ padding: '10px 12px', borderRadius: 12, background: 'var(--bg-subtle)' }}>
                <div className="row" style={{ gap: 10 }}>
                  <Avatar name={u.name} src={u.photo} size={38} />
                  <div>
                    <div className="fw-bold text-sm">{u.name}</div>
                    <div className="text-xs soft">{getTeamName(u.team, lang)} • {u.shortCode}</div>
                  </div>
                </div>
                <div className="row" style={{ gap: 6 }}>
                  <button
                    className={`btn btn-sm ${rec?.status === 'present' ? 'btn-success' : 'btn-outline'}`}
                    onClick={() => setStatus(u, 'present')}
                  >
                    <CheckCircle2 size={14} /> +{ATTENDANCE_POINTS}
                  </button>
                  <button
                    className={`btn btn-sm ${rec?.status === 'absent' ? 'btn-danger' : 'btn-outline'}`}
                    onClick={() => setStatus(u, 'absent')}
                  >
                    <XCircle size={14} /> 0
                  </button>
                  {rec && (
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => setStatus(u, 'clear')}
                      title={lang === 'ar' ? 'مسح وسحب النقاط' : 'Clear & revoke'}
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {scannerOpen && (
        <QrScannerModal
          onScan={(val) => {
            setScannerOpen(false);
            checkInByCode(val);
          }}
          onClose={() => setScannerOpen(false)}
        />
      )}
    </div>
  );
}
