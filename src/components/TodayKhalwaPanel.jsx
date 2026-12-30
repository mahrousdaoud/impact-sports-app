import React, { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, Clock, MessageCircle, BellRing } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useThemeLang } from '../context/ThemeLangContext';
import { TEAMS, getTeamName } from '../lib/constants';
import { buildWhatsAppUrl } from '../lib/firestoreUsers';
import { sendMissingKhalwaReminders } from '../lib/autoReminders';
import { Avatar } from './Avatar';

export function TodayKhalwaPanel() {
  const { db, perms, publicMembers, toast } = useAuth();
  const { lang } = useThemeLang();
  const todayStr = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(todayStr);
  const [teamFilter, setTeamFilter] = useState('all');
  const [reminding, setReminding] = useState(false);

  const canSeePanel = perms.isSuperAdmin || perms.isGeneralAdmin || perms.teamAdminTeams.length > 0;

  const allowedTeams = useMemo(() => {
    if (perms.isSuperAdmin || perms.isGeneralAdmin) return TEAMS;
    return TEAMS.filter((t) => perms.teamAdminTeams.includes(t.id));
  }, [perms]);

  const membersList = useMemo(() => {
    // Merge approved private users (has phone for WA reminder) with publicMembers
    const byId = new Map();
    (publicMembers || []).forEach((m) => byId.set(m.id, m));
    (db.users || []).forEach((u) => {
      if (u.status === 'approved' && !u.isBlocked) byId.set(u.id, { ...byId.get(u.id), ...u });
    });
    return Array.from(byId.values()).filter((m) => {
      const allowed = perms.isSuperAdmin || perms.isGeneralAdmin || perms.teamAdminTeams.includes(m.team);
      if (!allowed) return false;
      if (teamFilter !== 'all' && m.team !== teamFilter) return false;
      return true;
    });
  }, [db.users, publicMembers, perms, teamFilter]);

  const logsForDate = useMemo(() => {
    const map = new Map();
    (db.khalwaLogs || []).forEach((l) => {
      if (l.date !== date) return;
      const allowed = perms.isSuperAdmin || perms.isGeneralAdmin || perms.teamAdminTeams.includes(l.team);
      if (!allowed) return;
      if (teamFilter !== 'all' && l.team !== teamFilter) return;
      if (!map.has(l.userId)) map.set(l.userId, l);
    });
    return map;
  }, [db.khalwaLogs, date, perms, teamFilter]);

  const doneList = Array.from(logsForDate.values()).sort((a, b) =>
    (b.createdAt || '').localeCompare(a.createdAt || '')
  );
  const pendingList = membersList.filter((m) => !logsForDate.has(m.id));
  const memberById = Object.fromEntries(membersList.map((m) => [m.id, m]));

  const remindAllPending = async () => {
    if (!pendingList.length) return;
    setReminding(true);
    try {
      const leaderIds = (publicMembers || [])
        .filter((m) => m.isSuperAdmin || m.isAdmin || (teamFilter !== 'all' && (m.teamAdminTeams || []).includes(teamFilter)))
        .map((m) => m.id);
      const count = await sendMissingKhalwaReminders({ pendingMembers: pendingList, leaderIds, dateStr: date });
      toast(
        lang === 'ar'
          ? `تم إرسال إشعار تذكير بالخلوة لـ ${count} عضو وإخطار القادة والأدمن العام! 🔔`
          : `Sent Khulwa reminders to ${count} members!`,
        'success'
      );
    } catch (err) {
      toast(lang === 'ar' ? `تعذر الإرسال: ${err?.message || ''}` : 'Reminder failed', 'error');
    } finally {
      setReminding(false);
    }
  };

  if (!canSeePanel) return null;

  return (
    <div className="card stack">
      <div className="row-between" style={{ gap: 10 }}>
        <div>
          <h3 className="card-title">
            <BookOpen size={19} color="var(--brand-orange)" />
            {lang === 'ar' ? 'متابعة من أخذ الخلوة اليوم' : 'Today’s Khulwa Tracker'}
            <span className="badge badge-success">
              {doneList.length} / {Math.max(membersList.length, doneList.length)}
            </span>
          </h3>
          <div className="text-xs soft">
            {lang === 'ar'
              ? 'متزامن لحظياً من Firebase لكل قائد مجموعة والأدمن العام والسوبر أدمن'
              : 'Live synced from Firebase for Team Leaders & Admins'}
          </div>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <input
            type="date"
            className="input"
            style={{ width: 'auto', padding: '6px 10px' }}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
          <select
            className="select"
            style={{ width: 'auto', padding: '6px 10px' }}
            value={teamFilter}
            onChange={(e) => setTeamFilter(e.target.value)}
          >
            <option value="all">{lang === 'ar' ? 'كل المجموعات المتاحة' : 'All Groups'}</option>
            {allowedTeams.map((t) => (
              <option key={t.id} value={t.id}>{t.emoji} {lang === 'ar' ? t.nameAr : t.nameEn}</option>
            ))}
          </select>
          {pendingList.length > 0 && (
            <button
              type="button"
              disabled={reminding}
              onClick={remindAllPending}
              className="btn btn-orange btn-sm"
            >
              <BellRing size={14} />
              {reminding
                ? (lang === 'ar' ? 'جارٍ التذكير...' : 'Sending...')
                : (lang === 'ar' ? `تذكير الكل (${pendingList.length})` : `Remind All (${pendingList.length})`)}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-2" style={{ gap: 12 }}>
        {/* Done */}
        <div style={{ padding: 12, borderRadius: 14, background: 'var(--success-bg)', border: '1px solid rgba(5,150,105,0.28)' }}>
          <div className="fw-bold text-sm row" style={{ gap: 6, marginBottom: 8, color: 'var(--success)' }}>
            <CheckCircle2 size={16} />
            {lang === 'ar' ? `أخذوا الخلوة (${doneList.length})` : `Completed (${doneList.length})`}
          </div>
          {doneList.length === 0 ? (
            <div className="text-xs soft">{lang === 'ar' ? 'محدش سجّل خلوته في اليوم ده لسه' : 'No logs for this day yet'}</div>
          ) : (
            <div className="stack" style={{ gap: 7 }}>
              {doneList.map((l) => {
                const m = memberById[l.userId];
                const timeStr = l.createdAt
                  ? new Date(l.createdAt).toLocaleTimeString(lang === 'ar' ? 'ar-EG' : 'en-US', { hour: '2-digit', minute: '2-digit' })
                  : '';
                return (
                  <div key={l.id} className="row-between" style={{ padding: '7px 10px', borderRadius: 10, background: 'var(--bg-elevated)' }}>
                    <div className="row" style={{ gap: 8 }}>
                      <Avatar name={l.userName || m?.name || '?'} src={m?.photo} size={32} />
                      <div>
                        <div className="fw-bold text-sm">{l.userName || m?.name}</div>
                        <div className="text-xs soft">{getTeamName(l.team, lang)}</div>
                      </div>
                    </div>
                    <span className="badge badge-success">✓ {timeStr}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Not Yet */}
        <div style={{ padding: 12, borderRadius: 14, background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}>
          <div className="fw-bold text-sm row" style={{ gap: 6, marginBottom: 8, color: 'var(--text-muted)' }}>
            <Clock size={16} />
            {lang === 'ar' ? `لم يسجلوا بعد (${pendingList.length})` : `Pending (${pendingList.length})`}
          </div>
          {pendingList.length === 0 ? (
            <div className="text-xs soft">{lang === 'ar' ? 'الكل أخد خلوته النهارده! 🙌' : 'Everyone completed! 🙌'}</div>
          ) : (
            <div className="stack" style={{ gap: 7 }}>
              {pendingList.map((m) => (
                <div key={m.id} className="row-between" style={{ padding: '7px 10px', borderRadius: 10, background: 'var(--bg-elevated)' }}>
                  <div className="row" style={{ gap: 8 }}>
                    <Avatar name={m.name} src={m.photo} size={32} />
                    <div>
                      <div className="fw-bold text-sm">{m.name}</div>
                      <div className="text-xs soft">{getTeamName(m.team, lang)}</div>
                    </div>
                  </div>
                  {(m.whatsapp || m.phone) && (
                    <a
                      href={buildWhatsAppUrl({
                        phone: m.whatsapp || m.phone,
                        text: `أهلاً يا ${m.name} ❤️ فكّرك تاخد خلوتك النهارده في تطبيق IMPACT وتضغط «أخدت خلوتي» 📖🔥`
                      })}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-success btn-sm"
                    >
                      <MessageCircle size={13} /> {lang === 'ar' ? 'تذكير' : 'Remind'}
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
