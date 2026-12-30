import React, { useState } from 'react';
import { ClipboardList, Plus, Trash2 } from 'lucide-react';
import { TASK_PRESETS } from '../lib/constants';
import { useAuth } from '../context/AuthContext';
import { useThemeLang } from '../context/ThemeLangContext';
import { store } from '../lib/store';
import { Avatar } from './Avatar';

export function MeetingTasks({ meetingId, canManage }) {
  const { db, currentUser, publicMembers, toast } = useAuth();
  const { lang } = useThemeLang();
  const [type, setType] = useState('ball');
  const [note, setNote] = useState('');

  const tasks = (db.meetingTasks || []).filter((t) => t.meetingId === meetingId);
  const memberMap = Object.fromEntries(publicMembers.map((m) => [m.id, m]));

  const addTask = (e) => {
    e.preventDefault();
    const preset = TASK_PRESETS.find((p) => p.id === type) || TASK_PRESETS[0];
    store.update((s) => ({
      ...s,
      meetingTasks: [
        ...(s.meetingTasks || []),
        {
          id: store.uid('mt'),
          meetingId,
          type,
          label: lang === 'ar' ? preset.labelAr : preset.labelEn,
          note: note.trim(),
          claimedBy: ''
        }
      ]
    }));
    setNote('');
    toast(lang === 'ar' ? 'تمت إضافة المهمة' : 'Task added', 'success');
  };

  const toggleClaim = (task) => {
    const mine = task.claimedBy === currentUser.id;
    store.update((s) => ({
      ...s,
      meetingTasks: s.meetingTasks.map((t) =>
        t.id === task.id ? { ...t, claimedBy: mine ? '' : currentUser.id } : t
      )
    }));
    toast(mine ? (lang === 'ar' ? 'تم التراجع عن المهمة' : 'Unclaimed') : (lang === 'ar' ? 'شكراً لتطوعك! 🤚' : 'Task claimed! 🤚'), 'success');
  };

  const removeTask = (id) => {
    store.update((s) => ({ ...s, meetingTasks: s.meetingTasks.filter((t) => t.id !== id) }));
  };

  return (
    <div style={{ marginTop: 12, padding: 12, borderRadius: 14, background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}>
      <div className="row-between" style={{ marginBottom: 8 }}>
        <div className="fw-bold text-sm row" style={{ gap: 6 }}>
          <ClipboardList size={15} color="var(--brand-primary-soft)" />
          {lang === 'ar' ? 'توزيع مهام اليوم' : 'Day Tasks'}
        </div>
      </div>

      {tasks.length === 0 ? (
        <div className="text-xs soft">{lang === 'ar' ? 'لا توجد مهام مضافة لهذا اللقاء بعد' : 'No tasks yet'}</div>
      ) : (
        <div className="stack" style={{ gap: 6 }}>
          {tasks.map((task) => {
            const preset = TASK_PRESETS.find((p) => p.id === task.type);
            const volunteer = task.claimedBy ? memberMap[task.claimedBy] : null;
            const isMine = task.claimedBy === currentUser.id;
            return (
              <div key={task.id} className="row-between" style={{ padding: '7px 10px', borderRadius: 10, background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
                <div>
                  <div className="fw-bold text-sm">{preset?.emoji || '📋'} {task.label}</div>
                  {task.note && <div className="text-xs soft">{task.note}</div>}
                </div>
                <div className="row" style={{ gap: 6 }}>
                  {volunteer ? (
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => (isMine || canManage ? toggleClaim(task) : null)}
                      style={{ background: 'var(--success-bg)', color: 'var(--success)' }}
                    >
                      <Avatar name={volunteer.name} src={volunteer.photo} size={20} />
                      <span>{volunteer.name}</span>
                      {isMine && <span>✕</span>}
                    </button>
                  ) : (
                    <button type="button" className="btn btn-orange btn-sm" onClick={() => toggleClaim(task)}>
                      🤚 {lang === 'ar' ? 'هقوم بيها' : "I'll take it"}
                    </button>
                  )}
                  {canManage && (
                    <button className="btn btn-ghost btn-icon" onClick={() => removeTask(task.id)} style={{ width: 28, height: 28, color: 'var(--danger)' }}>
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {canManage && (
        <form onSubmit={addTask} className="row" style={{ marginTop: 10, gap: 6 }}>
          <select className="select" style={{ width: 'auto', padding: '6px 10px', fontSize: '0.82rem' }} value={type} onChange={(e) => setType(e.target.value)}>
            {TASK_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>{p.emoji} {lang === 'ar' ? p.labelAr : p.labelEn}</option>
            ))}
          </select>
          <input
            className="input"
            style={{ flex: 1, minWidth: 140, padding: '6px 10px', fontSize: '0.82rem' }}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={lang === 'ar' ? 'تفاصيل المهمة (اختياري)' : 'Task note (optional)'}
          />
          <button type="submit" className="btn btn-primary btn-sm">
            <Plus size={14} /> {lang === 'ar' ? 'إضافة' : 'Add'}
          </button>
        </form>
      )}
    </div>
  );
}
