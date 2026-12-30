import React, { useState } from 'react';
import { Brain, Trophy, CheckCircle2, XCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useThemeLang } from '../context/ThemeLangContext';
import { store } from '../lib/store';
import { getTeamName } from '../lib/constants';

export function WeeklyQuiz() {
  const { db, currentUser, toast } = useAuth();
  const { lang } = useThemeLang();
  const quiz = (db.quizzes || [])[0];
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(null);

  if (!quiz) {
    return <div className="card empty-state">{lang === 'ar' ? 'لا توجد مسابقة حالياً' : 'No quiz available'}</div>;
  }

  const prevSubmission = (quiz.submissions || []).find((s) => s.userId === currentUser.id);
  const showResult = submitted || prevSubmission;

  const submitQuiz = () => {
    let score = 0;
    quiz.questions.forEach((q) => {
      if (answers[q.id] === q.correctIndex) score++;
    });
    const entry = {
      userId: currentUser.id,
      userName: currentUser.name,
      team: currentUser.team,
      score,
      total: quiz.questions.length,
      submittedAt: new Date().toISOString()
    };
    store.update((s) => ({
      ...s,
      quizzes: s.quizzes.map((qz) =>
        qz.id === quiz.id
          ? {
              ...qz,
              submissions: [...(qz.submissions || []).filter((x) => x.userId !== currentUser.id), entry]
            }
          : qz
      )
    }));
    setSubmitted(entry);
    toast(lang === 'ar' ? `نتيجتك: ${score} / ${quiz.questions.length}! 🎉` : `Score: ${score}/${quiz.questions.length}`, 'success');
  };

  const leaderboard = [...(quiz.submissions || [])].sort((a, b) => b.score - a.score);

  return (
    <div className="stack">
      <div className="card">
        <h2 className="card-title" style={{ fontSize: '1.25rem' }}>
          <Brain size={22} color="var(--brand-primary-soft)" />
          {quiz.weekTitle}
        </h2>
        <p className="muted text-sm" style={{ margin: '4px 0 0' }}>
          {lang === 'ar' ? 'أسئلة روحية ورياضية مع تصحيح فوري وشاهد كتابي + لوحة شرف' : 'Instant grading with explanation & leaderboard'}
        </p>
      </div>

      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        <div className="stack">
          {quiz.questions.map((q, idx) => {
            const picked = answers[q.id];
            const isCorrect = picked === q.correctIndex;
            return (
              <div key={q.id} className="card">
                <div className="fw-bold" style={{ marginBottom: 10 }}>
                  {idx + 1}. {q.question}
                </div>
                <div className="stack" style={{ gap: 7 }}>
                  {q.options.map((opt, oi) => {
                    const selected = picked === oi;
                    let bg = 'var(--bg-subtle)';
                    let border = 'var(--border)';
                    if (showResult && oi === q.correctIndex) {
                      bg = 'var(--success-bg)'; border = 'var(--success)';
                    } else if (showResult && selected && oi !== q.correctIndex) {
                      bg = 'var(--danger-bg)'; border = 'var(--danger)';
                    } else if (selected) {
                      bg = 'rgba(91,33,182,0.16)'; border = 'var(--brand-primary-soft)';
                    }
                    return (
                      <button
                        key={oi}
                        type="button"
                        disabled={!!submitted}
                        onClick={() => setAnswers((p) => ({ ...p, [q.id]: oi }))}
                        style={{
                          padding: '10px 12px',
                          borderRadius: 11,
                          border: `1.5px solid ${border}`,
                          background: bg,
                          textAlign: 'start',
                          fontWeight: 700,
                          cursor: submitted ? 'default' : 'pointer'
                        }}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {showResult && q.explanation && (
                  <div className="devotional-verse" style={{ marginTop: 10, fontSize: '0.84rem' }}>
                    {submitted ? (isCorrect ? <CheckCircle2 size={14} style={{ display: 'inline' }} /> : <XCircle size={14} style={{ display: 'inline' }} />) : '📖'} {q.explanation}
                  </div>
                )}
              </div>
            );
          })}

          {!submitted && (
            <button
              className="btn btn-primary btn-lg"
              disabled={Object.keys(answers).length < quiz.questions.length}
              onClick={submitQuiz}
            >
              {lang === 'ar' ? 'تصحيح الإجابات وعرض النتيجة' : 'Submit & Grade'}
            </button>
          )}
        </div>

        <div className="card">
          <h3 className="card-title" style={{ marginBottom: 12 }}>
            <Trophy size={19} color="var(--brand-orange)" />
            {lang === 'ar' ? 'لوحة الشرف' : 'Leaderboard'}
          </h3>
          {leaderboard.length === 0 ? (
            <div className="text-sm soft">{lang === 'ar' ? 'كن أول المشاركين!' : 'Be the first!'}</div>
          ) : (
            <div className="stack" style={{ gap: 8 }}>
              {leaderboard.map((entry, idx) => (
                <div key={entry.userId} className="row-between" style={{ padding: '10px 12px', borderRadius: 12, background: 'var(--bg-subtle)' }}>
                  <div className="row" style={{ gap: 8 }}>
                    <span className="fw-bold">{idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`}</span>
                    <div>
                      <div className="fw-bold text-sm">{entry.userName}</div>
                      <div className="text-xs soft">{getTeamName(entry.team, lang)}</div>
                    </div>
                  </div>
                  <span className="badge badge-primary">{entry.score} / {entry.total}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
