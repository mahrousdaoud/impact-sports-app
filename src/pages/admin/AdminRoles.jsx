import React, { useMemo, useState } from 'react';
import { ShieldCheck, Crown, Search, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useThemeLang } from '../../context/ThemeLangContext';
import { ADMIN_ROLE_DEFS, TEAMS, getTeamName } from '../../lib/constants';
import { deleteUserAndSync, updateUserAndSync } from '../../lib/firestoreUsers';
import { Avatar } from '../../components/Avatar';

export function AdminRoles() {
  const { db, currentUser, perms, toast } = useAuth();
  const { lang } = useThemeLang();
  const [query, setQuery] = useState('');
  const [teamFilter, setTeamFilter] = useState('all');
  const [savingId, setSavingId] = useState(null);

  const members = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (db.users || []).filter((u) => {
      if (teamFilter !== 'all' && u.team !== teamFilter) return false;
      if (q && !`${u.name} ${u.email} ${u.phone} ${u.shortCode}`.toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => Number(!!b.isSuperAdmin) - Number(!!a.isSuperAdmin) || Number(!!b.isAdmin) - Number(!!a.isAdmin));
  }, [db.users, query, teamFilter]);

  if (!perms.isSuperAdmin) {
    return (
      <div className="card empty-state">
        <ShieldCheck size={32} style={{ margin: '0 auto 8px', opacity: 0.5 }} />
        <div>{lang === 'ar' ? 'إدارة الصلاحيات وتعيين الأدمنز للسوبر أدمن فقط' : 'Super Admin only'}</div>
      </div>
    );
  }

  const toggleBoolRole = async (user, key) => {
    setSavingId(user.id);
    try {
      let patch;
      if (key === 'isSuperAdmin') {
        const nextVal = !user.isSuperAdmin;
        if (user.id === currentUser.id && !nextVal) {
          toast(lang === 'ar' ? 'لا يمكنك سحب صلاحية السوبر أدمن من نفسك!' : 'Cannot remove your own Super Admin role', 'error');
          return;
        }
        if (nextVal && !window.confirm(lang === 'ar' ? `متأكد إنك عايز ترقّي ${user.name} إلى سوبر أدمن كامل الصلاحيات؟` : `Promote ${user.name} to Super Admin?`)) {
          return;
        }
        patch = { isSuperAdmin: nextVal, isAdmin: nextVal ? true : user.isAdmin, status: 'approved', isBlocked: false };
      } else if (key === 'isAdmin') {
        patch = { isAdmin: !user.isAdmin };
      } else {
        const roles = { ...(user.adminRoles || {}) };
        roles[key] = !roles[key];
        patch = { adminRoles: roles };
      }
      await updateUserAndSync(user, patch);
      toast(lang === 'ar' ? `تم حفظ صلاحيات ${user.name} في Firebase ✓` : `Saved roles for ${user.name} ✓`, 'success');
    } catch (err) {
      toast(lang === 'ar' ? `تعذر الحفظ: ${err?.message || ''}` : 'Save failed', 'error');
    } finally {
      setSavingId(null);
    }
  };

  const toggleTeamRole = async (user, key, teamId) => {
    setSavingId(user.id);
    try {
      const roles = { ...(user.adminRoles || {}) };
      const set = new Set(roles[key] || []);
      if (set.has(teamId)) set.delete(teamId);
      else set.add(teamId);
      roles[key] = Array.from(set);
      await updateUserAndSync(user, { adminRoles: roles });
      toast(lang === 'ar' ? `تم تحديث صلاحية الفريق لـ ${user.name} ✓` : 'Team role updated ✓', 'success');
    } catch (err) {
      toast(lang === 'ar' ? `تعذر الحفظ: ${err?.message || ''}` : 'Save failed', 'error');
    } finally {
      setSavingId(null);
    }
  };

  const countActiveRoles = (u) => {
    let n = 0;
    if (u.isSuperAdmin) n++;
    if (u.isAdmin) n++;
    const r = u.adminRoles || {};
    if (r.teamAdminTeams?.length) n += r.teamAdminTeams.length;
    if (r.pledgeAdminTeams?.length) n += r.pledgeAdminTeams.length;
    if (r.excuseAdminTeams?.length) n += r.excuseAdminTeams.length;
    if (r.isSchoolAdmin) n++;
    if (r.isStoreAdmin) n++;
    if (r.isDevotionalAdmin) n++;
    if (r.isReportsAdmin) n++;
    return n;
  };

  return (
    <div className="stack">
      <div className="card">
        <div className="row-between" style={{ marginBottom: 12 }}>
          <div>
            <h3 className="card-title">
              <Crown size={20} color="var(--brand-orange)" />
              {lang === 'ar' ? 'إدارة الأدمنز وتوزيع الصلاحيات' : 'Admins & Roles Control'}
            </h3>
            <p className="text-xs soft" style={{ margin: '4px 0 0' }}>
              {lang === 'ar'
                ? 'أنت السوبر أدمن — أي صلاحية تغيّرها هنا بتتحفظ فوراً في Firebase وتتفعل للعضو مباشرة.'
                : 'Super Admin control — changes save directly to Firebase.'}
            </p>
          </div>
          <span className="badge badge-primary">{members.length} {lang === 'ar' ? 'حساب' : 'users'}</span>
        </div>

        <div className="grid grid-2" style={{ gap: 10 }}>
          <div className="row" style={{ flexWrap: 'nowrap', gap: 6 }}>
            <Search size={16} color="var(--text-soft)" />
            <input
              className="input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={lang === 'ar' ? 'ابحث بالاسم أو الإيميل أو التليفون...' : 'Search name, email or phone...'}
            />
          </div>
          <select className="select" value={teamFilter} onChange={(e) => setTeamFilter(e.target.value)}>
            <option value="all">{lang === 'ar' ? 'كل المجموعات' : 'All Groups'}</option>
            {TEAMS.map((t) => <option key={t.id} value={t.id}>{lang === 'ar' ? t.nameAr : t.nameEn}</option>)}
          </select>
        </div>
      </div>

      {members.length === 0 ? (
        <div className="card empty-state text-sm">
          {lang === 'ar'
            ? 'لا يوجد أعضاء مسجّلين حالياً — بمجرد ما أي شخص يسجّل هتظهر بياناته هنا لتعطيه أي صلاحية.'
            : 'No registered users yet.'}
        </div>
      ) : (
        <div className="stack">
          {members.map((u) => {
            const isSaving = savingId === u.id;
            const roleCount = countActiveRoles(u);
            return (
              <div key={u.id} className="card" style={{ opacity: isSaving ? 0.7 : 1 }}>
                <div className="row-between" style={{ marginBottom: 12 }}>
                  <div className="row" style={{ gap: 10 }}>
                    <Avatar name={u.name} src={u.photo} size={44} />
                    <div>
                      <div className="row" style={{ gap: 6 }}>
                        <span className="fw-bold">{u.name}</span>
                        {u.isSuperAdmin && <span className="badge badge-warning">👑 {lang === 'ar' ? 'سوبر أدمن' : 'Super Admin'}</span>}
                        {!u.isSuperAdmin && u.isAdmin && <span className="badge badge-primary">{lang === 'ar' ? 'أدمن عام' : 'General Admin'}</span>}
                        {u.status !== 'approved' && <span className="badge badge-danger">{u.status}</span>}
                      </div>
                      <div className="text-xs soft">{u.email} • {getTeamName(u.team, lang)}</div>
                    </div>
                  </div>
                  <div className="row" style={{ gap: 8 }}>
                    <select
                      className="select"
                      disabled={isSaving}
                      style={{ width: 'auto', padding: '5px 9px', fontSize: '0.8rem' }}
                      value={u.team}
                      onChange={async (e) => {
                        setSavingId(u.id);
                        try {
                          await updateUserAndSync(u, { team: e.target.value });
                          toast(lang === 'ar' ? `تم نقل ${u.name} إلى ${getTeamName(e.target.value, 'ar')} ✓` : 'Team updated ✓', 'success');
                        } finally {
                          setSavingId(null);
                        }
                      }}
                    >
                      {TEAMS.map((t) => (
                        <option key={t.id} value={t.id}>{t.emoji} {lang === 'ar' ? t.nameAr : t.nameEn}</option>
                      ))}
                    </select>
                    <span className="badge badge-info">{roleCount} {lang === 'ar' ? 'صلاحية' : 'roles'}</span>
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => toggleBoolRole(u, 'isSuperAdmin')}
                      className={`btn btn-sm ${u.isSuperAdmin ? 'btn-warning' : 'btn-outline'}`}
                    >
                      <Crown size={13} />
                      {u.isSuperAdmin ? (lang === 'ar' ? 'سوبر أدمن ✓' : 'Super Admin ✓') : (lang === 'ar' ? 'ترقية سوبر أدمن' : 'Make Super')}
                    </button>
                    {u.id !== currentUser.id && (
                      <button
                        type="button"
                        disabled={isSaving}
                        className="btn btn-danger btn-sm"
                        title={lang === 'ar' ? 'حذف العضو نهائياً' : 'Delete user'}
                        onClick={async () => {
                          if (!window.confirm(lang === 'ar' ? `حذف العضو "${u.name}" نهائياً من Firebase؟` : `Delete "${u.name}"?`)) return;
                          setSavingId(u.id);
                          try {
                            await deleteUserAndSync(u.id);
                            toast(lang === 'ar' ? `تم حذف ${u.name}` : 'Deleted', 'info');
                          } catch (err) {
                            toast(lang === 'ar' ? `تعذر الحذف: ${err?.message || ''}` : 'Delete failed', 'error');
                          } finally {
                            setSavingId(null);
                          }
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-2" style={{ gap: 8 }}>
                  {ADMIN_ROLE_DEFS.map((r) => (
                    <div
                      key={r.key}
                      className="row-between"
                      style={{ padding: '8px 12px', borderRadius: 12, background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}
                    >
                      <span className="text-sm fw-bold">{lang === 'ar' ? r.labelAr : r.labelEn}</span>
                      {r.perTeam ? (
                        <div className="row" style={{ gap: 5 }}>
                          {TEAMS.map((t) => {
                            const has = (u.adminRoles?.[r.key] || []).includes(t.id);
                            return (
                              <button
                                key={t.id}
                                type="button"
                                disabled={isSaving}
                                onClick={() => toggleTeamRole(u, r.key, t.id)}
                                className={`chip ${has ? 'active' : ''}`}
                                style={{ padding: '3px 9px', fontSize: '0.74rem' }}
                              >
                                {lang === 'ar' ? t.shortAr : t.shortEn}
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => toggleBoolRole(u, r.key)}
                          className={`chip ${(r.key === 'isAdmin' ? !!u.isAdmin : !!u.adminRoles?.[r.key]) ? 'active' : ''}`}
                          style={{ padding: '4px 12px', fontSize: '0.78rem' }}
                        >
                          {(r.key === 'isAdmin' ? !!u.isAdmin : !!u.adminRoles?.[r.key])
                            ? (lang === 'ar' ? 'مفعّل ✓' : 'ON ✓')
                            : (lang === 'ar' ? 'إعطاء صلاحية' : 'Grant')}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
