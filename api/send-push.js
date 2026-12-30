// Vercel Serverless Function — Send Free Web Push via OneSignal
// Route: POST /api/send-push
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const appId = process.env.ONESIGNAL_APP_ID || process.env.VITE_ONESIGNAL_APP_ID;
  const restApiKey = process.env.ONESIGNAL_REST_API_KEY;

  if (!appId || !restApiKey) {
    return res.status(200).json({
      ok: false,
      mode: 'unconfigured',
      message: 'OneSignal env vars (ONESIGNAL_APP_ID / ONESIGNAL_REST_API_KEY) not configured yet.'
    });
  }

  try {
    const {
      title = 'IMPACT Youth Sports School',
      message = '',
      url = '/',
      targetUserIds = [],
      sendToAll = false
    } = req.body || {};

    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Notification message is required' });
    }

    const baseUrl = req.headers.origin || 'https://impact-youth-sports.vercel.app';
    const fullUrl = url.startsWith('http') ? url : `${baseUrl}${url.startsWith('/') ? '' : '/'}${url}`;

    const payload = {
      app_id: appId,
      headings: { en: title, ar: title },
      contents: { en: message, ar: message },
      url: fullUrl,
      target_channel: 'push',
      chrome_web_icon: `${baseUrl}/icons/icon-192.png`,
      firefox_icon: `${baseUrl}/icons/icon-192.png`
    };

    if (sendToAll || !Array.isArray(targetUserIds) || targetUserIds.length === 0) {
      payload.included_segments = ['Total Subscriptions'];
    } else {
      payload.include_aliases = { external_id: targetUserIds.map(String) };
    }

    const response = await fetch('https://api.onesignal.com/notifications', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Key ${restApiKey}`
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({ ok: false, error: data });
    }

    return res.status(200).json({ ok: true, id: data.id, recipients: data.recipients || 0 });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err?.message || 'Push send error' });
  }
}
