import { state, cleanToken } from './store.js';

let audioCtx = null;
function getAudioCtx() {
  if (!state.sound) return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
}

function tone(freq, duration = 0.14, delay = 0, type = 'triangle', gainPeak = 0.12) {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.001, start);
  gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export function playPop() {
  tone(523.25, 0.1, 0, 'sine', 0.11);
  tone(659.25, 0.12, 0.04, 'triangle', 0.09);
}

export function playSuccess() {
  tone(523.25, 0.12, 0);
  tone(659.25, 0.12, 0.08);
  tone(783.99, 0.2, 0.16);
}

export function playFanfare() {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.22, i * 0.09, 'triangle', 0.13));
}

export function playGentleError() {
  tone(260, 0.14, 0, 'sine', 0.08);
  tone(220, 0.16, 0.08, 'sine', 0.07);
}

let wakeLockSentinel = null;
async function acquireWakeLock() {
  try {
    if ('wakeLock' in navigator && !wakeLockSentinel) {
      wakeLockSentinel = await navigator.wakeLock.request('screen');
      wakeLockSentinel.addEventListener('release', () => { wakeLockSentinel = null; });
    }
  } catch {}
}

function releaseWakeLock() {
  if (wakeLockSentinel) {
    wakeLockSentinel.release().catch(() => {});
    wakeLockSentinel = null;
  }
}

const synth = window.speechSynthesis;
let session = 0;
let timer = null;
let statusListener = null;

export const speechState = {
  playing: false,
  mode: 'idle', // 'idle' | 'continuous' | 'echo' | 'echo-wait' | 'word'
  position: 0
};

export function onSpeechChange(fn) {
  statusListener = fn;
}

function notify() {
  statusListener?.(speechState);
}

export function stopSpeech(resetPos = false) {
  session++;
  clearTimeout(timer);
  synth?.cancel();
  speechState.playing = false;
  speechState.mode = 'idle';
  if (resetPos) speechState.position = 0;
  releaseWakeLock();
  notify();
}

function pickVoice(bcp47) {
  if (!synth) return null;
  const target = bcp47.toLowerCase();
  const prefix = target.split('-')[0];
  const voices = synth.getVoices();
  const exact = voices.filter(v => v.lang.replace('_', '-').toLowerCase() === target);
  const pool = exact.length ? exact : voices.filter(v => v.lang.toLowerCase().startsWith(prefix));
  return pool.sort((a, b) => Number(b.localService) - Number(a.localService))[0] || null;
}

export function speakWordText(rawWord, bcp47, rate = 0.85, onError) {
  stopSpeech(false);
  if (!synth || !window.SpeechSynthesisUtterance) {
    onError?.();
    return;
  }
  const word = cleanToken(rawWord) || rawWord;
  const run = session;
  speechState.playing = true;
  speechState.mode = 'word';
  notify();

  timer = setTimeout(() => {
    if (run !== session) return;
    const utter = new SpeechSynthesisUtterance(word);
    utter.lang = bcp47;
    const voice = pickVoice(bcp47);
    if (voice) utter.voice = voice;
    utter.rate = rate;
    utter.onerror = () => {
      if (run === session) {
        stopSpeech(false);
        onError?.();
      }
    };
    utter.onend = () => {
      if (run === session) stopSpeech(false);
    };
    synth.speak(utter);
  }, 25);
}

export function startNarration({
  words,
  bcp47,
  rate = 0.85,
  startIndex,
  mode = 'continuous',
  onWord,
  onEchoWait,
  onFinish,
  onError
}) {
  stopSpeech(false);
  if (!synth || !window.SpeechSynthesisUtterance || !words.length) {
    onError?.();
    return;
  }
  const run = session;
  speechState.playing = true;
  speechState.mode = mode;
  if (typeof startIndex === 'number') speechState.position = startIndex;
  if (speechState.position >= words.length) speechState.position = 0;
  acquireWakeLock();
  notify();

  const voice = pickVoice(bcp47);

  function speakSentence(start) {
    if (run !== session) return;
    let end = start + 1;
    while (end < words.length && !/[.!?][”"']*$/.test(words[end - 1].textContent)) end++;
    const tokens = words.slice(start, end).map(w => w.textContent);
    const utter = new SpeechSynthesisUtterance(tokens.join(' '));
    utter.lang = bcp47;
    if (voice) utter.voice = voice;
    utter.rate = rate;

    let timed = false;
    function mark(offset) {
      const idx = Math.min(start + offset, end - 1);
      speechState.position = idx;
      onWord?.(idx, start, end);
    }

    function estimate(n) {
      if (run !== session || timed) return;
      mark(n);
      if (n + 1 < tokens.length) {
        timer = setTimeout(() => estimate(n + 1), (185 + tokens[n].length * 45) / utter.rate);
      }
    }

    utter.onstart = () => estimate(0);
    utter.onboundary = e => {
      if (run !== session || !e.charIndex || e.name === 'sentence') return;
      timed = true;
      clearTimeout(timer);
      const offset = utter.text.slice(0, e.charIndex).split(' ').length - 1;
      mark(Math.min(offset, tokens.length - 1));
    };
    utter.onerror = () => {
      if (run === session) {
        stopSpeech(false);
        onError?.();
      }
    };
    utter.onend = () => {
      if (run !== session) return;
      clearTimeout(timer);
      if (mode === 'echo') {
        speechState.mode = 'echo-wait';
        notify();
        onEchoWait?.({
          start,
          end,
          isLast: end >= words.length,
          repeat: () => {
            if (run !== session) return;
            speechState.mode = 'echo';
            notify();
            speakSentence(start);
          },
          next: () => {
            if (run !== session) return;
            if (end >= words.length) {
              stopSpeech(true);
              onFinish?.();
            } else {
              speechState.position = end;
              speechState.mode = 'echo';
              notify();
              speakSentence(end);
            }
          }
        });
        return;
      }

      if (end >= words.length) {
        stopSpeech(true);
        onFinish?.();
      } else {
        speechState.position = end;
        speakSentence(end);
      }
    };
    synth.speak(utter);
  }

  timer = setTimeout(() => speakSentence(speechState.position), 30);
}
