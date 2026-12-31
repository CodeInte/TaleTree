const $ = id => document.getElementById(id);
const saved = JSON.parse(localStorage.getItem('taletree') || '{"lang":0,"likes":[],"done":[],"speed":0.85,"large":false}');
const save = () => localStorage.setItem('taletree', JSON.stringify(saved));
const text = (en, sv) => saved.lang ? sv : en;
const language = () => text('en-IN','sv-SE');
const icons = {
  book:'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20',
  heart:'M12 21C-6 10 5 -2 12 6C19 -2 30 10 12 21Z',
  star:'M12 2L15 8.5L22 9L17 14L18.4 21L12 17.5L5.6 21L7 14L2 9L9 8.5Z',
  globe:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M2 12H22M12 2Q3 12 12 22Q21 12 12 2',
  down:'M6 9L12 15L18 9', back:'M20 12H4M11 5L4 12L11 19',
  play:'M6 3L21 12L6 21Z', pause:'M6 4H9V20H6ZM15 4H18V20H15Z',
  clock:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M12 6V12L16 14',
  sun:'M18 12A6 6 0 1 1 6 12A6 6 0 1 1 18 12M12 1V3M12 21V23M1 12H3M21 12H23M4 4L6 6M18 18L20 20M4 20L6 18M18 6L20 4'
};
function icon(name, fill='none') {
  return `<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2" fill="${fill}"><path d="${icons[name]}"/></svg>`;
}
const star = icon('star','#ffbd25');
const library = () => text('Library','Bibliotek');
const favourites = () => text('Favourites','Favoriter');
let likedOnly = false;
const current = () => location.hash.match(/^#story-(\d+)$/)?.[1];
const key = id => `${language()}-${id}`;
const daily = Math.floor(Date.now()/86400000) % tales.length;
function updateStars() {
  $('stars').innerHTML = star + saved.done.length;
  $('stars').ariaLabel = text('My stars','Mina stjärnor') + ': ' + saved.done.length;
}
function likeButton(id) {
  const on = saved.likes.includes(id);
  return `<button class="like" data-like="${id}" aria-label="${favourites()}: ${tales[id][saved.lang][0]}" aria-pressed="${on}">${icon('heart',on?'currentColor':'none')}</button>`;
}
function card(id) {
  const [title,value,...parts] = tales[id][saved.lang];
  const minutes = Math.ceil(parts.join(' ').split(/\s+/).length / 65);
  return `<article class="card c${id}">
    <a href="#story-${id}">${scene(id)}
      <div class="info"><h3>${title}</h3>
      <div class="meta"><span class="tag">${value}</span>${saved.done.includes(key(id))?star:''}${icon('clock')}${minutes} min</div></div>
    </a>${likeButton(id)}</article>`;
}
function shelf() {
  const ids = tales.map((_,i)=>i).filter(i=>likedOnly?saved.likes.includes(i):i!==daily);
  $('content').innerHTML = (likedOnly?'':`<section class="hero c${daily}">
    ${scene(daily)}<div class="intro">
    <div class="badge">${icon('sun','#ffcc49')}${text('Story of the day','Dagens saga')}</div>
    <h1>${tales[daily][saved.lang][0]}</h1>
    <a class="primary" href="#story-${daily}">${icon('book')}${text('Read story','Läs sagan')}</a>
    </div></section>`)+
    `<h2>${likedOnly?favourites():text('Explore stories','Upptäck sagor')}</h2>
    <div class="grid">${ids.map(card).join('')}</div>`+
    (ids.length?'':`<p>${text('Tap a heart to save a story here.','Tryck på ett hjärta för att spara en saga här.')}</p>`);
}
function render() {
  stop();
  const id = Number(current());
  const story = tales[id]?.[saved.lang];
  document.documentElement.lang = language();
  document.title = `TaleTree • ${story?.[0] || (likedOnly?favourites():library())}`;
  $('tabs').innerHTML = `<button id="all" class="${!likedOnly?'selected':''}">${icon('book')}${library()}</button>
    <button id="liked" class="${likedOnly?'selected':''}">${icon('heart')}${favourites()}</button>`;
  $('all').onclick = () => home(false);
  $('liked').onclick = () => home(true);
  $('language').innerHTML = icon('globe')+text('English','Svenska')+icon('down');
  $('install').textContent = text('Install TaleTree','Installera TaleTree');
  updateStars();
  if (story) reader(id,story);
  else shelf();
}
function home(likes) {
  likedOnly = likes;
  if (location.hash) history.replaceState(null,'',location.pathname+location.search);
  render();
  window.scrollTo(0,0);
}
$('home').onclick = () => home(false);
window.onhashchange = () => { render(); window.scrollTo(0,0); };
$('content').onclick = e => {
  const button = e.target.closest('[data-like]');
  if (!button) return;
  const id = Number(button.dataset.like);
  saved.likes = saved.likes.includes(id)?saved.likes.filter(n=>n!==id):[...saved.likes,id];
  save();
  if (likedOnly && !current()) shelf();
  else button.outerHTML = likeButton(id);
};
function message(html) {
  stop();
  $('message').innerHTML = html;
  $('modal').showModal();
}
$('language').onclick = () => {
  message(`<h2>${text('Language','Språk')}</h2><button value="0" lang="en-IN">English (India)</button><button value="1" lang="sv">Svenska</button>`);
  $('message').onclick = e => {
    if (!e.target.matches('button')) return;
    saved.lang = Number(e.target.value);
    save();
    render();
  };
};
$('modal').onclose = () => { $('message').onclick = null; };
$('stars').onclick = () => message(`<h2>${star} ${saved.done.length} / ${tales.length*2}</h2>`+
  text('Finish each story in both languages to collect two stars.','Läs klart varje saga på båda språken för att få två stjärnor.'));
$('install').onclick = () => message('<h2>TaleTree</h2>'+text(
  'In Chrome on Android, tap ⋮ → Add to Home screen → Install. Download English (India) and Swedish voices in Android’s text-to-speech settings for offline listening.',
  'Öppna i Chrome på Android. Tryck på ⋮ → Lägg till på startskärmen → Installera. Hämta svenska och engelska (Indien) i Androids inställningar för text till tal för att lyssna offline.'));

const synth = window.speechSynthesis;
let session = 0, timer, activeWord, playing = false, position = 0, words = [];
function controls() {
  if (!$('listen')) return;
  $('listen').innerHTML = playing ? icon('pause','currentColor')+text('Pause','Pausa'):
    icon('play','currentColor')+(position?text('Resume','Fortsätt'):text('Read aloud','Lyssna'));
}
function stop() {
  session++;
  clearTimeout(timer);
  synth?.cancel();
  playing = false;
  activeWord?.classList.remove('active');
  controls();
}
function highlight(index) {
  activeWord?.classList.remove('active');
  activeWord = words[index];
  activeWord.classList.add('active');
  const rect = activeWord.getBoundingClientRect();
  if (rect.top < $('player').offsetHeight || rect.bottom > innerHeight-12)
    activeWord.scrollIntoView({block:'center'});
}
function speechError() {
  message(text('Could not play audio. Check your device’s text-to-speech voice for English (India).',
    'Kunde inte spela upp ljudet. Kontrollera att en svensk röst finns för text till tal.'));
}
function speak(single) {
  stop();
  if (!synth || !window.SpeechSynthesisUtterance) return speechError();
  const run = session;
  playing = single === undefined;
  controls();
  const voice = synth.getVoices().filter(v=>v.lang.replace('_','-').toLowerCase()===language().toLowerCase())
    .sort((a,b)=>Number(b.localService)-Number(a.localService))[0];
  function next() {
    if (run!==session) return;
    const start = single ?? position;
    let end = start+1;
    while (playing && end<words.length && !/[.!?]”?$/.test(words[end-1].textContent)) end++;
    const tokens = words.slice(start,end).map(w=>w.textContent);
    const utter = new SpeechSynthesisUtterance(playing?tokens.join(' '):tokens[0].replace(/[^\p{L}’]/gu,''));
    utter.lang = language();
    if (voice) utter.voice = voice;
    utter.rate = saved.speed;
    let timed = false;
    function mark(n) {
      if (playing) position = start+n;
      highlight(start+n);
    }
    // Some Android voices emit no word boundaries, or just one at index zero.
    function estimate(n) {
      if (run!==session || timed) return;
      mark(n);
      if (n+1<tokens.length) timer = setTimeout(()=>estimate(n+1),(185+tokens[n].length*45)/utter.rate);
    }
    utter.onstart = () => estimate(0);
    utter.onboundary = e => {
      if (run!==session || !e.charIndex || e.name==='sentence') return;
      timed = true;
      clearTimeout(timer);
      const offset = utter.text.slice(0,e.charIndex).split(' ').length-1;
      mark(Math.min(offset,tokens.length-1));
    };
    utter.onerror = () => { if (run===session) speechError(); };
    utter.onend = () => {
      if (run!==session) return;
      clearTimeout(timer);
      if (!playing) return stop();
      if (end===words.length) {
        position = 0;
        stop();
        finish();
      } else {
        position = end;
        next();
      }
    };
    synth.speak(utter);
  }
  timer = setTimeout(next,30);
}
function finish() {
  stop();
  position = 0;
  controls();
  const id = key(current());
  if (!saved.done.includes(id)) {
    saved.done.push(id);
    save();
    updateStars();
  }
  $('finish').innerHTML = star+text('Well read!','Bra läst!');
  $('finish').scrollIntoView({block:'nearest'});
}
function reader(id,[title,value,...paragraphs]) {
  position = 0;
  const moral = paragraphs.pop();
  const tokens = p => p.split(' ').map(w=>`<button class="word">${w}</button>`).join(' ');
  $('content').innerHTML = `<div class="reader c${id}">
    <button id="back">${icon('back')}${likedOnly?favourites():library()}</button>
    <div class="cover">${scene(id)}<div><span class="tag">${value}</span><h1>${title}</h1></div>${likeButton(id)}</div>
    <div id="player">
      <button class="primary" id="listen"></button>
      <select id="speed" aria-label="${text('Speed','Hastighet')}">${[.65,.85,1].map((r,i)=>`<option value="${r}" ${saved.speed===r?'selected':''}>${text(['Slow','Gentle','Normal'][i],['Sakta','Lugnt','Normalt'][i])}</option>`).join('')}</select>
      <button id="size" aria-label="${text('Large text','Stor text')}" aria-pressed="${saved.large}">Aa</button>
    </div>
    <small>${text('Tap any word to hear it.','Tryck på ett ord för att höra det.')}</small>
    <section id="pages" class="${saved.large?'large':''}">${paragraphs.map(p=>`<p>${tokens(p)}</p>`).join('')}
      <p class="moral">${tokens(moral)}</p></section>
    <button class="primary" id="finish">${star}${text('I finished!','Jag har läst klart!')}</button>
    <button id="return">${library()}</button></div>`;
  words = Array.from(document.querySelectorAll('.word'));
  words.forEach((button,i)=>button.onclick=()=>speak(i));
  $('back').onclick = $('return').onclick = () => home(likedOnly);
  $('listen').onclick = () => playing?stop():speak();
  $('size').onclick = () => {
    saved.large = $('pages').classList.toggle('large');
    $('size').ariaPressed = String(saved.large);
    save();
  };
  $('speed').onchange = e => {
    saved.speed = Number(e.target.value);
    save();
    if (playing) speak();
  };
  controls();
}
window.addEventListener('pagehide',stop);
render();
if ('serviceWorker' in navigator && location.protocol!=='file:') {
  navigator.serviceWorker.register('./sw.js').catch(error=>{
    console.error(error);
    $('install').textContent = text('Offline setup failed. Reload to retry.','Offlinefel. Ladda om sidan.');
  });
}
