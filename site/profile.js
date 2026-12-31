'use strict';
// Store only a nickname and an avatar preference in the current browser.
// A path-scoped key prevents accidental collisions on shared static hosts;
// it is not an access control boundary against other same-origin scripts.
const TimeProfile = (() => {
  const key = 'time-club:profile:' + new URL('.', location.href).pathname;
  const avatars = ['boy', 'girl'];
  function normalize(raw) {
    const nickname = typeof raw?.nickname === 'string'
      ? Array.from(raw.nickname.normalize('NFC').replace(/[^\p{L}\p{M}\p{N} .’'\-]/gu, '').trim().replace(/\s+/g, ' ')).slice(0, 24).join('')
      : '';
    const avatar = avatars.includes(raw?.avatar) ? raw.avatar : 'boy';
    return {nickname, avatar};
  }
  function load() {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return null;
      const value = JSON.parse(raw);
      if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
      return normalize(value);
    } catch { return null; }
  }
  function save(value) {
    const profile = normalize(value);
    try { localStorage.setItem(key, JSON.stringify(profile)); return {profile, persisted: true}; }
    catch { return {profile, persisted:false}; }
  }
  function clear() {
    try { localStorage.removeItem(key); return true; } catch { return false; }
  }
  return {normalize, load, save, clear};
})();
