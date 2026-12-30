// Vercel Cron Serverless Function — Daily Occasion Greetings & Khulwa/Quiz Push Reminders
// Free tier: schedule daily in vercel.json ("0 7 * * *" = 9:00 AM Cairo time)
export default async function handler(req, res) {
  const appId = process.env.ONESIGNAL_APP_ID || process.env.VITE_ONESIGNAL_APP_ID;
  const restApiKey = process.env.ONESIGNAL_REST_API_KEY;

  if (!appId || !restApiKey) {
    return res.status(200).json({
      ok: false,
      mode: 'unconfigured',
      message: 'Set ONESIGNAL_APP_ID and ONESIGNAL_REST_API_KEY in Vercel to enable automated daily pushes.'
    });
  }

  const now = new Date();
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(now.getUTCDate()).padStart(2, '0');
  const md = `${mm}-${dd}`;
  const baseUrl = req.headers.origin || 'https://impact-sports-app.vercel.app';

  const fixedGreetings = {
    '12-31': { title: '🎆 ليلة رأس السنة المباركة', body: 'كل سنة وإنتو طيبين وسنة جديدة مليانة سلام وبركة وفرح في الرب!' },
    '01-01': { title: '🎉 كل سنة وإنتو طيبين — رأس السنة الجديدة', body: 'عائلة IMPACT بتهنئكم بالعام الجديد!' },
    '01-07': { title: '🎄 عيد الميلاد المجيد', body: 'المجد لله في الأعالي وعلى الأرض السلام! كل سنة وإنتو طيبين.' },
    '01-19': { title: '🕊️ عيد الغطاس المجيد', body: 'كل سنة وإنتو طيبين بمناسبة عيد الغطاس المجيد.' },
    '04-07': { title: '🌸 عيد البشارة المجيد', body: 'كل سنة وإنتو طيبين بمناسبة عيد البشارة المجيد.' },
    '06-01': { title: '🇪🇬 عيد دخول العائلة المقدسة مصر', body: 'مبارك شعبي مصر — كل سنة وإنتو طيبين!' },
    '08-22': { title: '💙 عيد السيدة العذراء', body: 'كل سنة وإنتو طيبين بمناسبة عيد صعود السيدة العذراء.' },
    '09-11': { title: '🌴 عيد النيروز — رأس السنة القبطية', body: 'كل سنة وإنتو طيبين بمناسبة عيد النيروز المبارك!' },
    '09-27': { title: '✝️ عيد الصليب المجيد', body: 'كل سنة وإنتو طيبين بمناسبة عيد الصليب المجيد.' }
  };

  const pushToAll = async ({ title, body, path = '/' }) => {
    const response = await fetch('https://api.onesignal.com/notifications', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Key ${restApiKey}`
      },
      body: JSON.stringify({
        app_id: appId,
        headings: { ar: title, en: title },
        contents: { ar: body, en: body },
        url: `${baseUrl}${path}`,
        target_channel: 'push',
        included_segments: ['Total Subscriptions'],
        chrome_web_icon: `${baseUrl}/icons/icon-192.png`
      })
    });
    return response.json();
  };

  try {
    const results = [];
    // 1. Send Occasion Feast Greeting if today is a feast / New Year
    if (fixedGreetings[md]) {
      results.push({ type: 'occasion', res: await pushToAll({ ...fixedGreetings[md], path: '/' }) });
    }
    // 2. Daily Khulwa + Quiz Reminder Push
    results.push({
      type: 'daily-khalwa-quiz',
      res: await pushToAll({
        title: '📖 تذكير خلوتك وسؤال اليوم — IMPACT',
        body: 'افتح التأمل واقرأ خلوتك واضغط «أخدت خلوتي النهارده»، ولا تنس حل المسابقة! 🔥',
        path: '/devotionals'
      })
    });
    return res.status(200).json({ ok: true, date: md, results });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err?.message || 'Cron push failed' });
  }
}
