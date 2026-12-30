import React, { useState } from 'react';
import { Dumbbell, DownloadCloud, Plus, Trash2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useThemeLang } from '../context/ThemeLangContext';
import { store } from '../lib/store';
import { DRILL_CATEGORIES } from '../lib/constants';
import { PRESET_DRILLS, getDrillCategoryMeta } from '../data/presetDrills';

export function DrillsLibrary() {
  const { db, perms, toast } = useAuth();
  const { lang } = useThemeLang();
  const [cat, setCat] = useState('all');
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ title: '', category: 'icebreaker', duration: '', players: '', equipment: '', objective: '', steps: '', spiritualLesson: '' });

  const drills = (db.drills || []).filter((d) => cat === 'all' || d.category === cat);

  const loadPresets = () => {
    store.update((s) => {
      const existingIds = new Set((s.drills || []).map((x) => x.id));
      const toAdd = PRESET_DRILLS.filter((p) => !existingIds.has(p.id));
      return { ...s, drills: [...(s.drills || []), ...toAdd] };
    });
    toast(lang === 'ar' ? 'تم تحميل الـ 6 ألعاب الجاهزة بنجاح! ⚽' : 'Loaded 6 ready drills!', 'success');
  };

  const addDrill = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    store.update((s) => ({ ...s, drills: [{ id: store.uid('drill'), ...form }, ...(s.drills || [])] }));
    setForm({ title: '', category: 'icebreaker', duration: '', players: '', equipment: '', objective: '', steps: '', spiritualLesson: '' });
    setShowAdd(false);
    toast(lang === 'ar' ? 'تمت إضافة اللعبة' : 'Drill added!', 'success');
  };

  const delDrill = (id) => {
    store.update((s) => ({ ...s, drills: s.drills.filter((d) => d.id !== id) }));
  };

  return (
    <div className="stack">
      <div className="card">
        <div className="row-between">
          <div>
            <h2 className="card-title" style={{ fontSize: '1.25rem' }}>
              <Dumbbell size={22} color="var(--brand-cyan)" />
              {lang === 'ar' ? 'مكتبة الألعاب والتدريبات' : 'Games & Drills Library'}
            </h2>
            <p className="muted text-sm" style={{ margin: '4px 0 0' }}>
              {lang === 'ar' ? 'كسر جليد، إحماء، جماعية، كورة، طايرة، لعبة + درس روحي' : 'Icebreakers, warm-ups, team games, sports & devotionals'}
            </p>
          </div>
          <div className="row" style={{ gap: 8 }}>
            <button className="btn btn-orange btn-sm" onClick={loadPresets}>
              <DownloadCloud size={15} />
              {lang === 'ar' ? 'تحميل 6 ألعاب جاهزة' : 'Load 6 Ready Drills'}
            </button>
            {perms.hasAnyAdminAccess && (
              <button className="btn btn-primary btn-sm" onClick={() => setShowAdd(true)}>
                <Plus size={15} /> {lang === 'ar' ? 'إضافة لعبة' : 'Add Drill'}
              </button>
            )}
          </div>
        </div>

        <div className="chip-bar" style={{ marginTop: 14 }}>
          <button className={`chip ${cat === 'all' ? 'active' : ''}`} onClick={() => setCat('all')}>
            {lang === 'ar' ? 'الكل' : 'All'}
          </button>
          {DRILL_CATEGORIES.map((c) => (
            <button key={c.id} className={`chip ${cat === c.id ? 'active' : ''}`} onClick={() => setCat(c.id)}>
              {c.emoji} {lang === 'ar' ? c.labelAr : c.labelEn}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-2">
        {drills.map((d) => {
          const meta = getDrillCategoryMeta(d.category);
          return (
            <div key={d.id} className="card">
              <div className="row-between" style={{ marginBottom: 8 }}>
                <span className="badge badge-primary">{meta.emoji} {lang === 'ar' ? meta.labelAr : meta.labelEn}</span>
                <div className="row" style={{ gap: 6 }}>
                  {d.duration && <span className="badge badge-info">{d.duration}</span>}
                  {perms.isGeneralAdmin && (
                    <button className="btn btn-ghost btn-icon" onClick={() => delDrill(d.id)} style={{ color: 'var(--danger)' }}>
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
              <h3 style={{ margin: '0 0 6px', fontWeight: 900 }}>{d.title}</h3>
              {d.players && <div className="text-xs soft" style={{ marginBottom: 6 }}>👥 {d.players} • 🧰 {d.equipment}</div>}
              {d.objective && <p className="text-sm" style={{ margin: '0 0 6px' }}><strong>{lang === 'ar' ? 'الهدف:' : 'Goal:'}</strong> {d.objective}</p>}
              {d.steps && <p className="text-sm muted" style={{ margin: '0 0 10px' }}>{d.steps}</p>}
              {d.spiritualLesson && (
                <div className="devotional-verse" style={{ fontSize: '0.84rem' }}>
                  📖 <strong>{lang === 'ar' ? 'الدرس الروحي:' : 'Spiritual Lesson:'}</strong> {d.spiritualLesson}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {showAdd && (
        <div className="modal-backdrop" onClick={() => setShowAdd(false)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="row-between" style={{ marginBottom: 12 }}>
              <h3 className="card-title">{lang === 'ar' ? 'إضافة لعبة / تدريب' : 'Add Drill'}</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowAdd(false)}><X size={18} /></button>
            </div>
            <form onSubmit={addDrill} className="stack">
              <input className="input" required placeholder={lang === 'ar' ? 'اسم اللعبة' : 'Title'} value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} />
              <div className="grid grid-2">
                <select className="select" value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}>
                  {DRILL_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.emoji} {lang === 'ar' ? c.labelAr : c.labelEn}</option>)}
                </select>
                <input className="input" placeholder={lang === 'ar' ? 'المدة (مثال: 15 دقيقة)' : 'Duration'} value={form.duration} onChange={(e) => setForm((p) => ({ ...p, duration: e.target.value }))} />
                <input className="input" placeholder={lang === 'ar' ? 'عدد اللاعبين' : 'Players'} value={form.players} onChange={(e) => setForm((p) => ({ ...p, players: e.target.value }))} />
                <input className="input" placeholder={lang === 'ar' ? 'الأدوات المطلوبة' : 'Equipment'} value={form.equipment} onChange={(e) => setForm((p) => ({ ...p, equipment: e.target.value }))} />
              </div>
              <textarea className="textarea" placeholder={lang === 'ar' ? 'الخطوات' : 'Steps'} value={form.steps} onChange={(e) => setForm((p) => ({ ...p, steps: e.target.value }))} />
              <input className="input" placeholder={lang === 'ar' ? 'الدرس الروحي (اختياري)' : 'Spiritual lesson'} value={form.spiritualLesson} onChange={(e) => setForm((p) => ({ ...p, spiritualLesson: e.target.value }))} />
              <button type="submit" className="btn btn-primary">{lang === 'ar' ? 'حفظ' : 'Save'}</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
