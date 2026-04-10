(() => {
  const KEY = 'toolAtlasOperationCount';
  const API_BASE = 'https://countapi.mileshilliard.com/api/v1';
  const DEFAULT_GLOBAL_KEY = 'tool-atlas-all-in-one-v2-operations';
  const GLOBAL_KEY =
    window.ToolAtlasCounterConfig?.countApiKey ||
    document.documentElement?.dataset?.countApiKey ||
    DEFAULT_GLOBAL_KEY;

  let cachedCount = 0;

  function randomLetters(length) {
    const size = Math.max(1, Math.floor(length));
    const chars = 'abcdefghijklmnopqrstuvwxyz';
    const bytes = new Uint8Array(size);
    if (window.crypto?.getRandomValues) {
      window.crypto.getRandomValues(bytes);
    } else {
      for (let index = 0; index < size; index += 1) {
        bytes[index] = Math.floor(Math.random() * 256);
      }
    }

    let out = '';
    for (let index = 0; index < size; index += 1) {
      out += chars[bytes[index] % chars.length];
    }
    return out;
  }

  function normalizeStore() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return '';

      if (/^[a-z]+$/i.test(raw)) {
        return raw.toLowerCase();
      }

      if (/^\d+$/.test(raw)) {
        const converted = randomLetters(Number(raw));
        localStorage.setItem(KEY, converted);
        return converted;
      }

      const cleaned = raw.toLowerCase().replace(/[^a-z]/g, '');
      localStorage.setItem(KEY, cleaned);
      return cleaned;
    } catch {
      return '';
    }
  }

  function dispatchCountChanged(count) {
    window.dispatchEvent(new CustomEvent('toolAtlasOperationCountChanged', { detail: { count } }));
  }

  function parseCount(value) {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : 0;
  }

  function setCachedCount(value) {
    cachedCount = parseCount(value);
    dispatchCountChanged(cachedCount);
    return cachedCount;
  }

  async function requestCountApi(path) {
    const response = await fetch(`${API_BASE}/${path}`, {
      method: 'GET',
      cache: 'no-store'
    });

    if (!response.ok) {
      throw new Error(`Count API ${response.status}`);
    }

    return response.json();
  }

  async function loadGlobalCount() {
    const payload = await requestCountApi(`get/${encodeURIComponent(GLOBAL_KEY)}`);
    return setCachedCount(payload?.value);
  }

  async function hitGlobalCount() {
    const payload = await requestCountApi(`hit/${encodeURIComponent(GLOBAL_KEY)}`);
    return setCachedCount(payload?.value);
  }

  async function addGlobalCount(step = 1) {
    const amount = Number.isFinite(step) ? Math.max(1, Math.floor(step)) : 1;
    let latest = cachedCount;
    for (let index = 0; index < amount; index += 1) {
      latest = await hitGlobalCount();
    }
    return latest;
  }

  async function setGlobalCount(value) {
    const safe = parseCount(value);
    const payload = await requestCountApi(`set/${encodeURIComponent(GLOBAL_KEY)}?value=${safe}`);
    return setCachedCount(payload?.value);
  }

  function syncGlobalCount() {
    loadGlobalCount().catch(() => {
      setCachedCount(getCount());
    });
  }

  function getCount() {
    if (cachedCount > 0) return cachedCount;
    return normalizeStore().length;
  }

  function setCount(value) {
    try {
      const safe = Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0;
      const letters = randomLetters(safe);
      localStorage.setItem(KEY, letters);
      setCachedCount(safe);
      setGlobalCount(safe).catch(() => {
        // Keep local value when the API cannot be reached.
      });
      return safe;
    } catch {
      return 0;
    }
  }

  function appendLetters(amount) {
    const base = normalizeStore();
    const next = `${base}${randomLetters(amount)}`;
    localStorage.setItem(KEY, next);
    setCachedCount(next.length);
    return next.length;
  }

  function increment(step = 1) {
    const amount = Number.isFinite(step) ? Math.max(1, Math.floor(step)) : 1;

    addGlobalCount(amount).catch(() => {
      if (navigator.locks?.request) {
        navigator.locks.request('tool-atlas-operation-counter', async () => {
          appendLetters(amount);
        });
        return;
      }

      appendLetters(amount);
    });

    const optimistic = setCachedCount(getCount() + amount);
    return optimistic;
  }

  function buildOneForAllFileName(ext, label = 'file') {
    const safeExt = String(ext || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin';
    const dateStamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomStamp = Math.random().toString(36).slice(2, 8);
    const safeLabel = String(label || 'file')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'file';
    return `oneforall-${safeLabel}-${dateStamp}-${randomStamp}.${safeExt}`;
  }

  window.ToolAtlasCounter = {
    key: KEY,
    countApiKey: GLOBAL_KEY,
    getCount,
    setCount,
    increment,
    syncGlobalCount,
    buildOneForAllFileName
  };

  syncGlobalCount();
})();
