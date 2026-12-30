import React, { useState } from 'react';
import { Trophy, Plus, Award, Trash2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useThemeLang } from '../context/ThemeLangContext';
import { store } from '../lib/store';

function computeStandings(tournament) {
  const table = {};
  const ensure = (name) => {
    if (!table[name]) table[name] = { name, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, pts: 0 };
  };
  (tournament.teams || []).forEach(ensure);
  (tournament.matches || []).forEach((m) => {
    if (m.status !== 'finished' || m.scoreA === null || m.scoreB === null) return;
    const a = Number(m.scoreA);
    const b = Number(m.scoreB);
    ensure(m.teamA); ensure(m.teamB);
    table[m.teamA].played++; table[m.teamB].played++;
    table[m.teamA].gf += a; table[m.teamA].ga += b;
    table[m.teamB].gf += b; table[m.teamB].ga += a;
    if (a > b) { table[m.teamA].won++; table[m.teamA].pts += 3; table[m.teamB].lost++; }
    else if (b > a) { table[m.teamB].won++; table[m.teamB].pts += 3; table[m.teamA].lost++; }
    else { table[m.teamA].drawn++; table[m.teamB].drawn++; table[m.teamA].pts++; table[m.teamB].pts++; }
  });
  return Object.values(table).sort((x, y) => y.pts - x.pts || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf);
}

export function Tournaments() {
  const { db, perms, toast } = useAuth();
  const { lang } = useThemeLang();
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({ name: '', sport: 'كرة قدم خماسي', season: '2026', sportsmanshipWinner: '' });

  const createTournament = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const t = {
      id: store.uid('tr'),
      ...form,
      teams: ['مجموعة توتا', 'مجموعة مشمش', 'مجموعة الرجاله'],
      matches: []
    };
    store.update((s) => ({ ...s, tournaments: [t, ...(s.tournaments || [])] }));
    setForm({ name: '', sport: 'كرة قدم خماسي', season: '2026', sportsmanshipWinner: '' });
    setShowNew(false);
    toast(lang === 'ar' ? 'تم إنشاء البطولة!' : 'Tournament created!', 'success');
  };

  const addMatch = (tId) => {
    const teamA = window.prompt(lang === 'ar' ? 'اسم الفريق الأول:' : 'Team A:', 'مجموعة الرجاله');
    const teamB = window.prompt(lang === 'ar' ? 'اسم الفريق الثاني:' : 'Team B:', 'مجموعة توتا');
    if (!teamA || !teamB) return;
    const scoreAStr = window.prompt(lang === 'ar' ? 'أهداف الفريق الأول (اتركها فارغة لو قادمة):' : 'Score A (blank if upcoming):', '');
    const scoreBStr = window.prompt(lang === 'ar' ? 'أهداف الفريق الثاني:' : 'Score B:', '');
    const finished = scoreAStr !== '' && scoreBStr !== '';
    const match = {
      id: store.uid('match'),
      teamA: teamA.trim(),
      teamB: teamB.trim(),
      scoreA: finished ? Number(scoreAStr) : null,
      scoreB: finished ? Number(scoreBStr) : null,
      status: finished ? 'finished' : 'upcoming',
      date: new Date().toISOString().slice(0, 10)
    };
    store.update((s) => ({
      ...s,
      tournaments: s.tournaments.map((t) => (t.id === tId ? { ...t, matches: [...(t.matches || []), match] } : t))
    }));
  };

  const deleteTournament = (id) => {
    store.update((s) => ({ ...s, tournaments: s.tournaments.filter((t) => t.id !== id) }));
  };

  const setSportsmanship = (tId, winner) => {
    store.update((s) => ({
      ...s,
      tournaments: s.tournaments.map((t) => (t.id === tId ? { ...t, sportsmanshipWinner: winner } : t))
    }));
  };

  return (
    <div className="stack">
      <div className="card">
        <div className="row-between">
          <div>
            <h2 className="card-title" style={{ fontSize: '1.25rem' }}>
              <Trophy size={22} color="var(--brand-orange)" />
              {lang === 'ar' ? 'البطولات والدوري والمباريات' : 'Tournaments & League Standings'}
            </h2>
            <p className="muted text-sm" style={{ margin: '4px 0 0' }}>
              {lang === 'ar' ? 'جدول ترتيب تلقائي + جائزة الروح الرياضية 🤝' : 'Auto standings + Sportsmanship Award 🤝'}
            </p>
          </div>
          {perms.isGeneralAdmin && (
            <button className="btn btn-primary" onClick={() => setShowNew(true)}>
              <Plus size={16} /> {lang === 'ar' ? 'بطولة جديدة' : 'New Tournament'}
            </button>
          )}
        </div>
      </div>

      {(db.tournaments || []).map((t) => {
        const standings = computeStandings(t);
        return (
          <div key={t.id} className="card stack">
            <div className="row-between">
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 900 }}>{t.name}</h3>
                <div className="text-xs soft">{t.sport} • {t.season}</div>
              </div>
              <div className="row" style={{ gap: 8 }}>
                {t.sportsmanshipWinner && (
                  <span className="badge badge-warning" style={{ padding: '6px 12px' }}>
                    <Award size={14} /> 🤝 {lang === 'ar' ? 'الروح الرياضية:' : 'Fair Play:'} {t.sportsmanshipWinner}
                  </span>
                )}
                {perms.isGeneralAdmin && (
                  <>
                    <button className="btn btn-secondary btn-sm" onClick={() => addMatch(t.id)}>
                      <Plus size={14} /> {lang === 'ar' ? 'مباراة' : 'Match'}
                    </button>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => {
                        const w = window.prompt(lang === 'ar' ? 'الفائز بجائزة الروح الرياضية:' : 'Sportsmanship winner:', t.sportsmanshipWinner || '');
                        if (w !== null) setSportsmanship(t.id, w.trim());
                      }}
                    >
                      🤝
                    </button>
                    <button className="btn btn-ghost btn-icon" onClick={() => deleteTournament(t.id)} style={{ color: 'var(--danger)' }}>
                      <Trash2 size={15} />
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>{lang === 'ar' ? 'الفريق' : 'Team'}</th>
                    <th>{lang === 'ar' ? 'لعب' : 'P'}</th>
                    <th>{lang === 'ar' ? 'فوز' : 'W'}</th>
                    <th>{lang === 'ar' ? 'تعادل' : 'D'}</th>
                    <th>{lang === 'ar' ? 'خسارة' : 'L'}</th>
                    <th>{lang === 'ar' ? 'له/عليه' : 'GF/GA'}</th>
                    <th>{lang === 'ar' ? 'نقاط' : 'Pts'}</th>
                  </tr>
                </thead>
                <tbody>
                  {standings.map((row, idx) => (
                    <tr key={row.name}>
                      <td className="fw-bold">{idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : idx + 1}</td>
                      <td className="fw-bold">{row.name}</td>
                      <td>{row.played}</td>
                      <td>{row.won}</td>
                      <td>{row.drawn}</td>
                      <td>{row.lost}</td>
                      <td>{row.gf}/{row.ga}</td>
                      <td><span className="badge badge-primary">{row.pts}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid grid-2" style={{ gap: 10 }}>
              {(t.matches || []).map((m) => (
                <div key={m.id} className="row-between" style={{ padding: '10px 14px', borderRadius: 12, background: 'var(--bg-subtle)' }}>
                  <span className="fw-bold text-sm">{m.teamA}</span>
                  <span className={`badge ${m.status === 'finished' ? 'badge-primary' : 'badge-warning'}`}>
                    {m.status === 'finished' ? `${m.scoreA} - ${m.scoreB}` : m.date}
                  </span>
                  <span className="fw-bold text-sm">{m.teamB}</span>
                </div>
              ))}
            </div>
          </div>
        );
      })}

      {showNew && (
        <div className="modal-backdrop" onClick={() => setShowNew(false)}>
          <div className="modal-panel" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <div className="row-between" style={{ marginBottom: 12 }}>
              <h3 className="card-title">{lang === 'ar' ? 'إنشاء بطولة' : 'Create Tournament'}</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowNew(false)}><X size={18} /></button>
            </div>
            <form onSubmit={createTournament} className="stack">
              <input className="input" required placeholder={lang === 'ar' ? 'اسم البطولة' : 'Tournament Name'} value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
              <input className="input" placeholder={lang === 'ar' ? 'الرياضة' : 'Sport'} value={form.sport} onChange={(e) => setForm((p) => ({ ...p, sport: e.target.value }))} />
              <input className="input" placeholder={lang === 'ar' ? 'الموسم (2026)' : 'Season'} value={form.season} onChange={(e) => setForm((p) => ({ ...p, season: e.target.value }))} />
              <button type="submit" className="btn btn-primary">{lang === 'ar' ? 'إنشاء' : 'Create'}</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
