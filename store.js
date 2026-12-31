import { LANGUAGES, langInfo, t } from './i18n.js';

const STORAGE_KEY = 'taletree';
const LEGACY_SLUGS = [
  'tiger-teacher',
  'clever-monkey',
  'elephants-gift',
  'lion-drum',
  'two-birds',
  'rabbits-kite',
  'turtles-seed'
];

const DEFAULT_STATE = {
  lang: 0,
  likes: [],
  done: [],
  hidden: [],
  basket: [],
  speed: 0.85,
  large: false,
  peek: false,
  sound: true,
  theme: 'forest',
  streak: 0,
  lastDate: ''
};

function mapLegacyId(raw) {
  const num = Number(raw);
  if (Number.isInteger(num) && num >= 0 && num < LEGACY_SLUGS.length) return LEGACY_SLUGS[num];
  if (Number.isInteger(num) && num >= 1000) return `custom-${num - 1000}`;
  return String(raw);
}

function mapLegacyDoneKey(entry) {
  const m = String(entry).match(/^(en-IN|sv-SE)-(\d+)$/);
  if (m) return `${m[1]}:${mapLegacyId(Number(m[2]))}`;
  return String(entry);
}

function loadSavedState() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    const merged = { ...DEFAULT_STATE, ...raw };
    merged.likes = [...new Set((merged.likes || []).map(mapLegacyId))];
    merged.hidden = [...new Set((merged.hidden || []).map(mapLegacyId))];
    merged.done = [...new Set((merged.done || []).map(mapLegacyDoneKey))];
    merged.basket = Array.isArray(merged.basket) ? merged.basket : [];
    return merged;
  } catch {
    return { ...DEFAULT_STATE };
  }
}

export const state = loadSavedState();
export const stories = new Map();
export const covers = new Map();

let builtInIds = [];
let db = null;

export function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export const currentLang = () => langInfo(state.lang);
export const otherLang = () => langInfo(1 - state.lang);
export const tr = (key, vars) => t(state.lang, key, vars);

function localDateStr(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function activeStreak() {
  if (!state.lastDate || !state.streak) return 0;
  const today = localDateStr();
  const yesterday = localDateStr(new Date(Date.now() - 86400000));
  return state.lastDate === today || state.lastDate === yesterday ? state.streak : 0;
}

export function recordDailyActivity() {
  const today = localDateStr();
  if (state.lastDate === today) return state.streak;
  const yesterday = localDateStr(new Date(Date.now() - 86400000));
  state.streak = state.lastDate === yesterday ? (state.streak || 0) + 1 : 1;
  state.lastDate = today;
  saveState();
  return state.streak;
}

export function markDone(badgeKey) {
  recordDailyActivity();
  if (!state.done.includes(badgeKey)) {
    state.done.push(badgeKey);
    saveState();
    return true;
  }
  return false;
}

export function storyStars(story) {
  const items = [];
  if (story.en) items.push({ key: `en-IN:${story.id}`, earned: state.done.includes(`en-IN:${story.id}`), label: tr('starReadEn') });
  if (story.sv) items.push({ key: `sv-SE:${story.id}`, earned: state.done.includes(`sv-SE:${story.id}`), label: tr('starReadSv') });
  items.push({ key: `practice:${story.id}`, earned: state.done.includes(`practice:${story.id}`), label: tr('starPractice') });
  return {
    earned: items.filter(i => i.earned).length,
    max: items.length,
    items
  };
}

export function cleanToken(word) {
  return String(word).replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}’'-]+$/gu, '');
}

export function inBasket(word, bcp47 = currentLang().bcp47) {
  const clean = cleanToken(word).toLowerCase();
  return Boolean(clean) && state.basket.some(w => w.lang === bcp47 && w.clean.toLowerCase() === clean);
}

export function toggleBasketWord(word, storyId, bcp47 = currentLang().bcp47) {
  const clean = cleanToken(word);
  if (!clean) return false;
  const idx = state.basket.findIndex(w => w.lang === bcp47 && w.clean.toLowerCase() === clean.toLowerCase());
  if (idx >= 0) {
    state.basket.splice(idx, 1);
    saveState();
    return false;
  }
  state.basket.unshift({ clean, lang: bcp47, storyId });
  saveState();
  return true;
}

export function removeBasketItem(index) {
  state.basket.splice(index, 1);
  saveState();
}

function normalizeLangBlock(block) {
  if (!block) return null;
  if (Array.isArray(block)) {
    const [title, value, ...rest] = block;
    const paragraphs = [...rest];
    const moral = paragraphs.pop() || '';
    return { title, value, paragraphs, moral };
  }
  const title = typeof block.title === 'string' ? block.title.trim() : '';
  const value = typeof block.value === 'string' ? block.value.trim() : '';
  const moral = typeof block.moral === 'string' ? block.moral.trim() : '';
  const paragraphs = Array.isArray(block.paragraphs)
    ? block.paragraphs.map(p => String(p).trim()).filter(Boolean)
    : typeof block.text === 'string'
      ? block.text.trim().split(/\s*\n+\s*/).filter(Boolean)
      : [];
  if (!title || !value || !moral || !paragraphs.length) return null;
  return { title, value, paragraphs, moral };
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(`TaleTree:${new URL('.', location.href).pathname}`, 1);
    req.onupgradeneeded = () => req.result.createObjectStore('stories', { keyPath: 'id', autoIncrement: true });
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
  });
}

function runTx(mode, fn) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('stories', mode);
    tx.onabort = () => reject(tx.error);
    tx.onerror = () => reject(tx.error);
    const req = fn(tx.objectStore('stories'));
    tx.oncomplete = () => resolve(req?.result);
  });
}

export async function refreshCustomStories() {
  for (const id of [...stories.keys()]) {
    if (!builtInIds.includes(id)) stories.delete(id);
  }
  covers.clear();
  if (!db) return;
  const rows = await runTx('readonly', store => store.getAll());
  for (const row of rows) {
    const id = `custom-${row.id}`;
    const en = normalizeLangBlock(row.en ?? row.versions?.[0]);
    const sv = normalizeLangBlock(row.sv ?? row.versions?.[1]);
    if (!en && !sv) continue;
    stories.set(id, {
      id,
      dbId: row.id,
      custom: true,
      art: Number.isInteger(row.art) ? row.art : row.id % 7,
      level: row.level || 1,
      en,
      sv
    });
    if (row.cover) covers.set(id, row.cover);
  }
}

export async function initStore() {
  const res = await fetch('./stories.json');
  const builtIn = await res.json();
  builtInIds = [];
  stories.clear();
  for (const [idx, item] of builtIn.entries()) {
    const id = item.id || `story-${idx}`;
    builtInIds.push(id);
    stories.set(id, {
      id,
      custom: false,
      art: item.art ?? idx % 7,
      level: item.level || 1,
      en: normalizeLangBlock(item.en),
      sv: normalizeLangBlock(item.sv)
    });
  }
  try {
    db = await openDatabase();
    await refreshCustomStories();
  } catch (err) {
    console.error(err);
    return { storageError: true };
  }
  saveState();
  return { storageError: false };
}

export function allStories() {
  return [...stories.values()];
}

export function visibleStories(langKey = currentLang().key) {
  return allStories().filter(s => !state.hidden.includes(s.id) && Boolean(s[langKey]));
}

export async function deleteOrToggleStory(id) {
  const story = stories.get(id);
  if (!story) return;
  if (story.custom) {
    if (!db) throw new Error(tr('storageUnavailable'));
    await runTx('readwrite', store => store.delete(story.dbId));
    state.likes = state.likes.filter(x => x !== id);
    state.done = state.done.filter(k => !k.endsWith(`:${id}`));
    state.basket = state.basket.filter(w => w.storyId !== id);
    await refreshCustomStories();
  } else {
    state.hidden = state.hidden.includes(id)
      ? state.hidden.filter(x => x !== id)
      : [...state.hidden, id];
  }
  saveState();
}

export async function makeCoverDataUrl(file) {
  if (!file || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
    throw new Error(tr('invalidCover'));
  }
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/webp', 0.88);
}

export async function importPayload(payload, files = []) {
  if (!db) throw new Error(tr('storageUnavailable'));
  const isBackup = payload && !Array.isArray(payload) && payload.type === 'taletree-backup';
  const items = isBackup ? (payload.customStories || []) : payload;
  if (!isBackup && (!Array.isArray(items) || !items.length)) {
    throw new Error(tr('expectedArray'));
  }

  const rows = [];
  for (const [index, item] of items.entries()) {
    const en = item?.en === undefined || item?.en === null ? null : normalizeLangBlock(item.en);
    const sv = item?.sv === undefined || item?.sv === null ? null : normalizeLangBlock(item.sv);
    if ((item?.en && !en) || (item?.sv && !sv) || (!en && !sv)) {
      throw new Error(tr('invalidStoryItem', { n: index + 1 }));
    }
    let cover = typeof item.cover === 'string' && item.cover.startsWith('data:image/') ? item.cover : null;
    if (!cover && item.image !== undefined && item.image !== null && item.image !== '') {
      cover = await makeCoverDataUrl(files.find(f => f?.name === item.image));
    }
    rows.push({ en, sv, cover, level: item.level || 1 });
  }

  if (rows.length) {
    await runTx('readwrite', store => rows.forEach(r => store.add(r)));
    await refreshCustomStories();
  }

  if (isBackup && payload.preferences) {
    const p = payload.preferences;
    if (Array.isArray(p.likes)) state.likes = [...new Set([...state.likes, ...p.likes])];
    if (Array.isArray(p.done)) state.done = [...new Set([...state.done, ...p.done])];
    if (Array.isArray(p.basket)) {
      for (const w of p.basket) {
        if (w?.clean && w?.lang) toggleBasketWord(w.clean, w.storyId || '', w.lang);
      }
    }
    if (typeof p.theme === 'string') state.theme = p.theme;
    if (typeof p.streak === 'number' && p.streak > state.streak) {
      state.streak = p.streak;
      state.lastDate = p.lastDate || state.lastDate;
    }
    saveState();
    return tr('backupRestored', { n: rows.length });
  }

  if (rows.length && !rows.some(r => r[LANGUAGES[state.lang].key])) {
    state.lang = 1 - state.lang;
  }
  saveState();
  return tr('storiesAdded', { n: rows.length });
}

export async function exportBackupData() {
  const rows = db ? await runTx('readonly', store => store.getAll()) : [];
  const customStories = rows.map(r => ({
    en: normalizeLangBlock(r.en ?? r.versions?.[0]),
    sv: normalizeLangBlock(r.sv ?? r.versions?.[1]),
    cover: r.cover || null,
    level: r.level || 1
  }));
  return {
    type: 'taletree-backup',
    version: 2,
    exportedAt: new Date().toISOString(),
    preferences: {
      lang: state.lang,
      likes: state.likes,
      done: state.done,
      hidden: state.hidden,
      basket: state.basket,
      theme: state.theme,
      streak: state.streak,
      lastDate: state.lastDate
    },
    customStories
  };
}
