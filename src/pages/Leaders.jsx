import React, { useState } from 'react';
import { Star, Plus, Edit3, Trash2, Phone, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useThemeLang } from '../context/ThemeLangContext';
import { store } from '../lib/store';
import { TEAMS, getTeamName } from '../lib/constants';
import { Avatar } from '../components/Avatar';

export function Leaders() {
  const { db, perms, toast } = useAuth();
  const { lang } = useThemeLang();
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', role: '', team: 'regala', phone: '', bio: '' });

  const openNew = () => {
    setEditing(null);
    setForm({ name: '', role: '', team: 'regala', phone: '', bio: '' });
    setShowModal(true);
  };

  const openEdit = (l) => {
    setEditing(l);
    setForm({ name: l.name, role: l.role, team: l.team, phone: l.phone || '', bio: l.bio || '' });
    setShowModal(true);
  };

  const save = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    if (editing) {
      store.update((s) => ({
        ...s,
        leaders: s.leaders.map((x) => (x.id === editing.id ? { ...x, ...form } : x))
      }));
      toast(lang === 'ar' ? 'تم تعديل القائد' : 'Leader updated', 'success');
    } else {
      store.update((s) => ({
        ...s,
        leaders: [...(s.leaders || []), { id: store.uid('ld'), ...form, photo: '' }]
      }));
      toast(lang === 'ar' ? 'تمت إضافة القائد' : 'Leader added', 'success');
    }
    setShowModal(false);
  };

  const remove = (id) => {
    store.update((s) => ({ ...s, leaders: s.leaders.filter((x) => x.id !== id) }));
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

      <div className="grid grid-3">
        {(db.leaders || []).map((l) => (
          <div key={l.id} className="card stack" style={{ textAlign: 'center', alignItems: 'center', gap: 10 }}>
            <Avatar name={l.name} src={l.photo} size={74} />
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

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal-panel" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <div className="row-between" style={{ marginBottom: 12 }}>
              <h3 className="card-title">{editing ? (lang === 'ar' ? 'تعديل قائد' : 'Edit Leader') : (lang === 'ar' ? 'إضافة قائد' : 'Add Leader')}</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={save} className="stack">
              <input className="input" required placeholder={lang === 'ar' ? 'الاسم' : 'Name'} value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
              <input className="input" required placeholder={lang === 'ar' ? 'الدور / المنصب' : 'Role'} value={form.role} onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))} />
              <select className="select" value={form.team} onChange={(e) => setForm((p) => ({ ...p, team: e.target.value }))}>
                {TEAMS.map((t) => <option key={t.id} value={t.id}>{lang === 'ar' ? t.nameAr : t.nameEn}</option>)}
              </select>
              <input className="input" placeholder={lang === 'ar' ? 'رقم التليفون' : 'Phone'} value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} />
              <textarea className="textarea" placeholder={lang === 'ar' ? 'نبذة مختصرة' : 'Bio'} value={form.bio} onChange={(e) => setForm((p) => ({ ...p, bio: e.target.value }))} />
              <button type="submit" className="btn btn-primary">{lang === 'ar' ? 'حفظ' : 'Save'}</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
