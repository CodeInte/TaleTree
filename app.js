import { LANGUAGES } from './i18n.js';
import {
  state,
  stories,
  saveState,
  currentLang,
  otherLang,
  tr,
  initStore,
  visibleStories,
  storyStars,
  markDone,
  activeStreak,
  inBasket,
  toggleBasketWord,
  removeBasketItem,
  cleanToken
} from './store.js';
import { icon, illustration, livingTreeSvg, treeStageInfo } from './art.js';
import {
  speechState,
  onSpeechChange,
  stopSpeech,
  speakWordText,
  startNarration,
  playPop,
  playFanfare
} from './audio.js';
import { openPracticeGame } from './practice.js';
import { applyTheme, bindSettings } from './settings.js';

const $ = id => document.getElementById(id);
const starFilled = icon('star', '#ffbd25');
const starEmpty = icon('star', 'none');

let activeTab = 'all'; // 'all' | 'liked' | 'basket'
let selectedValue = '';
let words = [];
let activeWordEl = null;

function escapeHTML(v) {
  return String(v).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function currentStoryId() {
  const m = location.hash.match(/^#story-(.+)$/);
  return m ? decodeURIComponent(m[1]) : null;
}

function showMessage(html) {
  stopAllAudio(false);
  $('message').innerHTML = html;
  $('modal').showModal();
}

function showSpeechError() {
  showMessage(`<p>${escapeHTML(tr('speechError'))}</p>`);
}

function clearHighlights() {
  activeWordEl?.classList.remove('active');
  activeWordEl = null;
  document.querySelectorAll('.word.echo-sentence').forEach(el => el.classList.remove('echo-sentence'));
  const echoBar = $('echoBar');
  if (echoBar) echoBar.hidden = true;
}

function hideWordMagic() {
  const wm = $('wordMagic');
  if (wm) {
    wm.hidden = true;
    wm.innerHTML = '';
  }
}

function stopAllAudio(resetPos = false) {
  stopSpeech(resetPos);
  clearHighlights();
}

function updateHeaderStats() {
  const streak = activeStreak();
  const streakBadge = streak > 0 ? `<span class="streak-chip">${icon('flame', '#ff6b35')}${streak}</span>` : '';
  $('stars').innerHTML = `${starFilled}<span>${state.done.length}</span>${streakBadge}`;
  $('stars').ariaLabel = `${tr('myTree')}: ${state.done.length}`;
}

function renderTabs() {
  const basketCount = state.basket.length ? `<span class="count-pill">${state.basket.length}</span>` : '';
  const inStory = Boolean(currentStoryId());
  $('tabs').innerHTML = `
    <button type="button" data-tab="all" class="${!inStory && activeTab === 'all' ? 'selected' : ''}">${icon('book')}${tr('library')}</button>
    <button type="button" data-tab="liked" class="${!inStory && activeTab === 'liked' ? 'selected' : ''}">${icon('heart')}${tr('favourites')}</button>
    <button type="button" data-tab="basket" class="${!inStory && activeTab === 'basket' ? 'selected' : ''}">${icon('basket')}${tr('wordBasket')}${basketCount}</button>`;
}

function likeButton(story) {
  const block = story[currentLang().key] || story.en || story.sv;
  const on = state.likes.includes(story.id);
  return `<button type="button" class="like" data-like="${escapeHTML(story.id)}" aria-label="${escapeHTML(tr('favourites') + ': ' + block.title)}" aria-pressed="${on}">${icon('heart', on ? 'currentColor' : 'none')}</button>`;
}

function masteryIcons(story) {
  const { items } = storyStars(story);
  return `<span class="mastery" title="${items.map(i => `${i.earned ? '★' : '☆'} ${i.label}`).join(' • ')}">
    ${items.map(i => `<span class="m-star ${i.earned ? 'earned' : ''}">${i.earned ? starFilled : starEmpty}</span>`).join('')}
  </span>`;
}

function renderCard(story) {
  const block = story[currentLang().key];
  const wordCount = [...block.paragraphs, block.moral].join(' ').split(/\s+/).length;
  const minutes = Math.max(1, Math.ceil(wordCount / 65));
  return `<article class="card c${story.art % 7}">
    <a href="#story-${encodeURIComponent(story.id)}">${illustration(story)}
      <div class="info">
        <h3>${escapeHTML(block.title)}</h3>
        <div class="meta">
          <span class="tag">${escapeHTML(block.value)}</span>
          ${masteryIcons(story)}
          <span class="time">${icon('clock')}${minutes} min</span>
        </div>
      </div>
    </a>${likeButton(story)}</article>`;
}

function renderBasket() {
  if (!state.basket.length) {
    $('content').innerHTML = `<h2>${tr('wordBasket')}</h2><p class="empty-state">${escapeHTML(tr('emptyBasket'))}</p>`;
    return;
  }
  $('content').innerHTML = `
    <h2>${tr('wordBasket')}</h2>
    <p class="muted-note">${escapeHTML(tr('basketHint'))}</p>
    <div class="basket-grid">
      ${state.basket.map((item, idx) => {
        const linkedStory = item.storyId && stories.get(item.storyId) && !state.hidden.includes(item.storyId) ? stories.get(item.storyId) : null;
        const langShort = item.lang.startsWith('sv') ? 'SV' : 'EN';
        return `<div class="basket-card">
          <div class="basket-top">
            <span class="lang-chip">${langShort}</span>
            <strong class="basket-word" lang="${escapeHTML(item.lang)}">${escapeHTML(item.clean)}</strong>
          </div>
          <div class="basket-actions">
            <button type="button" class="primary-soft" data-say="${idx}">${icon('volume')}${tr('sayWord')}</button>
            <button type="button" data-snail="${idx}">${icon('snail')}${tr('snailWord')}</button>
            ${linkedStory ? `<a class="story-jump" href="#story-${encodeURIComponent(linkedStory.id)}">${icon('book')}</a>` : ''}
            <button type="button" class="remove-btn" data-remove-word="${idx}" aria-label="${tr('removeWord')}">×</button>
          </div>
        </div>`;
      }).join('')}
    </div>`;
}

function renderShelf() {
  if (activeTab === 'basket') {
    renderBasket();
    return;
  }

  const langKey = currentLang().key;
  const available = visibleStories(langKey);
  if (!available.length) {
    $('content').innerHTML = `<p class="empty-state">${escapeHTML(tr('emptyLang'))}</p>`;
    return;
  }

  const values = [...new Set(available.map(s => s[langKey].value))];
  if (selectedValue && !values.includes(selectedValue)) selectedValue = '';

  const daily = available[Math.floor(Date.now() / 86400000) % available.length];
  const likedOnly = activeTab === 'liked';
  const showHero = !likedOnly && !selectedValue;

  const filtered = available.filter(s => {
    if (likedOnly) return state.likes.includes(s.id);
    if (selectedValue) return s[langKey].value === selectedValue;
    return s.id !== daily.id;
  });

  const filterBar = !likedOnly && values.length > 1 ? `
    <div class="value-filters" role="group" aria-label="${tr('exploreStories')}">
      <button type="button" class="filter-chip ${!selectedValue ? 'selected' : ''}" data-filter="">${tr('allValues')}</button>
      ${values.map(v => `<button type="button" class="filter-chip ${selectedValue === v ? 'selected' : ''}" data-filter="${escapeHTML(v)}">${escapeHTML(v)}</button>`).join('')}
    </div>` : '';

  $('content').innerHTML = `
    ${showHero ? `<section class="hero c${daily.art % 7}">
      ${illustration(daily)}
      <div class="intro">
        <div class="badge">${icon('sun', '#ffcc49')}${tr('storyOfDay')}</div>
        <h1>${escapeHTML(daily[langKey].title)}</h1>
        <a class="primary" href="#story-${encodeURIComponent(daily.id)}">${icon('book')}${tr('readStory')}</a>
      </div>
    </section>` : ''}
    ${!likedOnly && !selectedValue && !filtered.length ? '' : `
      <h2>${likedOnly ? tr('favourites') : tr('exploreStories')}</h2>
      ${filterBar}
      <div class="grid">${filtered.map(renderCard).join('')}</div>
      ${filtered.length ? '' : `<p class="empty-state">${escapeHTML(tr('emptyLikes'))}</p>`}
    `}`;
}

function updatePlayerButtons() {
  const listenBtn = $('listen');
  const echoBtn = $('echoBtn');
  if (!listenBtn || !echoBtn) return;

  const isCont = speechState.playing && speechState.mode === 'continuous';
  const isEcho = speechState.mode === 'echo' || speechState.mode === 'echo-wait';

  listenBtn.innerHTML = isCont
    ? `${icon('pause', 'currentColor')}${tr('pause')}`
    : `${icon('play', 'currentColor')}${speechState.position && !isEcho ? tr('resume') : tr('readAloud')}`;

  echoBtn.innerHTML = `${icon('echo')}${isEcho ? tr('stopEcho') : tr('echoMode')}`;
  echoBtn.ariaPressed = String(isEcho);
}

onSpeechChange(updatePlayerButtons);

function highlightWord(index, sentStart, sentEnd) {
  activeWordEl?.classList.remove('active');
  activeWordEl = words[index] || null;
  if (!activeWordEl) return;
  activeWordEl.classList.add('active');

  if (typeof sentStart === 'number' && typeof sentEnd === 'number' && (speechState.mode === 'echo' || speechState.mode === 'echo-wait')) {
    document.querySelectorAll('.word.echo-sentence').forEach(el => el.classList.remove('echo-sentence'));
    for (let i = sentStart; i < sentEnd; i++) words[i]?.classList.add('echo-sentence');
  }

  const player = $('player');
  const topBound = player ? player.offsetHeight + 8 : 60;
  const rect = activeWordEl.getBoundingClientRect();
  if (rect.top < topBound || rect.bottom > innerHeight - 80) {
    activeWordEl.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
}

function completeReadingReward(story) {
  stopAllAudio(true);
  const badgeKey = `${currentLang().bcp47}:${story.id}`;
  markDone(badgeKey);
  playFanfare();
  updateHeaderStats();
  const finishBtn = $('finish');
  if (finishBtn) {
    finishBtn.innerHTML = `${starFilled}${tr('wellRead')}`;
  }
  const masteryWrap = $('readerMastery');
  if (masteryWrap) masteryWrap.innerHTML = renderReaderMastery(story);
}

function renderReaderMastery(story) {
  const { items } = storyStars(story);
  return items.map(i => `<span class="mastery-pill ${i.earned ? 'earned' : ''}">${i.earned ? starFilled : starEmpty} ${escapeHTML(i.label)}</span>`).join('');
}

function beginContinuous(story, startIndex) {
  hideWordMagic();
  clearHighlights();
  startNarration({
    words,
    bcp47: currentLang().bcp47,
    rate: state.speed,
    startIndex,
    mode: 'continuous',
    onWord: idx => highlightWord(idx),
    onFinish: () => completeReadingReward(story),
    onError: showSpeechError
  });
}

function beginEcho(story) {
  hideWordMagic();
  clearHighlights();
  const echoBar = $('echoBar');
  if (echoBar) {
    echoBar.hidden = false;
    echoBar.innerHTML = `<span>${icon('echo')} ${escapeHTML(tr('echoListen'))}</span>`;
  }
  startNarration({
    words,
    bcp47: currentLang().bcp47,
    rate: state.speed,
    startIndex: 0,
    mode: 'echo',
    onWord: (idx, s, e) => highlightWord(idx, s, e),
    onEchoWait: ({ repeat, next }) => {
      activeWordEl?.classList.remove('active');
      if (!echoBar) return;
      echoBar.hidden = false;
      echoBar.innerHTML = `
        <strong>${escapeHTML(tr('echoYourTurn'))}</strong>
        <div class="echo-actions">
          <button type="button" id="echoRepeat">${icon('volume')}${tr('hearAgain')}</button>
          <button type="button" class="primary" id="echoNext">${tr('nextSentence')}</button>
        </div>`;
      $('echoRepeat').onclick = () => {
        echoBar.innerHTML = `<span>${icon('echo')} ${escapeHTML(tr('echoListen'))}</span>`;
        repeat();
      };
      $('echoNext').onclick = () => {
        echoBar.innerHTML = `<span>${icon('echo')} ${escapeHTML(tr('echoListen'))}</span>`;
        next();
      };
    },
    onFinish: () => completeReadingReward(story),
    onError: showSpeechError
  });
}

function openWordMagic(wordIndex, story) {
  const btn = words[wordIndex];
  if (!btn) return;
  const raw = btn.textContent;
  const clean = cleanToken(raw) || raw;
  const bcp47 = currentLang().bcp47;

  clearHighlights();
  activeWordEl = btn;
  activeWordEl.classList.add('active');
  playPop();
  speakWordText(clean, bcp47, state.speed, showSpeechError);

  const wm = $('wordMagic');
  function paintMagic() {
    const savedInBasket = inBasket(clean, bcp47);
    wm.hidden = false;
    wm.innerHTML = `
      <div class="wm-inner">
        <strong class="wm-word">${escapeHTML(clean)}</strong>
        <div class="wm-buttons">
          <button type="button" class="primary-soft" id="wmSay">${icon('volume')}${tr('sayWord')}</button>
          <button type="button" id="wmSnail">${icon('snail')}${tr('snailWord')}</button>
          <button type="button" id="wmFromHere">${icon('play', 'currentColor')}${tr('readFromHere')}</button>
          <button type="button" id="wmSave" aria-pressed="${savedInBasket}">${icon('basket')}${savedInBasket ? tr('savedWord') : tr('saveWord')}</button>
          <button type="button" class="ghost-close" id="wmClose" aria-label="${tr('close')}">×</button>
        </div>
      </div>`;
    $('wmSay').onclick = () => speakWordText(clean, bcp47, 0.88, showSpeechError);
    $('wmSnail').onclick = () => speakWordText(clean, bcp47, 0.48, showSpeechError);
    $('wmFromHere').onclick = () => beginContinuous(story, wordIndex);
    $('wmSave').onclick = () => {
      toggleBasketWord(clean, story.id, bcp47);
      playPop();
      renderTabs();
      paintMagic();
    };
    $('wmClose').onclick = () => {
      hideWordMagic();
      clearHighlights();
    };
  }
  paintMagic();
}

function renderReader(story) {
  stopAllAudio(true);
  hideWordMagic();
  const langKey = currentLang().key;
  const otherKey = otherLang().key;
  const block = story[langKey];
  const parallel = story[otherKey];
  const showPeek = Boolean(parallel && state.peek);

  const tokenize = p => p.split(/\s+/).filter(Boolean).map(w => `<button type="button" class="word">${escapeHTML(w)}</button>`).join(' ');
  const readDone = state.done.includes(`${currentLang().bcp47}:${story.id}`);
  const practiceDone = state.done.includes(`practice:${story.id}`);

  $('content').innerHTML = `<div class="reader c${story.art % 7}">
    <button type="button" id="back">${icon('back')}${activeTab === 'liked' ? tr('favourites') : tr('library')}</button>
    <div class="cover">
      ${illustration(story)}
      <div class="cover-body">
        <span class="tag">${escapeHTML(block.value)}</span>
        <h1>${escapeHTML(block.title)}</h1>
        <div id="readerMastery" class="mastery-row">${renderReaderMastery(story)}</div>
      </div>
      ${likeButton(story)}
    </div>
    <div id="player">
      <button type="button" class="primary" id="listen"></button>
      <button type="button" id="echoBtn"></button>
      <select id="speed" aria-label="${tr('speed')}">
        ${[0.65, 0.85, 1].map((r, i) => `<option value="${r}" ${state.speed === r ? 'selected' : ''}>${[tr('slow'), tr('gentle'), tr('normal')][i]}</option>`).join('')}
      </select>
      <button type="button" id="size" aria-label="${tr('largeText')}" aria-pressed="${state.large}">Aa</button>
      ${parallel ? `<button type="button" id="peekBtn" aria-pressed="${showPeek}">${icon('globe')}${showPeek ? tr('hideOther') : tr('peekOther')}</button>` : ''}
    </div>
    <div id="echoBar" class="echo-bar" hidden></div>
    <small class="reader-hint">${escapeHTML(tr('tapWordHint'))}</small>
    <section id="pages" class="${state.large ? 'large' : ''}">
      ${block.paragraphs.map((p, idx) => `
        <div class="para-group">
          <p>${tokenize(p)}</p>
          ${showPeek && parallel.paragraphs[idx] ? `<p class="peek-line" lang="${otherLang().bcp47}">${escapeHTML(parallel.paragraphs[idx])}</p>` : ''}
        </div>`).join('')}
      <div class="moral">
        <p>${tokenize(block.moral)}</p>
        ${showPeek && parallel.moral ? `<p class="peek-line" lang="${otherLang().bcp47}">${escapeHTML(parallel.moral)}</p>` : ''}
      </div>
    </section>
    <div id="practiceArea"></div>
    <div class="reader-footer">
      <button type="button" class="primary" id="finish">${starFilled}${readDone ? tr('wellRead') : tr('iFinished')}</button>
      <button type="button" class="secondary-cta" id="playGame">${icon('sparkle', '#f59e0b')}${practiceDone ? tr('practiceDone') : tr('playPractice')}</button>
      <button type="button" id="return">${tr('library')}</button>
    </div>
  </div>`;

  words = Array.from(document.querySelectorAll('#pages .word'));
  words.forEach((btn, idx) => {
    btn.onclick = () => openWordMagic(idx, story);
  });

  $('back').onclick = $('return').onclick = () => goHome(activeTab === 'basket' ? 'all' : activeTab);

  $('listen').onclick = () => {
    if (speechState.playing && speechState.mode === 'continuous') stopAllAudio(false);
    else beginContinuous(story);
  };

  $('echoBtn').onclick = () => {
    if (speechState.mode === 'echo' || speechState.mode === 'echo-wait') stopAllAudio(true);
    else beginEcho(story);
  };

  $('size').onclick = () => {
    state.large = $('pages').classList.toggle('large');
    $('size').ariaPressed = String(state.large);
    saveState();
  };

  $('speed').onchange = e => {
    state.speed = Number(e.target.value);
    saveState();
    if (speechState.playing && speechState.mode === 'continuous') beginContinuous(story);
  };

  const peekBtn = $('peekBtn');
  if (peekBtn) {
    peekBtn.onclick = () => {
      state.peek = !state.peek;
      saveState();
      renderReader(story);
    };
  }

  $('finish').onclick = () => completeReadingReward(story);

  $('playGame').onclick = () => {
    stopAllAudio(false);
    hideWordMagic();
    openPracticeGame(story, $('practiceArea'), () => {
      updateHeaderStats();
      const masteryWrap = $('readerMastery');
      if (masteryWrap) masteryWrap.innerHTML = renderReaderMastery(story);
      $('playGame').innerHTML = `${icon('sparkle', '#f59e0b')}${tr('practiceDone')}`;
    });
  };

  updatePlayerButtons();
}

export function render() {
  stopAllAudio(true);
  hideWordMagic();
  const id = currentStoryId();
  const story = id && !state.hidden.includes(id) ? stories.get(id) : null;
  const lang = currentLang();
  const block = story?.[lang.key];

  $('settings').ariaLabel = tr('settings');
  document.documentElement.lang = lang.bcp47;
  const tabTitle = activeTab === 'liked' ? tr('favourites') : activeTab === 'basket' ? tr('wordBasket') : tr('library');
  document.title = `TaleTree • ${block?.title || tabTitle}`;
  renderTabs();
  $('language').innerHTML = `${icon('globe')}${lang.label}${icon('down')}`;
  $('install').textContent = tr('install');
  updateHeaderStats();

  if (block) renderReader(story);
  else {
    if (id) history.replaceState(null, '', location.pathname + location.search);
    renderShelf();
  }
}

function goHome(tab = 'all') {
  activeTab = tab;
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  render();
  window.scrollTo(0, 0);
}

function openTreeModal() {
  const stars = state.done.length;
  const streak = activeStreak();
  const stage = treeStageInfo(stars, tr);
  showMessage(`
    <h2>${tr('treeTitle')}</h2>
    <p class="muted-note">${escapeHTML(tr('treeSubtitle'))}</p>
    ${livingTreeSvg(stars)}
    <div class="tree-stats">
      <div class="stat-box">${starFilled} <strong>${stars}</strong> <span>${tr('starsEarned')}</span></div>
      <div class="stat-box">${icon('flame', '#ff6b35')} <strong>${streak}</strong> <span>${tr('dayStreak')}</span></div>
    </div>
    <p class="stage-label"><strong>${escapeHTML(stage.stageName)}</strong> — ${escapeHTML(stage.hint)}</p>
  `);
}

function bindEvents() {
  $('home').onclick = () => {
    selectedValue = '';
    goHome('all');
  };

  $('tabs').onclick = e => {
    const btn = e.target.closest('[data-tab]');
    if (!btn) return;
    goHome(btn.dataset.tab);
  };

  window.onhashchange = () => {
    render();
    window.scrollTo(0, 0);
  };

  $('content').onclick = e => {
    const likeBtn = e.target.closest('[data-like]');
    if (likeBtn) {
      const id = likeBtn.dataset.like;
      const story = stories.get(id);
      if (!story) return;
      state.likes = state.likes.includes(id) ? state.likes.filter(x => x !== id) : [...state.likes, id];
      saveState();
      playPop();
      if (activeTab === 'liked' && !currentStoryId()) renderShelf();
      else likeBtn.outerHTML = likeButton(story);
      return;
    }

    const filterBtn = e.target.closest('[data-filter]');
    if (filterBtn) {
      selectedValue = filterBtn.dataset.filter;
      renderShelf();
      return;
    }

    const sayBtn = e.target.closest('[data-say]');
    if (sayBtn) {
      const item = state.basket[Number(sayBtn.dataset.say)];
      if (item) speakWordText(item.clean, item.lang, 0.88, showSpeechError);
      return;
    }

    const snailBtn = e.target.closest('[data-snail]');
    if (snailBtn) {
      const item = state.basket[Number(snailBtn.dataset.snail)];
      if (item) speakWordText(item.clean, item.lang, 0.48, showSpeechError);
      return;
    }

    const rmBtn = e.target.closest('[data-remove-word]');
    if (rmBtn) {
      removeBasketItem(Number(rmBtn.dataset.removeWord));
      renderTabs();
      renderBasket();
    }
  };

  $('language').onclick = () => {
    showMessage(`
      <h2>${tr('language')}</h2>
      <div class="lang-choices">
        ${LANGUAGES.map(l => `<button type="button" value="${l.index}" lang="${l.bcp47}" class="${state.lang === l.index ? 'selected' : ''}">${l.fullLabel}</button>`).join('')}
      </div>`);
    $('message').onclick = e => {
      const btn = e.target.closest('button[value]');
      if (!btn) return;
      state.lang = Number(btn.value);
      saveState();
      $('modal').close();
      const id = currentStoryId();
      if (id && !stories.get(id)?.[currentLang().key]) {
        goHome('all');
      } else {
        render();
      }
    };
  };

  $('modal').onclose = () => { $('message').onclick = null; };
  $('stars').onclick = openTreeModal;
  $('install').onclick = () => showMessage(`<h2>TaleTree</h2><p>${escapeHTML(tr('installGuide'))}</p>`);

  bindSettings({
    currentStoryId,
    onLibraryChange: ({ goHome: shouldGoHome }) => {
      if (shouldGoHome) goHome('all');
      else render();
    }
  });

  window.addEventListener('pagehide', () => stopAllAudio(false));
}

async function boot() {
  applyTheme(state.theme);
  bindEvents();
  const { storageError } = await initStore();
  render();
  if (storageError) {
    showMessage(`<p>${escapeHTML(tr('storageLoadError'))}</p>`);
  }
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('./sw.js').catch(err => {
      console.error(err);
      $('install').textContent = tr('offlineError');
    });
  }
}

boot();
