// Mentions & Hashtags parser (@all, @الكل, @everyone, @Name, #hashtag)

export function detectAllMention(text = '') {
  if (!text) return false;
  return /(^|\s)@(all|everyone|الكل)(\b|[\s,!.؟:؛]|$)/i.test(text);
}

export function extractMentions(text = '', publicMembers = []) {
  const isAll = detectAllMention(text);
  const mentionedIds = new Set();
  const hashtags = new Set();

  if (!text) return { isAll: false, mentionedIds: [], hashtags: [] };

  const hashMatches = text.match(/#[\p{L}\p{N}_]+/gu) || [];
  hashMatches.forEach((h) => hashtags.add(h.slice(1)));

  const lower = text.toLowerCase();
  for (const m of publicMembers) {
    if (!m?.name) continue;
    const fullHandle = `@${m.name}`.toLowerCase();
    const firstWord = `@${m.name.trim().split(/\s+/)[0]}`.toLowerCase();
    const shortHandle = m.shortCode ? `@${m.shortCode}`.toLowerCase() : null;
    if (
      lower.includes(fullHandle) ||
      (firstWord.length > 2 && lower.includes(firstWord)) ||
      (shortHandle && lower.includes(shortHandle))
    ) {
      mentionedIds.add(m.id);
    }
  }

  return {
    isAll,
    mentionedIds: Array.from(mentionedIds),
    hashtags: Array.from(hashtags)
  };
}

export function tokenizeMentionText(text = '') {
  if (!text) return [];
  const regex = /(@(?:all|everyone|الكل|[\p{L}\p{N}_-]+)|#[\p{L}\p{N}_]+)/gu;
  const parts = [];
  let lastIndex = 0;
  let match;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ type: 'text', value: text.slice(lastIndex, match.index) });
    }
    const token = match[0];
    if (token.startsWith('#')) {
      parts.push({ type: 'hashtag', value: token });
    } else if (/^@(all|everyone|الكل)$/i.test(token)) {
      parts.push({ type: 'mention-all', value: token });
    } else {
      parts.push({ type: 'mention', value: token });
    }
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < text.length) {
    parts.push({ type: 'text', value: text.slice(lastIndex) });
  }
  return parts;
}
