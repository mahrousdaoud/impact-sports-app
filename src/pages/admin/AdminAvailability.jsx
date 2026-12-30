import React, { useState } from 'react';
import { ClipboardCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useThemeLang } from '../../context/ThemeLangContext';
import { getTeamName } from '../../lib/constants';

export function AdminAvailability() {
  const { db, perms } = useAuth();
  const { lang } = useThemeLang();
  const meetings = [...(db.meetings || [])].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const [meetingId, setMeetingId] = useState(meetings[0]?.id || '');

  const members = (db.users || []).filter(
    (u) => u.status === 'approved' && !u.isBlocked && (perms.isGeneralAdmin || perms.canManageTeam(u.team))
  );

  return (
    <div className="card">
      <div className="card-header">
        <h3 className="card-title">
          <ClipboardCheck size={19} color="var(--brand-cyan)" />
          {lang === 'ar' ? 'جدول التأكيد والاعتذار (RSVP Schema)' : 'RSVP & Availability Table'}
        </h3>
        <select className="select" style={{ width: 'auto' }} value={meetingId} onChange={(e) => setMeetingId(e.target.value)}>
          {meetings.map((m) => (
            <option key={m.id} value={m.id}>{m.title} ({m.date})</option>
          ))}
        </select>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>{lang === 'ar' ? 'العضو' : 'Member'}</th>
              <th>{lang === 'ar' ? 'المجموعة' : 'Group'}</th>
              <th>{lang === 'ar' ? 'الحالة' : 'Status'}</th>
              <th>{lang === 'ar' ? 'ملاحظة / سبب' : 'Reason'}</th>
            </tr>
          </thead>
          <tbody>
            {members.map((u) => {
              const rsvp = (db.rsvps || []).find((r) => r.meetingId === meetingId && r.userId === u.id);
              const ex = (db.excuses || []).find((e) => e.meetingId === meetingId && e.userId === u.id);
              return (
                <tr key={u.id}>
                  <td className="fw-bold">{u.name}</td>
                  <td>{getTeamName(u.team, lang)}</td>
                  <td>
                    {ex ? (
                      <span className="badge badge-warning">{lang === 'ar' ? 'اعتذار' : 'Excused'}</span>
                    ) : rsvp?.status === 'going' ? (
                      <span className="badge badge-success">{lang === 'ar' ? 'مؤكد ✓' : 'Going ✓'}</span>
                    ) : (
                      <span className="badge">{lang === 'ar' ? 'لم يرد' : 'No reply'}</span>
                    )}
                  </td>
                  <td className="text-xs muted">{ex?.reason || '-'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
