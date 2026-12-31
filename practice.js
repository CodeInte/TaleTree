import { state, currentLang, tr, markDone, cleanToken } from './store.js';
import { speakWordText, playPop, playSuccess, playFanfare, playGentleError } from './audio.js';
import { icon } from './art.js';

const FALLBACK_WORDS = {
  en: ['happy', 'water', 'friend', 'little', 'green', 'sunny'],
  sv: ['vatten', 'liten', 'vänner', 'gröna', 'lugnt', 'modig']
};

function shuffle(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (arr.length > 1 && arr.every((item, idx) => item === list[idx])) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  return arr;
}

function escapeHTML(v) {
  return String(v).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function extractSightWords(block, langKey) {
  const raw = [...block.paragraphs, block.moral].join(' ').split(/\s+/);
  const seen = new Set();
  const unique = [];
  for (const token of raw) {
    const clean = cleanToken(token);
    const key = clean.toLowerCase();
    if (clean.length >= 3 && /^\p{L}+$/u.test(clean) && !seen.has(key)) {
      seen.add(key);
      unique.push(clean);
    }
  }
  for (const fb of FALLBACK_WORDS[langKey] || FALLBACK_WORDS.en) {
    if (unique.length >= 6) break;
    if (!seen.has(fb.toLowerCase())) {
      seen.add(fb.toLowerCase());
      unique.push(fb);
    }
  }
  return unique;
}

function buildMoralChunks(moral) {
  const rawWords = moral.trim().split(/\s+/).filter(Boolean);
  if (rawWords.length <= 7) return rawWords;
  const chunks = [];
  for (let i = 0; i < rawWords.length; i += 2) {
    chunks.push(rawWords.slice(i, i + 2).join(' '));
  }
  return chunks;
}

export function openPracticeGame(story, container, onComplete) {
  const lang = currentLang();
  const block = story[lang.key];
  if (!block) return;

  const pool = shuffle(extractSightWords(block, lang.key));
  const targets = pool.slice(0, 2);
  const moralChunks = buildMoralChunks(block.moral);
  let step = 0; // 0, 1 = Listen & Catch; 2 = Moral Scramble

  function renderCatchRound(roundIdx) {
    const target = targets[roundIdx];
    const distractors = shuffle(pool.filter(w => w.toLowerCase() !== target.toLowerCase())).slice(0, 3);
    const choices = shuffle([target, ...distractors]);

    container.innerHTML = `
      <div class="practice-card">
        <div class="practice-head">
          <span class="badge">${icon('sparkle', '#f59e0b')} ${tr('practiceTitle')} • ${roundIdx + 1} / 3</span>
          <button type="button" class="ghost-close" data-close-game aria-label="${tr('close')}">×</button>
        </div>
        <h3>${tr('listenCatch')}</h3>
        <p>${tr('listenPrompt')}</p>
        <div class="listen-controls">
          <button type="button" class="primary" id="replayWord">${icon('volume')} ${tr('hearWord')}</button>
          <button type="button" id="snailTarget">${icon('snail')} ${tr('snailWord')}</button>
        </div>
        <div class="choice-grid">
          ${choices.map((w, idx) => `<button type="button" class="choice-pill" data-idx="${idx}" data-word="${escapeHTML(w)}">${escapeHTML(w)}</button>`).join('')}
        </div>
      </div>`;

    const speakTarget = (rate = 0.85) => speakWordText(target, lang.bcp47, rate);
    container.querySelector('#replayWord').onclick = () => speakTarget(0.85);
    container.querySelector('#snailTarget').onclick = () => speakTarget(0.48);
    container.querySelector('[data-close-game]').onclick = () => { container.innerHTML = ''; };

    container.querySelectorAll('.choice-pill').forEach(btn => {
      btn.onclick = () => {
        if (btn.disabled) return;
        if (btn.dataset.word.toLowerCase() === target.toLowerCase()) {
          btn.classList.add('correct');
          playPop();
          speakWordText(target, lang.bcp47, 0.9);
          setTimeout(() => {
            step++;
            nextStep();
          }, 550);
        } else {
          btn.classList.add('wrong');
          btn.disabled = true;
          playGentleError();
        }
      };
    });

    speakTarget(0.82);
  }

  function renderScrambleRound() {
    let available = shuffle(moralChunks.map((text, id) => ({ id, text })));
    let placed = [];

    function paint() {
      container.innerHTML = `
        <div class="practice-card">
          <div class="practice-head">
            <span class="badge">${icon('sparkle', '#f59e0b')} ${tr('practiceTitle')} • 3 / 3</span>
            <button type="button" class="ghost-close" data-close-game aria-label="${tr('close')}">×</button>
          </div>
          <h3>${tr('moralScramble')}</h3>
          <p>${tr('scramblePrompt')}</p>
          <div class="scramble-answer" aria-live="polite">
            ${placed.map(t => `<span class="tile placed">${escapeHTML(t.text)}</span>`).join(' ')}
            ${placed.length < moralChunks.length ? '<span class="tile-slot">…</span>' : ''}
          </div>
          <div class="scramble-bank">
            ${available.map(t => `<button type="button" class="tile" data-tile="${t.id}">${escapeHTML(t.text)}</button>`).join('')}
          </div>
          ${placed.length ? `<button type="button" id="resetScramble">${tr('clearTiles')}</button>` : ''}
        </div>`;

      container.querySelector('[data-close-game]').onclick = () => { container.innerHTML = ''; };
      const resetBtn = container.querySelector('#resetScramble');
      if (resetBtn) {
        resetBtn.onclick = () => {
          available = shuffle(moralChunks.map((text, id) => ({ id, text })));
          placed = [];
          paint();
        };
      }

      container.querySelectorAll('[data-tile]').forEach(btn => {
        btn.onclick = () => {
          const tileId = Number(btn.dataset.tile);
          const chosen = available.find(x => x.id === tileId);
          const expectedText = moralChunks[placed.length];
          if (chosen && chosen.text === expectedText) {
            playPop();
            placed.push(chosen);
            available = available.filter(x => x.id !== tileId);
            if (placed.length === moralChunks.length) {
              finishPractice();
            } else {
              paint();
            }
          } else {
            btn.classList.remove('wrong');
            void btn.offsetWidth;
            btn.classList.add('wrong');
            playGentleError();
          }
        };
      });
    }

    paint();
  }

  function finishPractice() {
    const newlyEarned = markDone(`practice:${story.id}`);
    playFanfare();
    speakWordText(block.moral, lang.bcp47, state.speed);
    container.innerHTML = `
      <div class="practice-card celebrate">
        <div class="big-stars">${icon('star', '#ffbd25')}${icon('star', '#ffbd25')}${icon('star', '#ffbd25')}</div>
        <h3>${tr('greatJob')}</h3>
        <p class="moral">${escapeHTML(block.moral)}</p>
        <button type="button" class="primary" id="doneGame">${tr('backToStory')}</button>
      </div>`;
    container.querySelector('#doneGame').onclick = () => {
      container.innerHTML = '';
    };
    onComplete?.(newlyEarned);
  }

  function nextStep() {
    if (step < targets.length) renderCatchRound(step);
    else renderScrambleRound();
  }

  playSuccess();
  nextStep();
  container.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
