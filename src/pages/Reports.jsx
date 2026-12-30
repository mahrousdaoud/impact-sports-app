import React, { useState } from 'react';
import { FileText, Plus, Download, ExternalLink, Trash2, Upload, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useThemeLang } from '../context/ThemeLangContext';
import { store } from '../lib/store';
import { fileToSafeDataUrl } from '../lib/media';
import { MentionInput } from '../components/MentionInput';
import { MentionText } from '../components/MentionText';

export function Reports() {
  const { db, currentUser, perms, toast } = useAuth();
  const { lang } = useThemeLang();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ title: '', summary: '', type: 'text', url: '', fileData: '', fileName: '' });

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToSafeDataUrl(file);
      setForm((p) => ({ ...p, fileData: dataUrl, fileName: file.name, type: file.type.startsWith('image/') ? 'image' : 'file' }));
      toast(lang === 'ar' ? 'تم إرفاق الملف بنجاح' : 'File attached!', 'success');
    } catch (err) {
      if (err.code === 'FILE_TOO_LARGE') {
        toast(lang === 'ar' ? 'الملف أكبر من 650KB — ارفعه على Google Drive وضع الرابط' : 'File > 650KB — use Google Drive link', 'error');
      } else {
        toast(lang === 'ar' ? 'تعذر قراءة الملف' : 'File error', 'error');
      }
    }
  };

  const addReport = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    store.update((s) => ({
      ...s,
      reports: [
        { id: store.uid('rep'), ...form, authorId: currentUser.id, createdAt: new Date().toISOString() },
        ...(s.reports || [])
      ]
    }));
    setForm({ title: '', summary: '', type: 'text', url: '', fileData: '', fileName: '' });
    setShowAdd(false);
    toast(lang === 'ar' ? 'تم نشر التقرير بنجاح' : 'Report published!', 'success');
  };

  return (
    <div className="stack">
      <div className="card">
        <div className="row-between">
          <div>
            <h2 className="card-title" style={{ fontSize: '1.25rem' }}>
              <FileText size={22} color="var(--brand-primary-soft)" />
              {lang === 'ar' ? 'التقارير والملفات' : 'Reports & Files'}
            </h2>
            <p className="muted text-sm" style={{ margin: '4px 0 0' }}>
              {lang === 'ar'
                ? 'Word / PDF / Excel / صور / نصوص / روابط خارجية (بصلاحية أدمن التقارير والسوبر أدمن)'
                : 'Documents, images, notes & external links (Reports Admin / Super Admin)'}
            </p>
          </div>
          {perms.isReportsAdmin && (
            <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
              <Plus size={16} /> {lang === 'ar' ? 'إضافة تقرير' : 'Add Report'}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-2">
        {(db.reports || []).map((r) => (
          <div key={r.id} className="card stack" style={{ gap: 10 }}>
            <div className="row-between">
              <span className="badge badge-info">{r.fileName || (r.url ? 'رابط خارجي' : 'تقرير')}</span>
              {perms.isReportsAdmin && (
                <button
                  className="btn btn-ghost btn-icon"
                  style={{ color: 'var(--danger)' }}
                  onClick={() => store.update((s) => ({ ...s, reports: s.reports.filter((x) => x.id !== r.id) }))}
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
            <h3 style={{ margin: 0, fontWeight: 900 }}>{r.title}</h3>
            {r.summary && <div className="text-sm muted"><MentionText text={r.summary} /></div>}
            {r.type === 'image' && r.fileData && (
              <img src={r.fileData} alt={r.title} style={{ borderRadius: 12, maxHeight: 240, objectFit: 'cover' }} />
            )}
            <div className="row" style={{ gap: 8 }}>
              {r.fileData && (
                <a href={r.fileData} download={r.fileName || r.title} className="btn btn-secondary btn-sm">
                  <Download size={14} /> {r.fileName || (lang === 'ar' ? 'تحميل الملف' : 'Download')}
                </a>
              )}
              {r.url && (
                <a href={r.url} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">
                  <ExternalLink size={14} /> {lang === 'ar' ? 'فتح الرابط' : 'Open Link'}
                </a>
              )}
            </div>
          </div>
        ))}
      </div>

      {showAdd && (
        <div className="modal-backdrop" onClick={() => setShowAdd(false)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="row-between" style={{ marginBottom: 12 }}>
              <h3 className="card-title">{lang === 'ar' ? 'رفع تقرير جديد' : 'Upload Report'}</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowAdd(false)}><X size={18} /></button>
            </div>
            <form onSubmit={addReport} className="stack">
              <input className="input" required placeholder={lang === 'ar' ? 'عنوان التقرير' : 'Title'} value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} />
              <MentionInput rows={4} value={form.summary} onChange={(val) => setForm((p) => ({ ...p, summary: val }))} placeholder={lang === 'ar' ? 'ملخص أو نص التقرير (يدعم @ و #)' : 'Summary / notes'} />
              <input className="input" placeholder={lang === 'ar' ? 'رابط خارجي (Google Drive / PDF)' : 'External URL (optional)'} value={form.url} onChange={(e) => setForm((p) => ({ ...p, url: e.target.value }))} />
              <label className="btn btn-secondary" style={{ cursor: 'pointer' }}>
                <Upload size={15} />
                {form.fileName || (lang === 'ar' ? 'رفع ملف (Word/PDF/Excel/صورة ≤650KB)' : 'Upload file ≤650KB')}
                <input type="file" hidden onChange={handleFile} />
              </label>
              <button type="submit" className="btn btn-primary">{lang === 'ar' ? 'نشر التقرير' : 'Publish Report'}</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
