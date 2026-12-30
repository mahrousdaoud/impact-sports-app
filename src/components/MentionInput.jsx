import React, { useMemo, useRef, useState } from 'react';
import { Avatar } from './Avatar';
import { useAuth } from '../context/AuthContext';
import { useThemeLang } from '../context/ThemeLangContext';
import { getTeamName } from '../lib/constants';

export function MentionInput({
  value,
  onChange,
  placeholder,
  rows = 3,
  multiline = true,
  className = '',
  onKeyDown
}) {
  const { publicMembers } = useAuth();
  const { lang } = useThemeLang();
  const [query, setQuery] = useState(null);
  const [triggerPos, setTriggerPos] = useState(0);
  const inputRef = useRef(null);

  const handleChange = (e) => {
    const next = e.target.value;
    onChange(next);
    const pos = e.target.selectionStart ?? next.length;
    const before = next.slice(0, pos);
    const match = before.match(/(?:^|\s)@([^\s@]*)$/);
    if (match) {
      setQuery(match[1].toLowerCase());
      setTriggerPos(pos - match[1].length - 1);
    } else {
      setQuery(null);
    }
  };

  const suggestions = useMemo(() => {
    if (query === null) return [];
    const allOption = {
      id: '__all__',
      name: lang === 'ar' ? 'all (الجميع)' : 'all (everyone)',
      insert: 'all',
      isAll: true
    };
    const filtered = publicMembers
      .filter((m) => m.name.toLowerCase().includes(query) || (m.shortCode || '').toLowerCase().includes(query))
      .slice(0, 6)
      .map((m) => ({ ...m, insert: m.name.split(/\s+/)[0] }));
    const list = [];
    if ('alleveryoneالكلالجميع'.includes(query) || query === '') list.push(allOption);
    return [...list, ...filtered];
  }, [query, publicMembers, lang]);

  const selectSuggestion = (item) => {
    const el = inputRef.current;
    const cursor = el?.selectionStart ?? value.length;
    const prefix = value.slice(0, triggerPos);
    const suffix = value.slice(cursor);
    const inserted = `@${item.insert} `;
    const next = prefix + inserted + suffix;
    onChange(next);
    setQuery(null);
    setTimeout(() => {
      if (el) {
        const nextPos = prefix.length + inserted.length;
        el.focus();
        el.setSelectionRange(nextPos, nextPos);
      }
    }, 0);
  };

  return (
    <div className="mention-wrap" style={{ width: '100%' }}>
      {query !== null && suggestions.length > 0 && (
        <div className="mention-dropdown" role="listbox">
          {suggestions.map((item) => (
            <button
              key={item.id}
              type="button"
              className="mention-option"
              onMouseDown={(e) => {
                e.preventDefault();
                selectSuggestion(item);
              }}
            >
              {item.isAll ? (
                <span style={{ fontSize: '1.1rem' }}>📣</span>
              ) : (
                <Avatar name={item.name} src={item.photo} size={26} />
              )}
              <div style={{ minWidth: 0 }}>
                <div className="fw-bold" style={{ fontSize: '0.84rem' }}>
                  {item.isAll ? '@all' : item.name}
                </div>
                <div className="text-xs soft">
                  {item.isAll
                    ? lang === 'ar' ? 'إرسال إشعار للجميع' : 'Notify everyone'
                    : getTeamName(item.team, lang)}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
      {multiline ? (
        <textarea
          ref={inputRef}
          className={`textarea ${className}`}
          rows={rows}
          value={value}
          onChange={handleChange}
          onKeyDown={onKeyDown}
          onBlur={() => setTimeout(() => setQuery(null), 150)}
          placeholder={placeholder}
        />
      ) : (
        <input
          ref={inputRef}
          type="text"
          className={`input ${className}`}
          value={value}
          onChange={handleChange}
          onKeyDown={onKeyDown}
          onBlur={() => setTimeout(() => setQuery(null), 150)}
          placeholder={placeholder}
        />
      )}
    </div>
  );
}
