import {
  state,
  stories,
  allStories,
  saveState,
  currentLang,
  tr,
  deleteOrToggleStory,
  importPayload,
  exportBackupData
} from './store.js';
import { illustration } from './art.js';
import { stopSpeech, playPop } from './audio.js';

const THEMES = [
  { id: 'forest', key: 'themeForest' },
  { id: 'blossom', key: 'themeBlossom' },
  { id: 'ocean', key: 'themeOcean' },
  { id: 'sepia', key: 'themeSepia' },
  { id: 'night', key: 'themeNight' }
];

function escapeHTML(v) {
  return String(v).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

export function applyTheme(theme = state.theme || 'forest') {
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.content = getComputedStyle(document.documentElement).getPropertyValue('--paper').trim() || '#fffaf0';
  }
}

function fields(code, name) {
  return `<fieldset><legend lang="${code}">${name}</legend>
    <label>${tr('fieldTitle')}<input name="${code}-title" maxlength="90"></label>
    <label>${tr('fieldValue')}<input name="${code}-value" maxlength="40"></label>
    <label>${tr('fieldStory')}<textarea name="${code}-text" rows="5"></textarea></label>
    <label>${tr('fieldMoral')}<input name="${code}-moral"></label>
  </fieldset>`;
}

export function bindSettings({ onLibraryChange, currentStoryId }) {
  const panel = document.getElementById('panel');
  const settingsBtn = document.getElementById('settings');

  function listStories() {
    const manage = document.getElementById('manage');
    if (!manage) return;
    const langKey = currentLang().key;
    manage.innerHTML = allStories().reverse().map(story => {
      const block = story[langKey] || story.en || story.sv;
      const hidden = state.hidden.includes(story.id);
      const action = hidden ? tr('restore') : story.custom ? tr('delete') : tr('hide');
      const langs = [story.en && 'English', story.sv && 'Svenska'].filter(Boolean).join(' • ');
      return `<div class="entry">${illustration(story)}<div><strong>${escapeHTML(block.title)}</strong>
        <small>${langs}</small></div>
        <button type="button" data-id="${escapeHTML(story.id)}">${action}</button></div>`;
    }).join('');
  }

  function openSettings() {
    stopSpeech(false);
    panel.innerHTML = `<div class="panelhead"><h2 id="settingsTitle">${tr('settings')}</h2>
      <button type="button" id="dismiss" aria-label="${tr('close')}">×</button></div>
      <h3>${tr('readingTheme')}</h3>
      <div id="themes">
        ${THEMES.map(th => `<button type="button" data-choice="${th.id}">${tr(th.key)}</button>`).join('')}
      </div>
      <label class="toggle-row">
        <input type="checkbox" id="soundToggle" ${state.sound ? 'checked' : ''}>
        <span>${tr('soundEffects')}</span>
      </label>
      <p class="muted-note">${tr('deviceSavedNote')}</p>
      <details><summary>${tr('addStory')}</summary>
        <form id="addStory">
          <p>${tr('addStoryNote')}</p>
          ${fields('en', 'English (India)')}${fields('sv', 'Svenska')}
          <label>${tr('optionalCover')}
            <input type="file" id="picture" accept="image/png,image/jpeg,image/webp">
          </label>
          <button class="primary">${tr('saveStoryBtn')}</button>
        </form>
      </details>
      <details><summary>${tr('importJson')}</summary>
        <form id="bulk">
          <p>${tr('importNote')}</p>
          <div class="btn-row">
            <button type="button" id="example">${tr('downloadExample')}</button>
            <button type="button" id="exportBtn">${tr('exportBackup')}</button>
          </div>
          <input required id="files" type="file" multiple accept=".json,image/png,image/jpeg,image/webp">
          <button class="primary">${tr('importBtn')}</button>
        </form>
      </details>
      <details><summary>${tr('manageStories')}</summary><div id="manage"></div></details>
      <div id="status" role="status"></div>`;

    document.getElementById('dismiss').onclick = () => panel.close();

    function syncThemeButtons() {
      for (const b of document.getElementById('themes').children) {
        b.ariaPressed = String(b.dataset.choice === (state.theme || 'forest'));
      }
    }
    syncThemeButtons();

    document.getElementById('themes').onclick = e => {
      const choice = e.target.closest('[data-choice]')?.dataset.choice;
      if (!choice) return;
      state.theme = choice;
      applyTheme(choice);
      saveState();
      syncThemeButtons();
      playPop();
    };

    document.getElementById('soundToggle').onchange = e => {
      state.sound = e.target.checked;
      saveState();
      if (state.sound) playPop();
    };

    document.getElementById('example').onclick = () => {
      const langKey = currentLang().key;
      const sample = allStories().slice(0, 2).map(s => {
        const b = s[langKey] || s.en || s.sv;
        return { [langKey]: { title: b.title, value: b.value, paragraphs: b.paragraphs, moral: b.moral } };
      });
      const link = document.createElement('a');
      link.download = 'TaleTree-example.json';
      link.href = 'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(sample, null, 2));
      link.click();
    };

    document.getElementById('exportBtn').onclick = async () => {
      const backup = await exportBackupData();
      const link = document.createElement('a');
      link.download = `TaleTree-backup-${new Date().toISOString().slice(0, 10)}.json`;
      link.href = 'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(backup, null, 2));
      link.click();
    };

    listStories();

    document.getElementById('manage').onclick = e => {
      const btn = e.target.closest('[data-id]');
      if (!btn) return;
      const id = btn.dataset.id;
      const story = stories.get(id);
      if (!story) return;
      if (story.custom && !confirm(tr('confirmDelete'))) return;
      runChange(async () => {
        await deleteOrToggleStory(id);
        return tr('libraryUpdated');
      });
    };

    document.getElementById('addStory').onsubmit = e => {
      e.preventDefault();
      const data = new FormData(e.target);
      const item = {};
      for (const code of ['en', 'sv']) {
        const block = Object.fromEntries(['title', 'value', 'text', 'moral'].map(k => [k, (data.get(`${code}-${k}`) || '').trim()]));
        if (Object.values(block).some(Boolean)) item[code] = block;
      }
      const image = document.getElementById('picture').files[0];
      if (image) item.image = image.name;
      runChange(() => importPayload([item], image ? [image] : []), e.target);
    };

    document.getElementById('bulk').onsubmit = e => {
      e.preventDefault();
      runChange(async () => {
        const files = Array.from(document.getElementById('files').files);
        const jsonFiles = files.filter(f => /\.json$/i.test(f.name));
        if (jsonFiles.length !== 1) throw new Error(tr('selectOneJson'));
        const parsed = JSON.parse(await jsonFiles[0].text());
        return importPayload(parsed, files);
      }, e.target);
    };

    if (!panel.open) panel.showModal();
    panel.scrollTop = 0;
  }

  async function runChange(action, form) {
    const status = document.getElementById('status');
    const prevLang = state.lang;
    const prevTheme = state.theme;
    status.textContent = tr('saving');
    panel.inert = true;
    try {
      const msg = await action();
      form?.reset();
      if (form) form.parentElement.open = false;
      if (prevTheme !== state.theme) applyTheme(state.theme);
      if (prevLang !== state.lang) {
        openSettings();
        document.getElementById('status').textContent = msg;
      } else {
        status.textContent = msg;
        listStories();
      }
      const activeId = currentStoryId();
      const removedActive = activeId && (!stories.has(activeId) || state.hidden.includes(activeId));
      onLibraryChange({ goHome: Boolean(form) || Boolean(removedActive) });
    } catch (err) {
      console.error(err);
      status.textContent = tr('couldNotSave') + err.message;
    } finally {
      panel.inert = false;
    }
  }

  settingsBtn.onclick = openSettings;
}
