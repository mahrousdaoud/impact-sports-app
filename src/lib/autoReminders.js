// Automated Smart Notifications & Reminders (Occasions, Daily Khulwa, Quiz, Admin Summary)
import { doc, setDoc } from 'firebase/firestore';
import { db as firestoreDb, isFirebaseConfigured } from '../firebase';
import { getOccasionsForDate } from '../data/christianOccasions';
import { store } from './store';
import { sendNotificationsRemote } from './firestoreSync';

async function upsertDeterministicNotification(notif) {
  // Always update local reactive store without duplicating
  store.update((s) => {
    const exists = (s.notifications || []).some((n) => n.id === notif.id);
    if (exists) return s;
    return { ...s, notifications: [notif, ...(s.notifications || [])] };
  });

  if (isFirebaseConfigured && firestoreDb) {
    await setDoc(doc(firestoreDb, 'notifications', notif.id), notif, { merge: true }).catch(() => {});
  }
}

/**
 * Runs once per day per user whenever an approved member opens the app.
 * Uses deterministic IDs so ZERO duplicate notifications are ever created.
 */
export async function runAutoChecksForUser({ currentUser, db, publicMembers = [] }) {
  if (!currentUser || currentUser.status !== 'approved' || currentUser.isBlocked) return;

  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);
  const flagKey = `impact_auto_checked_${currentUser.id}_${todayStr}`;
  if (localStorage.getItem(flagKey) === '1') return;

  const prefs = currentUser.notifPrefs || {};
  const nowIso = today.toISOString();

  // 1. Christian Feasts & New Year Greeting
  if (prefs.occasions !== false) {
    const occasions = getOccasionsForDate(today);
    for (const occ of occasions) {
      await upsertDeterministicNotification({
        id: `nt-occ-${occ.id}-${todayStr}-${currentUser.id}`,
        recipientId: currentUser.id,
        type: 'occasion',
        title: `${occ.emoji} ${occ.titleAr}`,
        body: occ.messageAr,
        link: '/',
        read: false,
        createdAt: nowIso
      });
    }
  }

  // 2. Reminder to open, read & take today's Khulwa (if not logged today yet)
  if (prefs.khalwa !== false) {
    const tookToday = (db.khalwaLogs || []).some(
      (l) => l.userId === currentUser.id && l.date === todayStr
    );
    if (!tookToday) {
      await upsertDeterministicNotification({
        id: `nt-khalwa-rem-${todayStr}-${currentUser.id}`,
        recipientId: currentUser.id,
        type: 'khalwa',
        title: '📖 تذكير الخلوة اليومية',
        body: 'لسه مفتحتش خلوتك النهارده! افتح التأمل واقراه واضغط «أخدت خلوتي النهارده» ليصل إشعار لقائدك 🔥',
        link: '/devotionals',
        read: false,
        createdAt: nowIso
      });
    }
  }

  // 3. Reminder if user hasn't answered today's / active Quiz
  if (prefs.quiz !== false) {
    const activeQuiz = (db.quizzes || []).find((q) => q.active !== false) || (db.quizzes || [])[0];
    if (activeQuiz) {
      const answered = (activeQuiz.submissions || []).some((s) => s.userId === currentUser.id);
      if (!answered) {
        await upsertDeterministicNotification({
          id: `nt-quiz-rem-${todayStr}-${currentUser.id}`,
          recipientId: currentUser.id,
          type: 'quiz',
          title: '🧠 لسه محلّتش سؤال اليوم!',
          body: `لا تفوّت "${activeQuiz.weekTitle}" — جاوب الآن وارفع ترتيبك في لوحة الشرف!`,
          link: '/quiz',
          read: false,
          createdAt: nowIso
        });
      }
    }
  }

  // 4. Smart Daily Summary Alert for Team Leaders, General Admins & Super Admins
  const isGeneral = !!currentUser.isSuperAdmin || !!currentUser.isAdmin;
  const teamAdminTeams = currentUser.adminRoles?.teamAdminTeams || [];
  if (isGeneral || teamAdminTeams.length > 0) {
    const scopedMembers = (publicMembers || []).filter((m) =>
      isGeneral ? true : teamAdminTeams.includes(m.team)
    );
    const doneIds = new Set(
      (db.khalwaLogs || []).filter((l) => l.date === todayStr).map((l) => l.userId)
    );
    const pendingCount = scopedMembers.filter((m) => !doneIds.has(m.id)).length;
    if (pendingCount > 0) {
      await upsertDeterministicNotification({
        id: `nt-khalwa-sum-${todayStr}-${currentUser.id}`,
        recipientId: currentUser.id,
        type: 'khalwa',
        title: '📊 متابعة خلوة اليوم',
        body: `يوجد ${pendingCount} عضو لم يأخذوا خلوتهم اليوم بعد — اضغط لإرسال تذكير فوري لهم.`,
        link: '/admin?tab=khalwa',
        read: false,
        createdAt: nowIso
      });
    }
  }

  localStorage.setItem(flagKey, '1');
}

/**
 * Broadcast today's occasion greeting to ALL approved members (Super/General Admin).
 */
export async function broadcastOccasionToAll({ occasion, publicMembers = [] }) {
  const ids = (publicMembers || []).map((m) => m.id).filter(Boolean);
  if (ids.length === 0) return 0;
  await sendNotificationsRemote(ids, {
    type: 'occasion',
    title: `${occasion.emoji} ${occasion.titleAr}`,
    body: occasion.messageAr,
    link: '/'
  });
  return ids.length;
}

/**
 * Send instant Khulwa reminder notification to all pending members (+ alert leaders/admins).
 */
export async function sendMissingKhalwaReminders({ pendingMembers = [], leaderIds = [], dateStr }) {
  const targetIds = pendingMembers.map((m) => m.id).filter(Boolean);
  if (targetIds.length > 0) {
    await sendNotificationsRemote(targetIds, {
      type: 'khalwa',
      title: '📖 تذكير الخلوة اليومية',
      body: 'فكّرناك تاخد خلوتك النهارده! افتح التأمل واقراه واضغط «أخدت خلوتي النهارده» ❤️🔥',
      link: '/devotionals'
    });
  }
  if (leaderIds.length > 0 && targetIds.length > 0) {
    await sendNotificationsRemote(leaderIds, {
      type: 'khalwa',
      title: '📣 تم إرسال تذكير الخلوة',
      body: `تم إرسال تذكير لـ ${targetIds.length} عضو لم يأخذوا الخلوة بتاريخ ${dateStr}.`,
      link: '/admin?tab=khalwa'
    });
  }
  return targetIds.length;
}

/**
 * Send instant Quiz reminder notification to all members who haven't answered.
 */
export async function sendQuizReminders({ activeQuiz, publicMembers = [] }) {
  if (!activeQuiz) return 0;
  const doneIds = new Set((activeQuiz.submissions || []).map((s) => s.userId));
  const pendingIds = (publicMembers || []).filter((m) => !doneIds.has(m.id)).map((m) => m.id);
  if (pendingIds.length === 0) return 0;
  await sendNotificationsRemote(pendingIds, {
    type: 'quiz',
    title: '🧠 تذكير سؤال اليوم / المسابقة',
    body: `لسه محلّتش "${activeQuiz.weekTitle}"! افتح التطبيق وجاوب الآن 🎯`,
    link: '/quiz'
  });
  return pendingIds.length;
}
