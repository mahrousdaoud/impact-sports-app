import React, { useState } from 'react';
import {
  X, Award, ShieldBan, StickyNote, Send, Phone,
  MessageCircle, ShieldCheck, Edit3, Trash2, Save
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useThemeLang } from '../context/ThemeLangContext';
import { store } from '../lib/store';
import { deleteUserAndSync, updateUserAndSync } from '../lib/firestoreUsers';
import { TEAMS, ADMIN_ROLE_DEFS, getTeamName, calculateAge } from '../lib/constants';
import { Avatar } from './Avatar';
import { CertificateModal } from './CertificateModal';

export function StudentDetailModal({ member, onClose }) {
  const { db, currentUser, perms, toast } = useAuth();
  const { lang } = useThemeLang();
  const [noteText, setNoteText] = useState('');
  const [showCert, setShowCert] = useState(false);
  const [editingInfo, setEditingInfo] = useState(false);

  const fresh = (db.users || []).find((u) => u.id === member?.id) || member;
  const [editForm, setEditForm] = useState(() => ({
    name: fresh?.name || '',
    team: fresh?.team || 'tota',
    phone: fresh?.phone || '',
    whatsapp: fresh?.whatsapp || fresh?.phone || '',
    dob: fresh?.dob || '',
    area: fresh?.area || '',
    gender: fresh?.gender || 'male',
    school: fresh?.school || '',
    status: fresh?.status || 'approved',
    shortCode: fresh?.shortCode || ''
  }));

  if (!member) return null;
  const points = store.getMemberPoints(fresh.id);
  const notes = (db.followUpNotes || []).filter((n) => n.userId === fresh.id);
  const canFullEdit = perms.isSuperAdmin || perms.isGeneralAdmin;

  const openEdit = () => {
    setEditForm({
      name: fresh.name || '',
      team: fresh.team || 'tota',
      phone: fresh.phone || '',
      whatsapp: fresh.whatsapp || fresh.phone || '',
      dob: fresh.dob || '',
      area: fresh.area || '',
      gender: fresh.gender || 'male',
      school: fresh.school || '',
      status: fresh.status || 'approved',
      shortCode: fresh.shortCode || ''
    });
    setEditingInfo((v) => !v);
  };

  const saveFullEdit = async (e) => {
    e.preventDefault();
    try {
      await updateUserAndSync(fresh, {
        name: editForm.name.trim(),
        team: editForm.team,
        phone: editForm.phone.trim(),
        whatsapp: editForm.whatsapp.trim(),
        dob: editForm.dob,
        area: editForm.area.trim(),
        gender: editForm.gender,
        school: editForm.school.trim(),
        status: editForm.status,
        shortCode: editForm.shortCode.trim(),
        profileComplete: true
      });
      setEditingInfo(false);
      toast(lang === 'ar' ? 'تم حفظ كل تعديلات العضو في Firebase ✓' : 'Member updated ✓', 'success');
    } catch (err) {
      toast(lang === 'ar' ? `تعذر الحفظ: ${err?.message || ''}` : 'Save failed', 'error');
    }
  };

  const handleDeleteUser = async () => {
    if (fresh.id === currentUser.id) {
      toast(lang === 'ar' ? 'لا يمكنك حذف حسابك الحالي!' : 'Cannot delete yourself', 'error');
      return;
    }
    if (
      !window.confirm(
        lang === 'ar'
          ? `هل أنت متأكد من حذف العضو "${fresh.name}" نهائياً من قاعدة البيانات؟`
          : `Permanently delete "${fresh.name}"?`
      )
    ) return;
    try {
      await deleteUserAndSync(fresh.id);
      toast(lang === 'ar' ? `تم حذف ${fresh.name} نهائياً` : 'Member deleted', 'info');
      onClose();
    } catch (err) {
      toast(lang === 'ar' ? `تعذر الحذف: ${err?.message || ''}` : 'Delete failed', 'error');
    }
  };

  const addNote = (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    store.update((s) => ({
      ...s,
      followUpNotes: [
        {
          id: store.uid('fn'),
          userId: fresh.id,
          team: fresh.team,
          authorId: currentUser.id,
          text: noteText.trim(),
          createdAt: new Date().toISOString()
        },
        ...(s.followUpNotes || [])
      ]
    }));
    setNoteText('');
    toast(lang === 'ar' ? 'تم حفظ ملاحظة الافتقاد السرية' : 'Private note saved', 'success');
  };

  const toggleBlock = async () => {
    try {
      await updateUserAndSync(fresh, { isBlocked: !fresh.isBlocked });
      toast(fresh.isBlocked ? (lang === 'ar' ? 'تم فك البلوك' : 'Unblocked') : (lang === 'ar' ? 'تم عمل بلوك للعضو' : 'Blocked'), 'info');
    } catch (err) {
      toast(lang === 'ar' ? `تعذر الحفظ: ${err?.message || ''}` : 'Save failed', 'error');
    }
  };

  const toggleBoolRole = async (key) => {
    try {
      const patch =
        key === 'isSuperAdmin'
          ? { isSuperAdmin: !fresh.isSuperAdmin, isAdmin: !fresh.isSuperAdmin ? true : fresh.isAdmin, status: 'approved', isBlocked: false }
          : key === 'isAdmin'
            ? { isAdmin: !fresh.isAdmin }
            : { adminRoles: { ...(fresh.adminRoles || {}), [key]: !fresh.adminRoles?.[key] } };
      await updateUserAndSync(fresh, patch);
      toast(lang === 'ar' ? 'تم حفظ الصلاحية في Firebase ✓' : 'Role saved ✓', 'success');
    } catch (err) {
      toast(lang === 'ar' ? `تعذر الحفظ: ${err?.message || ''}` : 'Save failed', 'error');
    }
  };

  const toggleTeamRole = async (key, teamId) => {
    try {
      const roles = { ...(fresh.adminRoles || {}) };
      const set = new Set(roles[key] || []);
      if (set.has(teamId)) set.delete(teamId);
      else set.add(teamId);
      roles[key] = Array.from(set);
      await updateUserAndSync(fresh, { adminRoles: roles });
      toast(lang === 'ar' ? 'تم تحديث صلاحية الفريق في Firebase ✓' : 'Team role updated ✓', 'success');
    } catch (err) {
      toast(lang === 'ar' ? `تعذر الحفظ: ${err?.message || ''}` : 'Save failed', 'error');
    }
  };

  const waNum = (fresh.whatsapp || fresh.phone || '').replace(/[^0-9]/g, '');
  const waHref = waNum ? `https://wa.me/${waNum.startsWith('0') ? '2' + waNum : waNum}` : '#';

  return (
    <>
      <div className="modal-backdrop" onClick={onClose}>
        <div className="modal-panel modal-lg" onClick={(e) => e.stopPropagation()}>
          <div className="row-between" style={{ marginBottom: 14 }}>
            <div className="row" style={{ gap: 12 }}>
              <Avatar name={fresh.name} src={fresh.photo} size={56} />
              <div>
                <h3 style={{ margin: 0, fontWeight: 900 }}>{fresh.name}</h3>
                <div className="text-xs soft">
                  {getTeamName(fresh.team, lang)} • {fresh.shortCode} • {points} {lang === 'ar' ? 'نقطة' : 'pts'}
                </div>
              </div>
            </div>
            <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
          </div>

          <div className="row" style={{ gap: 8, marginBottom: 14 }}>
            <button className="btn btn-orange btn-sm" onClick={() => setShowCert(true)}>
              <Award size={15} /> {lang === 'ar' ? '🏅 شهادة تقدير PNG' : '🏅 Certificate PNG'}
            </button>
            {canFullEdit && (
              <button className="btn btn-primary btn-sm" onClick={openEdit}>
                <Edit3 size={15} /> {editingInfo ? (lang === 'ar' ? 'إغلاق التعديل' : 'Close Edit') : (lang === 'ar' ? 'تعديل كل البيانات والمجموعة' : 'Edit All Data')}
              </button>
            )}
            {canFullEdit && fresh.id !== currentUser.id && (
              <button className={`btn btn-sm ${fresh.isBlocked ? 'btn-success' : 'btn-warning'}`} onClick={toggleBlock}>
                <ShieldBan size={15} />
                {fresh.isBlocked ? (lang === 'ar' ? 'فك البلوك' : 'Unblock') : (lang === 'ar' ? 'بلوك' : 'Block')}
              </button>
            )}
            {perms.isSuperAdmin && fresh.id !== currentUser.id && (
              <button className="btn btn-danger btn-sm" onClick={handleDeleteUser}>
                <Trash2 size={15} /> {lang === 'ar' ? 'حذف العضو نهائياً' : 'Delete User'}
              </button>
            )}
          </div>

          {editingInfo && canFullEdit ? (
            <form onSubmit={saveFullEdit} className="card" style={{ background: 'var(--bg-subtle)', marginBottom: 14 }}>
              <div className="grid grid-2" style={{ gap: 10 }}>
                <div className="field">
                  <label>{lang === 'ar' ? 'الاسم الكامل' : 'Full Name'}</label>
                  <input className="input" required value={editForm.name} onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))} />
                </div>
                <div className="field">
                  <label>{lang === 'ar' ? 'المجموعة' : 'Group'}</label>
                  <select className="select" value={editForm.team} onChange={(e) => setEditForm((p) => ({ ...p, team: e.target.value }))}>
                    {TEAMS.map((t) => <option key={t.id} value={t.id}>{t.emoji} {lang === 'ar' ? t.nameAr : t.nameEn}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label>{lang === 'ar' ? 'رقم التليفون' : 'Phone'}</label>
                  <input className="input" value={editForm.phone} onChange={(e) => setEditForm((p) => ({ ...p, phone: e.target.value }))} />
                </div>
                <div className="field">
                  <label>{lang === 'ar' ? 'رقم الواتساب' : 'WhatsApp'}</label>
                  <input className="input" value={editForm.whatsapp} onChange={(e) => setEditForm((p) => ({ ...p, whatsapp: e.target.value }))} />
                </div>
                <div className="field">
                  <label>{lang === 'ar' ? 'تاريخ الميلاد' : 'DOB'}</label>
                  <input type="date" className="input" value={editForm.dob} onChange={(e) => setEditForm((p) => ({ ...p, dob: e.target.value }))} />
                </div>
                <div className="field">
                  <label>{lang === 'ar' ? 'المنطقة' : 'Area'}</label>
                  <input className="input" value={editForm.area} onChange={(e) => setEditForm((p) => ({ ...p, area: e.target.value }))} />
                </div>
                <div className="field">
                  <label>{lang === 'ar' ? 'النوع' : 'Gender'}</label>
                  <select className="select" value={editForm.gender} onChange={(e) => setEditForm((p) => ({ ...p, gender: e.target.value }))}>
                    <option value="male">{lang === 'ar' ? 'ذكر' : 'Male'}</option>
                    <option value="female">{lang === 'ar' ? 'أنثى' : 'Female'}</option>
                  </select>
                </div>
                <div className="field">
                  <label>{lang === 'ar' ? 'حالة الحساب' : 'Status'}</label>
                  <select className="select" value={editForm.status} onChange={(e) => setEditForm((p) => ({ ...p, status: e.target.value }))}>
                    <option value="approved">{lang === 'ar' ? 'مقبول / نشط' : 'Approved'}</option>
                    <option value="pending">{lang === 'ar' ? 'قيد المراجعة' : 'Pending'}</option>
                    <option value="rejected">{lang === 'ar' ? 'مرفوض' : 'Rejected'}</option>
                  </select>
                </div>
                <div className="field">
                  <label>{lang === 'ar' ? 'المدرسة / الفرع' : 'School'}</label>
                  <input className="input" value={editForm.school} onChange={(e) => setEditForm((p) => ({ ...p, school: e.target.value }))} />
                </div>
                <div className="field">
                  <label>{lang === 'ar' ? 'الكود القصير' : 'Short Code'}</label>
                  <input className="input" value={editForm.shortCode} onChange={(e) => setEditForm((p) => ({ ...p, shortCode: e.target.value }))} />
                </div>
              </div>
              <div className="row" style={{ justifyContent: 'flex-end', marginTop: 12 }}>
                <button type="submit" className="btn btn-success btn-sm">
                  <Save size={15} /> {lang === 'ar' ? 'حفظ كل التعديلات' : 'Save Changes'}
                </button>
              </div>
            </form>
          ) : (
            <div className="grid grid-2" style={{ gap: 10, marginBottom: 14 }}>
              <div style={{ padding: 12, borderRadius: 12, background: 'var(--bg-subtle)' }}>
                <div className="text-xs soft">{lang === 'ar' ? 'الهاتف والواتساب' : 'Phone / WhatsApp'}</div>
                <div className="fw-bold text-sm">{fresh.phone || '-'}</div>
                {fresh.phone && (
                  <div className="row" style={{ gap: 6, marginTop: 6 }}>
                    <a href={`tel:${fresh.phone}`} className="btn btn-secondary btn-sm"><Phone size={13} /> {lang === 'ar' ? 'اتصال' : 'Call'}</a>
                    <a href={waHref} target="_blank" rel="noreferrer" className="btn btn-success btn-sm"><MessageCircle size={13} /> WhatsApp</a>
                  </div>
                )}
              </div>
              <div style={{ padding: 12, borderRadius: 12, background: 'var(--bg-subtle)' }}>
                <div className="text-xs soft">{lang === 'ar' ? 'بيانات العضو' : 'Details'}</div>
                <div className="text-sm">{lang === 'ar' ? 'المنطقة:' : 'Area:'} <strong>{fresh.area || '-'}</strong></div>
                <div className="text-sm">{lang === 'ar' ? 'العمر:' : 'Age:'} <strong>{calculateAge(fresh.dob) || '-'}</strong></div>
                <div className="text-sm">{lang === 'ar' ? 'المدرسة:' : 'School:'} <strong>{fresh.school || '-'}</strong></div>
              </div>
            </div>
          )}

          {/* Admin Role Assignment (Super Admin only) */}
          {perms.isSuperAdmin && (
            <div style={{ padding: 12, borderRadius: 14, background: 'var(--bg-subtle)', border: '1px solid var(--border)', marginBottom: 14 }}>
              <div className="fw-bold text-sm row" style={{ gap: 6, marginBottom: 10 }}>
                <ShieldCheck size={16} color="var(--brand-primary-soft)" />
                {lang === 'ar' ? 'تخصيص صلاحيات الإدارة' : 'Assign Admin Roles'}
              </div>
              <div className="stack" style={{ gap: 8 }}>
                {ADMIN_ROLE_DEFS.map((r) => (
                  <div key={r.key} className="row-between" style={{ padding: '6px 10px', borderRadius: 10, background: 'var(--bg-elevated)' }}>
                    <span className="text-sm fw-bold">{lang === 'ar' ? r.labelAr : r.labelEn}</span>
                    {r.perTeam ? (
                      <div className="row" style={{ gap: 6 }}>
                        {TEAMS.map((t) => {
                          const has = (fresh.adminRoles?.[r.key] || []).includes(t.id);
                          return (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => toggleTeamRole(r.key, t.id)}
                              className={`chip ${has ? 'active' : ''}`}
                              style={{ padding: '3px 9px', fontSize: '0.75rem' }}
                            >
                              {lang === 'ar' ? t.shortAr : t.shortEn}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <input
                        type="checkbox"
                        checked={r.key === 'isAdmin' ? !!fresh.isAdmin : !!fresh.adminRoles?.[r.key]}
                        onChange={() => toggleBoolRole(r.key)}
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Secret Leader Follow-up Notes */}
          <div style={{ padding: 12, borderRadius: 14, background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}>
            <div className="fw-bold text-sm row" style={{ gap: 6, marginBottom: 8 }}>
              <StickyNote size={16} color="var(--brand-orange)" />
              {lang === 'ar' ? 'ملاحظات افتقاد سرية للقادة فقط' : 'Confidential Follow-up Notes (Leaders Only)'}
            </div>
            <form onSubmit={addNote} className="row" style={{ marginBottom: 10, flexWrap: 'nowrap' }}>
              <input
                className="input"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder={lang === 'ar' ? 'اكتب ملاحظة افتقاد سرية...' : 'Write private note...'}
              />
              <button type="submit" className="btn btn-primary btn-sm"><Send size={14} /></button>
            </form>
            <div className="stack" style={{ gap: 6 }}>
              {notes.length === 0 ? (
                <div className="text-xs soft">{lang === 'ar' ? 'لا توجد ملاحظات بعد' : 'No notes yet'}</div>
              ) : (
                notes.map((n) => (
                  <div key={n.id} style={{ padding: 9, borderRadius: 10, background: 'var(--bg-elevated)', fontSize: '0.84rem' }}>
                    <div>{n.text}</div>
                    <div className="text-xs soft" style={{ marginTop: 3 }}>
                      {new Date(n.createdAt).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US')}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
      {showCert && <CertificateModal member={fresh} points={points} onClose={() => setShowCert(false)} />}
    </>
  );
}
