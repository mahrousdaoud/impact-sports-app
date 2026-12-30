import React, { useMemo } from 'react';
import { BellRing, Phone, MessageCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useThemeLang } from '../../context/ThemeLangContext';
import { getTeamName } from '../../lib/constants';
import { Avatar } from '../../components/Avatar';

export function AdminFollowUpRadar() {
  const { db, perms } = useAuth();
  const { lang } = useThemeLang();

  const radarList = useMemo(() => {
    const members = (db.users || []).filter(
      (u) => u.status === 'approved' && !u.isBlocked && (perms.isGeneralAdmin || perms.canManageTeam(u.team))
    );
    const list = [];
    members.forEach((u) => {
      const recs = (db.attendance || [])
        .filter((a) => a.userId === u.id)
        .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      let consecutiveAbsent = 0;
      for (const r of recs) {
        if (r.status === 'absent') consecutiveAbsent++;
        else break;
      }
      if (consecutiveAbsent >= 2) {
        list.push({ member: u, missed: consecutiveAbsent });
      }
    });
    return list.sort((a, b) => b.missed - a.missed);
  }, [db.users, db.attendance, perms]);

  return (
    <div className="card">
      <div className="card-header">
        <h3 className="card-title">
          <BellRing size={19} color="var(--danger)" />
          {lang === 'ar' ? 'رادار الافتقاد التلقائي (غياب 2/3/4+ لقاءات متتالية)' : 'Follow-Up Radar (2+ Consecutive Absences)'}
        </h3>
      </div>

      {radarList.length === 0 ? (
        <div className="empty-state text-sm">
          {lang === 'ar' ? 'ممتاز! مفيش أعضاء غابوا لقاءين متتاليين حالياً 🎉' : 'No consecutive absences detected! 🎉'}
        </div>
      ) : (
        <div className="stack" style={{ gap: 10 }}>
          {radarList.map(({ member, missed }) => {
            const rawNum = (member.whatsapp || member.phone || '').replace(/[^0-9]/g, '');
            const waPhone = rawNum.startsWith('0') ? `2${rawNum}` : rawNum;
            const lovingMsg = encodeURIComponent(
              `أهلاً يا ${member.name} ❤️ افتقدناك جداً في لقاءات IMPACT الأخيرة، يا رب تكون بخير وصحة! مستنيينك في اللقاء الجاي ومشتاقين نشوفك 🙏`
            );
            return (
              <div key={member.id} className="row-between" style={{ padding: 14, borderRadius: 14, background: 'var(--danger-bg)', border: '1px solid rgba(220,38,38,0.28)' }}>
                <div className="row" style={{ gap: 12 }}>
                  <Avatar name={member.name} src={member.photo} size={44} />
                  <div>
                    <div className="fw-bold">{member.name}</div>
                    <div className="text-xs muted">{getTeamName(member.team, lang)} • 📞 {member.phone}</div>
                  </div>
                </div>
                <div className="row" style={{ gap: 8 }}>
                  <span className="badge badge-danger">
                    {missed} {lang === 'ar' ? 'غياب متتالي' : 'missed'}
                  </span>
                  <a href={`tel:${member.phone}`} className="btn btn-secondary btn-sm">
                    <Phone size={14} /> {lang === 'ar' ? 'اتصال' : 'Call'}
                  </a>
                  <a href={`https://wa.me/${waPhone}?text=${lovingMsg}`} target="_blank" rel="noreferrer" className="btn btn-success btn-sm">
                    <MessageCircle size={14} /> {lang === 'ar' ? 'رسالة محبة' : 'WhatsApp'}
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
