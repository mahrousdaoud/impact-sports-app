import React, { useState } from 'react';
import { Calendar, MapPin, Plus, Trash2, CheckCircle2, FileWarning, ExternalLink, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useThemeLang } from '../context/ThemeLangContext';
import { store } from '../lib/store';
import { TEAMS, getTeamName } from '../lib/constants';
import { MentionInput } from '../components/MentionInput';
import { MentionText } from '../components/MentionText';
import { MeetingTasks } from '../components/MeetingTasks';
import { extractMentions } from '../lib/mentions';

export function Meetings() {
  const { db, currentUser, perms, publicMembers, toast } = useAuth();
  const { lang } = useThemeLang();
  const [showAdd, setShowAdd] = useState(false);
  const [excuseMeeting, setExcuseMeeting] = useState(null);
  const [excuseReason, setExcuseReason] = useState('');
  const [form, setForm] = useState({
    title: '',
    date: new Date().toISOString().slice(0, 10),
    time: '16:30',
    team: 'all',
    locationName: '',
    mapsUrl: '',
    notes: ''
  });

  const meetings = [...(db.meetings || [])].sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  const createMeeting = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const meeting = {
      id: store.uid('m'),
      ...form,
      title: form.title.trim(),
      createdBy: currentUser.id,
      createdAt: new Date().toISOString()
    };
    store.update((s) => ({ ...s, meetings: [meeting, ...(s.meetings || [])] }));
    const { isAll, mentionedIds } = extractMentions(form.notes, publicMembers);
    if (isAll) {
      store.notifyMany(publicMembers.filter((m) => m.id !== currentUser.id).map((m) => m.id), {
        type: 'meetings',
        title: `📣 @all — لقاء جديد: ${meeting.title}`,
        body: `${meeting.date} • ${meeting.locationName}`,
        link: '/meetings'
      });
    } else if (mentionedIds.length > 0) {
      store.notifyMany(mentionedIds, {
        type: 'mentions',
        title: `📅 منشن في لقاء: ${meeting.title}`,
        body: form.notes.slice(0, 100),
        link: '/meetings'
      });
    }
    setForm({ title: '', date: new Date().toISOString().slice(0, 10), time: '16:30', team: 'all', locationName: '', mapsUrl: '', notes: '' });
    setShowAdd(false);
    toast(lang === 'ar' ? 'تم إنشاء اللقاء بنجاح' : 'Meeting created!', 'success');
  };

  // Cascading delete: removes RSVPs, excuses, attendance, and tasks with the meeting!
  const deleteMeetingCascade = (meetingId) => {
    if (
      !window.confirm(
        lang === 'ar'
          ? 'سيتم حذف اللقاء مع كل التأكيدات والاعتذارات والحضور والمهام المرتبطة به. متأكد؟'
          : 'This deletes the meeting along with all linked RSVPs, excuses, attendance, and tasks. Continue?'
      )
    ) return;
    store.update((s) => ({
      ...s,
      meetings: (s.meetings || []).filter((m) => m.id !== meetingId),
      rsvps: (s.rsvps || []).filter((r) => r.meetingId !== meetingId),
      excuses: (s.excuses || []).filter((e) => e.meetingId !== meetingId),
      attendance: (s.attendance || []).filter((a) => a.meetingId !== meetingId),
      meetingTasks: (s.meetingTasks || []).filter((t) => t.meetingId !== meetingId)
    }));
    toast(lang === 'ar' ? 'تم حذف اللقاء وجميع السجلات المرتبطة به' : 'Meeting and linked records deleted', 'info');
  };

  const setRsvp = (meetingId, status) => {
    store.update((s) => {
      const rest = (s.rsvps || []).filter((r) => !(r.meetingId === meetingId && r.userId === currentUser.id));
      return {
        ...s,
        rsvps: [
          ...rest,
          { id: store.uid('r'), meetingId, userId: currentUser.id, team: currentUser.team, status, updatedAt: new Date().toISOString() }
        ]
      };
    });
    toast(status === 'going' ? (lang === 'ar' ? 'تم تأكيد حضورك ✓' : 'RSVP Confirmed ✓') : (lang === 'ar' ? 'تم التحديث' : 'Updated'), 'success');
  };

  const submitExcuse = (e) => {
    e.preventDefault();
    if (!excuseMeeting || !excuseReason.trim()) return;
    store.update((s) => ({
      ...s,
      excuses: [
        {
          id: store.uid('ex'),
          meetingId: excuseMeeting.id,
          userId: currentUser.id,
          team: currentUser.team,
          reason: excuseReason.trim(),
          status: 'pending',
          reviewedBy: '',
          reviewerPhone: '',
          createdAt: new Date().toISOString()
        },
        ...(s.excuses || [])
      ]
    }));
    setRsvp(excuseMeeting.id, 'excused');
    store.notifyMany(store.getTeamLeaderIds(currentUser.team), {
      type: 'meetings',
      title: '📩 اعتذار جديد عن لقاء',
      body: `${currentUser.name} قدّم اعتذار عن "${excuseMeeting.title}"`,
      link: '/admin?tab=excuses'
    });
    setExcuseMeeting(null);
    setExcuseReason('');
    toast(lang === 'ar' ? 'تم إرسال الاعتذار لمراجعته من الأدمن' : 'Excuse submitted!', 'success');
  };

  return (
    <div className="stack">
      <div className="card">
        <div className="row-between">
          <div>
            <h2 className="card-title" style={{ fontSize: '1.25rem' }}>
              <Calendar size={22} color="var(--brand-primary-soft)" />
              {lang === 'ar' ? 'اللقاءات والأحداث' : 'Meetings & Events'}
            </h2>
            <p className="muted text-sm" style={{ margin: '4px 0 0' }}>
              {lang === 'ar'
                ? 'أكّد حضورك (RSVP)، أو ابعت اعتذار، وشارك في مهام اليوم'
                : 'Confirm RSVP, submit excuses with reason, and volunteer for day tasks'}
            </p>
          </div>
          {perms.hasAnyAdminAccess && (
            <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
              <Plus size={16} /> {lang === 'ar' ? 'لقاء جديد' : 'New Meeting'}
            </button>
          )}
        </div>
      </div>

      {meetings.map((m) => {
        const myRsvp = (db.rsvps || []).find((r) => r.meetingId === m.id && r.userId === currentUser.id);
        const goingCount = (db.rsvps || []).filter((r) => r.meetingId === m.id && r.status === 'going').length;
        const canManage = perms.isGeneralAdmin || (m.team !== 'all' && perms.canManageTeam(m.team));

        return (
          <div key={m.id} className="card">
            <div className="row-between" style={{ alignItems: 'flex-start', marginBottom: 8 }}>
              <div>
                <div className="row" style={{ gap: 8, marginBottom: 4 }}>
                  <span className="badge badge-primary">
                    {m.team === 'all' ? (lang === 'ar' ? 'كل المجموعات' : 'All Groups') : getTeamName(m.team, lang)}
                  </span>
                  <span className="badge badge-info">{m.date} • {m.time}</span>
                  <span className="badge badge-success">{goingCount} {lang === 'ar' ? 'مؤكد' : 'going'}</span>
                </div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 900 }}>{m.title}</h3>
                {m.locationName && (
                  <div className="row text-sm muted" style={{ gap: 5, marginTop: 4 }}>
                    <MapPin size={15} /> {m.locationName}
                  </div>
                )}
              </div>

              <div className="row" style={{ gap: 6 }}>
                {m.mapsUrl && (
                  <a href={m.mapsUrl} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                    🗺️ Google Maps <ExternalLink size={13} />
                  </a>
                )}
                {canManage && (
                  <button className="btn btn-ghost btn-icon" onClick={() => deleteMeetingCascade(m.id)} style={{ color: 'var(--danger)' }} title="Cascade Delete">
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            </div>

            {m.notes && (
              <div className="text-sm muted" style={{ marginBottom: 12 }}>
                <MentionText text={m.notes} />
              </div>
            )}

            <div className="row" style={{ gap: 8 }}>
              <button
                className={`btn btn-sm ${myRsvp?.status === 'going' ? 'btn-success' : 'btn-outline'}`}
                onClick={() => setRsvp(m.id, 'going')}
              >
                <CheckCircle2 size={15} />
                {myRsvp?.status === 'going'
                  ? (lang === 'ar' ? 'حضوري مؤكد ✓' : 'Confirmed ✓')
                  : (lang === 'ar' ? 'تأكيد حضور (RSVP)' : 'Confirm RSVP')}
              </button>
              <button
                className={`btn btn-sm ${myRsvp?.status === 'excused' ? 'btn-warning' : 'btn-outline'}`}
                onClick={() => setExcuseMeeting(m)}
              >
                <FileWarning size={15} />
                {lang === 'ar' ? 'تقديم اعتذار بسبب' : 'Submit Excuse'}
              </button>
            </div>

            <MeetingTasks meetingId={m.id} canManage={canManage} />
          </div>
        );
      })}

      {/* Add Meeting Modal */}
      {showAdd && (
        <div className="modal-backdrop" onClick={() => setShowAdd(false)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="row-between" style={{ marginBottom: 12 }}>
              <h3 className="card-title">{lang === 'ar' ? 'إضافة لقاء جديد' : 'Add Meeting'}</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowAdd(false)}><X size={18} /></button>
            </div>
            <form onSubmit={createMeeting} className="stack">
              <div className="field">
                <label>{lang === 'ar' ? 'عنوان اللقاء' : 'Title'}</label>
                <input className="input" required value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} />
              </div>
              <div className="grid grid-3">
                <div className="field">
                  <label>{lang === 'ar' ? 'التاريخ' : 'Date'}</label>
                  <input type="date" className="input" required value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} />
                </div>
                <div className="field">
                  <label>{lang === 'ar' ? 'الوقت' : 'Time'}</label>
                  <input type="time" className="input" value={form.time} onChange={(e) => setForm((p) => ({ ...p, time: e.target.value }))} />
                </div>
                <div className="field">
                  <label>{lang === 'ar' ? 'المجموعة' : 'Group'}</label>
                  <select className="select" value={form.team} onChange={(e) => setForm((p) => ({ ...p, team: e.target.value }))}>
                    <option value="all">{lang === 'ar' ? 'الكل' : 'All'}</option>
                    {TEAMS.map((t) => <option key={t.id} value={t.id}>{lang === 'ar' ? t.nameAr : t.nameEn}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-2">
                <div className="field">
                  <label>{lang === 'ar' ? 'اسم المكان' : 'Location'}</label>
                  <input className="input" value={form.locationName} onChange={(e) => setForm((p) => ({ ...p, locationName: e.target.value }))} />
                </div>
                <div className="field">
                  <label>Google Maps URL</label>
                  <input className="input" value={form.mapsUrl} onChange={(e) => setForm((p) => ({ ...p, mapsUrl: e.target.value }))} placeholder="https://maps.google.com/..." />
                </div>
              </div>
              <div className="field">
                <label>{lang === 'ar' ? 'ملاحظات (يدعم @all و @الأسماء و #هاشتاج)' : 'Notes'}</label>
                <MentionInput rows={3} value={form.notes} onChange={(val) => setForm((p) => ({ ...p, notes: val }))} />
              </div>
              <button type="submit" className="btn btn-primary">{lang === 'ar' ? 'حفظ اللقاء' : 'Save Meeting'}</button>
            </form>
          </div>
        </div>
      )}

      {/* Excuse Modal */}
      {excuseMeeting && (
        <div className="modal-backdrop" onClick={() => setExcuseMeeting(null)}>
          <div className="modal-panel" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <div className="row-between" style={{ marginBottom: 12 }}>
              <h3 className="card-title">📩 {lang === 'ar' ? 'تقديم اعتذار' : 'Submit Excuse'}</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setExcuseMeeting(null)}><X size={18} /></button>
            </div>
            <p className="text-sm muted" style={{ marginTop: 0 }}>{excuseMeeting.title}</p>
            <form onSubmit={submitExcuse} className="stack">
              <textarea
                className="textarea"
                required
                value={excuseReason}
                onChange={(e) => setExcuseReason(e.target.value)}
                placeholder={lang === 'ar' ? 'اكتب سبب الاعتذار بوضوح...' : 'Reason for excuse...'}
              />
              <button type="submit" className="btn btn-warning">{lang === 'ar' ? 'إرسال الاعتذار' : 'Submit Excuse'}</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
