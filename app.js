import { JOKES } from './jokes.js';

const dateEl = document.getElementById('date-line');
const dateLabelEl = document.getElementById('date-label');
const setupEl = document.getElementById('setup');
const punchEl = document.getElementById('punchline');
const replayBtn = document.getElementById('replay');
const tapGate = document.getElementById('tap-gate');
const prevBtn = document.getElementById('prev-day');
const nextBtn = document.getElementById('next-day');
const dateBadge = document.querySelector('.date-badge');
const TTS_KEY = 'derek-daily-dad-joke-tts';

function localDateKey(d) {
  d = d || new Date();
  var y = d.getFullYear();
  var m = String(d.getMonth() + 1).padStart(2, '0');
  var day = String(d.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + day;
}

function dateFromKey(key) {
  var parts = key.split('-');
  return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
}

function shiftDateKey(key, days) {
  var d = dateFromKey(key);
  d.setDate(d.getDate() + days);
  return localDateKey(d);
}

function hashDate(key) {
  var h = 2166136261;
  for (var i = 0; i < key.length; i += 1) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function jokeForDate(key) {
  key = key || localDateKey();
  var index = hashDate(key) % JOKES.length;
  return { key: key, index: index, joke: JOKES[index] };
}

function formatDate(d) {
  d = d || new Date();
  return d.toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

var selectedKey = localDateKey();

function viewingToday() {
  return selectedKey === localDateKey();
}

function render() {
  var picked = jokeForDate(selectedKey);
  var today = viewingToday();
  dateEl.dateTime = picked.key;
  dateEl.textContent = formatDate(dateFromKey(selectedKey));
  dateLabelEl.textContent = today ? "Today's Date" : "This Day's Joke";
  dateBadge.classList.toggle('past', !today);
  setupEl.textContent = picked.joke.setup;
  punchEl.textContent = picked.joke.punchline;
  nextBtn.disabled = today;
  replayBtn.setAttribute(
    'aria-label',
    today
      ? "Replay today's dad joke in a deadpan voice"
      : "Replay this day's dad joke in a deadpan voice"
  );
}

function stepDay(delta) {
  var candidate = shiftDateKey(selectedKey, delta);
  if (delta > 0 && candidate > localDateKey()) return;
  if (candidate === selectedKey) return;
  selectedKey = candidate;
  render();
  if (alreadyUnlocked() && window.speechSynthesis) speakSelected();
}

function blandestVoice() {
  var voices = window.speechSynthesis ? speechSynthesis.getVoices() : [];
  if (!voices.length) return null;
  var english = voices.filter(function (v) {
    return /^en\b/i.test(v.lang) || /english/i.test(v.name);
  });
  var pool = english.length ? english : voices;
  var scored = pool.map(function (v) {
    var n = (v.name + ' ' + v.lang).toLowerCase();
    var score = 0;
    if (/en-us|en_us|en-gb|en_gb/.test(n)) score += 4;
    if (v.localService) score += 3;
    if (/david|mark|alex|fred|daniel|george|ravi|tom|zira|susan|samantha/.test(n)) score += 5;
    if (/google us english|microsoft david|microsoft mark/.test(n)) score += 6;
    if (/male/.test(n)) score += 2;
    if (/neural|enhanced|premium|expressive|natural|wavenet|studio|journey/.test(n)) score -= 12;
    if (/compact|fred/.test(n)) score += 3;
    return { v: v, score: score };
  });
  scored.sort(function (a, b) { return b.score - a.score; });
  return scored[0].v;
}

function applyDeadpan(utterance, voice) {
  utterance.voice = voice || null;
  utterance.lang = (voice && voice.lang) || 'en-US';
  utterance.pitch = 0;
  utterance.rate = 0.7;
  utterance.volume = 1;
}
var speaking = false;

function speakSelected() {
  if (!window.speechSynthesis) return false;
  var joke = jokeForDate(selectedKey).joke;
  var voice = blandestVoice();
  speechSynthesis.cancel();
  var setup = new SpeechSynthesisUtterance(joke.setup);
  var punch = new SpeechSynthesisUtterance(joke.punchline);
  applyDeadpan(setup, voice);
  applyDeadpan(punch, voice);
  setup.onend = function () {
    window.setTimeout(function () { speechSynthesis.speak(punch); }, 550);
  };
  punch.onend = function () { speaking = false; };
  setup.onerror = function () { speaking = false; };
  punch.onerror = function () { speaking = false; };
  speaking = true;
  speechSynthesis.speak(setup);
  return true;
}

function voicesReady() {
  return new Promise(function (resolve) {
    if (!window.speechSynthesis) { resolve(); return; }
    if (speechSynthesis.getVoices().length) { resolve(); return; }
    var done = function () {
      speechSynthesis.removeEventListener('voiceschanged', done);
      resolve();
    };
    speechSynthesis.addEventListener('voiceschanged', done);
    window.setTimeout(done, 800);
  });
}

function hideGate() { tapGate.hidden = true; }
function showGate() { tapGate.hidden = false; }

function unlockAndSpeak() {
  try { sessionStorage.setItem(TTS_KEY, '1'); } catch (e) {}
  hideGate();
  speakSelected();
}

function alreadyUnlocked() {
  try { return sessionStorage.getItem(TTS_KEY) === '1'; } catch (e) { return false; }
}
function tryAutoSpeak() {
  if (!window.speechSynthesis) { hideGate(); return; }
  if (alreadyUnlocked()) { hideGate(); speakSelected(); return; }
  var started = false;
  var joke = jokeForDate(selectedKey).joke;
  var voice = blandestVoice();
  var probe = new SpeechSynthesisUtterance(joke.setup);
  applyDeadpan(probe, voice);
  probe.onstart = function () {
    started = true;
    hideGate();
    try { sessionStorage.setItem(TTS_KEY, '1'); } catch (e) {}
    probe.onend = function () {
      window.setTimeout(function () {
        var punch = new SpeechSynthesisUtterance(joke.punchline);
        applyDeadpan(punch, blandestVoice());
        speechSynthesis.speak(punch);
      }, 550);
    };
  };
  probe.onerror = function () { started = false; };
  speechSynthesis.cancel();
  speechSynthesis.speak(probe);
  window.setTimeout(function () {
    if (!started && !speechSynthesis.speaking) {
      speechSynthesis.cancel();
      showGate();
    }
  }, 700);
}

function msUntilLocalMidnight() {
  var now = new Date();
  var next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 50);
  return Math.max(250, next.getTime() - now.getTime());
}

function armMidnightSwap() {
  var armedFor = localDateKey();
  window.setTimeout(function () {
    var newToday = localDateKey();
    if (newToday === armedFor) {
      armMidnightSwap();
      return;
    }
    if (selectedKey === armedFor) {
      if (speaking) speechSynthesis.cancel();
      selectedKey = newToday;
      render();
      if (alreadyUnlocked() && window.speechSynthesis) speakSelected();
    }
    armMidnightSwap();
  }, msUntilLocalMidnight());
}

prevBtn.addEventListener('click', function () { stepDay(-1); });
nextBtn.addEventListener('click', function () { stepDay(1); });
replayBtn.addEventListener('click', function () { unlockAndSpeak(); });
tapGate.addEventListener('click', function () { unlockAndSpeak(); });

document.addEventListener('keydown', function (e) {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'ArrowLeft') {
    e.preventDefault();
    stepDay(-1);
  } else if (e.key === 'ArrowRight') {
    if (!viewingToday()) {
      e.preventDefault();
      stepDay(1);
    }
  }
});

render();
armMidnightSwap();
voicesReady().then(tryAutoSpeak);
