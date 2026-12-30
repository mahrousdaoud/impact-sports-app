import React, { useState } from 'react';
import { Star, Plus, Edit3, Trash2, Phone, Camera, X } from 'lucide-react';
import { deleteDoc, doc, setDoc } from 'firebase/firestore';
import { db as firestoreDb, isFirebaseConfigured } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useThemeLang } from '../context/ThemeLangContext';
import { store } from '../lib/store';
import { TEAMS, getTeamName } from '../lib/constants';
import { compressImageSafe } from '../lib/media';
import { Avatar } from '../components/Avatar';

const EMPTY_FORM = { name: '', role: '', team: 'regala', phone: '', bio: '', photo: '' };

export function Leaders() {
  const { db, perms, toast } = useAuth();
  const { lang } = useThemeLang();
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [compressing, setCompressing] = useState(false);
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setShowModal(true);
  };

  const openEdit = (l) => {
    setEditing(l);
    setForm({
      name: l.name || '',
      role: l.role || '',
      team: l.team || 'regala',
      phone: l.phone || '',
      bio: l.bio || '',
      photo: l.photo || ''
    });
    setShowModal(true);
  };

  const handlePhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCompressing(true);
    try {
      const compressed = await compressImageSafe(file, { maxWidth: 640, maxHeight: 640, quality: 0.74 });
      setForm((p) => ({ ...p, photo: compressed }));
      toast(lang === 'ar' ? 'تم تجهيز وضغط صورة القائد بنجاح ✓' : 'Leader photo ready ✓', 'success');
    } catch {
      toast(lang === 'ar' ? 'تعذر معالجة الصورة، جرّب صورة أخرى' : 'Could not process image', 'error');
    } finally {
      setCompressing(false);
      e.target.value = '';
    }
  };

  const save = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      const id = editing ? editing.id : store.uid('ld');
      const leaderData = {
        id,
        name: form.name.trim(),
        role: form.role.trim(),
        team: form.team,
        phone: form.phone.trim(),
        bio: form.bio.trim(),
        photo: form.photo || ''
      };

      store.update((s) => ({
        ...s,
        leaders: editing
          ? (s.leaders || []).map((x) => (x.id === id ? leaderData : x))
          : [...(s.leaders || []), leaderData]
      }));

      if (isFirebaseConfigured && firestoreDb) {
        await setDoc(doc(firestoreDb, 'leaders', id), leaderData);
      }

      toast(
        editing
          ? (lang === 'ar' ? 'تم تعديل بيانات وصورة القائد ✓' : 'Leader updated ✓')
          : (lang === 'ar' ? 'تمت إضافة القائد وحفظه في Firebase ✓' : 'Leader added ✓'),
        'success'
      );
      setShowModal(false);
    } catch (err) {
      toast(lang === 'ar' ? `تعذر الحفظ: ${err?.message || ''}` : 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm(lang === 'ar' ? 'هل تريد حذف هذا القائد؟' : 'Delete this leader?')) return;
    try {
      store.update((s) => ({ ...s, leaders: (s.leaders || []).filter((x) => x.id !== id) }));
      if (isFirebaseConfigured && firestoreDb) {
        await deleteDoc(doc(firestoreDb, 'leaders', id));
      }
      toast(lang === 'ar' ? 'تم حذف القائد' : 'Leader deleted', 'info');
    } catch (err) {
      toast(lang === 'ar' ? `تعذر الحذف: ${err?.message || ''}` : 'Delete failed', 'error');
    }
  };

  return (
    <div className="stack">
      <div className="card">
        <div className="row-between">
          <div>
            <h2 className="card-title" style={{ fontSize: '1.25rem' }}>
              <Star size={22} color="var(--brand-orange)" />
              {lang === 'ar' ? 'قادة خدمة IMPACT' : 'IMPACT Service Leaders'}
            </h2>
            <p className="muted text-sm" style={{ margin: '4px 0 0' }}>
              {lang === 'ar' ? 'الإضافة والتعديل والحذف للسوبر أدمن فقط' : 'Add/Edit/Delete by Super Admin only'}
            </p>
          </div>
          {perms.isSuperAdmin && (
            <button className="btn btn-primary" onClick={openNew}>
              <Plus size={16} /> {lang === 'ar' ? 'إضافة قائد' : 'Add Leader'}
            </button>
          )}
        </div>
      </div>

      {(db.leaders || []).length === 0 ? (
        <div className="card empty-state text-sm">
          {lang === 'ar' ? 'لم تتم إضافة قادة بعد.' : 'No leaders added yet.'}
        </div>
      ) : (
        <div className="grid grid-3">
          {(db.leaders || []).map((l) => (
            <div key={l.id} className="card stack" style={{ textAlign: 'center', alignItems: 'center', gap: 10 }}>
              <Avatar name={l.name} src={l.photo} size={86} />
              <div>
                <h3 style={{ margin: 0, fontWeight: 900 }}>{l.name}</h3>
                <div className="text-sm" style={{ color: 'var(--brand-primary-soft)', fontWeight: 700 }}>{l.role}</div>
                <span className="badge badge-info" style={{ marginTop: 6 }}>{getTeamName(l.team, lang)}</span>
              </div>
              {l.bio && <p className="text-sm muted" style={{ margin: 0 }}>{l.bio}</p>}
              {l.phone && (
                <a href={`tel:${l.phone}`} className="btn btn-secondary btn-sm">
                  <Phone size={14} /> {l.phone}
                </a>
              )}
              {perms.isSuperAdmin && (
                <div className="row" style={{ gap: 6 }}>
                  <button className="btn btn-outline btn-sm" onClick={() => openEdit(l)}>
                    <Edit3 size={13} /> {lang === 'ar' ? 'تعديل' : 'Edit'}
                  </button>
                  <button className="btn btn-danger btn-sm" onClick={() => remove(l.id)}>
                    <Trash2 size={13} />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal-panel" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <div className="row-between" style={{ marginBottom: 12 }}>
              <h3 className="card-title">{editing ? (lang === 'ar' ? 'تعديل قائد' : 'Edit Leader') : (lang === 'ar' ? 'إضافة قائد' : 'Add Leader')}</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={save} className="stack">
              {/* Photo Upload Preview */}
              <div className="row" style={{ gap: 14, padding: 12, borderRadius: 14, background: 'var(--bg-subtle)' }}>
                <Avatar name={form.name || '?'} src={form.photo} size={68} />
                <div className="stack" style={{ gap: 6, flex: 1 }}>
                  <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer', alignSelf: 'flex-start' }}>
                    <Camera size={15} />
                    {compressing
                      ? (lang === 'ar' ? 'جارٍ الضغط...' : 'Compressing...')
                      : form.photo
                        ? (lang === 'ar' ? 'تغيير الصورة' : 'Change Photo')
                        : (lang === 'ar' ? 'رفع صورة القائد' : 'Upload Photo')}
                    <input type="file" accept="image/*" hidden onChange={handlePhoto} />
                  </label>
                  {form.photo && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ alignSelf: 'flex-start', color: 'var(--danger)', padding: '2px 8px' }}
                      onClick={() => setForm((p) => ({ ...p, photo: '' }))}
                    >
                      {lang === 'ar' ? 'إزالة الصورة' : 'Remove photo'}
                    </button>
                  )}
                  <span className="text-xs soft">
                    {lang === 'ar' ? 'تُضغط تلقائياً وآمنة للآيفون' : 'Auto-compressed & Safari safe'}
                  </span>
                </div>
              </div>

              <input className="input" required placeholder={lang === 'ar' ? 'الاسم' : 'Name'} value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
              <input className="input" required placeholder={lang === 'ar' ? 'الدور / المنصب' : 'Role'} value={form.role} onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))} />
              <select className="select" value={form.team} onChange={(e) => setForm((p) => ({ ...p, team: e.target.value }))}>
                {TEAMS.map((t) => <option key={t.id} value={t.id}>{t.emoji} {lang === 'ar' ? t.nameAr : t.nameEn}</option>)}
              </select>
              <input className="input" placeholder={lang === 'ar' ? 'رقم التليفون' : 'Phone'} value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} />
              <textarea className="textarea" placeholder={lang === 'ar' ? 'نبذة مختصرة' : 'Bio'} value={form.bio} onChange={(e) => setForm((p) => ({ ...p, bio: e.target.value }))} />
              <button type="submit" disabled={compressing || saving} className="btn btn-primary">
                {saving ? (lang === 'ar' ? 'جارٍ الحفظ...' : 'Saving...') : (lang === 'ar' ? 'حفظ' : 'Save')}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
