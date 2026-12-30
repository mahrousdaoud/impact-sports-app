import React, { useState } from 'react';
import { GraduationCap, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useThemeLang } from '../../context/ThemeLangContext';
import { store } from '../../lib/store';

export function AdminSchools() {
  const { db, toast } = useAuth();
  const { lang } = useThemeLang();
  const [form, setForm] = useState({ name: '', area: '', startDate: '2026-09-05', contact: '' });

  const add = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    store.update((s) => ({
      ...s,
      schools: [...(s.schools || []), { id: store.uid('sch'), ...form, name: form.name.trim() }]
    }));
    setForm({ name: '', area: '', startDate: '2026-09-05', contact: '' });
    toast(lang === 'ar' ? 'تمت إضافة المدرسة بنجاح' : 'School added!', 'success');
  };

  return (
    <div className="stack">
      <div className="card">
        <h3 className="card-title" style={{ marginBottom: 12 }}>
          <GraduationCap size={19} color="var(--brand-primary-soft)" />
          {lang === 'ar' ? 'إدارة المدارس والفروع' : 'Schools & Branches'}
        </h3>
        <form onSubmit={add} className="grid grid-4" style={{ gap: 10 }}>
          <input className="input" required placeholder={lang === 'ar' ? 'اسم المدرسة / الفرع' : 'School name'} value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
          <input className="input" placeholder={lang === 'ar' ? 'المنطقة' : 'Area'} value={form.area} onChange={(e) => setForm((p) => ({ ...p, area: e.target.value }))} />
          <input type="date" className="input" value={form.startDate} onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))} />
          <button type="submit" className="btn btn-primary">
            <Plus size={15} /> {lang === 'ar' ? 'إضافة مدرسة' : 'Add School'}
          </button>
        </form>
      </div>

      <div className="grid grid-2">
        {(db.schools || []).map((s) => (
          <div key={s.id} className="card row-between">
            <div>
              <div className="fw-bold">{s.name}</div>
              <div className="text-xs soft">{s.area} • {lang === 'ar' ? 'البداية:' : 'Start:'} {s.startDate}</div>
            </div>
            <button
              className="btn btn-ghost btn-icon"
              style={{ color: 'var(--danger)' }}
              onClick={() => store.update((st) => ({ ...st, schools: st.schools.filter((x) => x.id !== s.id) }))}
            >
              <Trash2 size={15} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
