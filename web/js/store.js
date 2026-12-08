/* store.js — localStorage 读写：设置 + 练习历史。所有数据只留在本机。 */
window.Store = (function () {
  'use strict';

  const K_SETTINGS = 'iec.settings.v1';
  const K_HISTORY = 'iec.history.v1';
  const MAX_SESSIONS = 40;

  const DEFAULTS = {
    apiKey: '',
    baseUrl: 'https://api.deepseek.com',
    model: 'deepseek-chat',
    autoSpeak: true,
    rate: 0.95,
    roleId: 'backend',
    levelId: 'mid',
    count: 5
  };

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  function loadSettings() {
    const saved = read(K_SETTINGS, {}) || {};
    return Object.assign({}, DEFAULTS, saved);
  }

  function saveSettings(patch) {
    const next = Object.assign(loadSettings(), patch || {});
    write(K_SETTINGS, next);
    return next;
  }

  function hasKey() {
    const s = loadSettings();
    return !!(s.apiKey && s.apiKey.trim());
  }

  function loadHistory() {
    const list = read(K_HISTORY, []);
    return Array.isArray(list) ? list : [];
  }

  function saveSession(session) {
    const list = loadHistory();
    list.unshift(session);
    write(K_HISTORY, list.slice(0, MAX_SESSIONS));
    return list;
  }

  function clearHistory() {
    try { localStorage.removeItem(K_HISTORY); } catch (e) {}
  }

  return {
    DEFAULTS: DEFAULTS,
    loadSettings: loadSettings,
    saveSettings: saveSettings,
    hasKey: hasKey,
    loadHistory: loadHistory,
    saveSession: saveSession,
    clearHistory: clearHistory
  };
})();
