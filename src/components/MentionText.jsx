import React from 'react';
import { tokenizeMentionText } from '../lib/mentions';

export function MentionText({ text = '', className = '' }) {
  const parts = tokenizeMentionText(text);
  return (
    <span className={className} style={{ whiteSpace: 'pre-wrap' }}>
      {parts.map((p, idx) => {
        if (p.type === 'mention-all') {
          return (
            <span key={idx} className="mention-chip mention-all">
              📣 {p.value}
            </span>
          );
        }
        if (p.type === 'mention') {
          return (
            <span key={idx} className="mention-chip">
              {p.value}
            </span>
          );
        }
        if (p.type === 'hashtag') {
          return (
            <span key={idx} className="hashtag-chip">
              {p.value}
            </span>
          );
        }
        return <React.Fragment key={idx}>{p.value}</React.Fragment>;
      })}
    </span>
  );
}
