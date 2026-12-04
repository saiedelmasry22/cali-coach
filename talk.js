import { TalkingHead } from './talkinghead.mjs';
import { LipsyncAr } from './lipsync-ar.mjs';

const $ = s => document.querySelector(s);
const store = {
  get(k, d) { try { const v = localStorage.getItem('cali.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('cali.' + k, JSON.stringify(v)); } catch (e) {} }
};

let head = null;
const arLip = new LipsyncAr();
let hist = [];           // Gemini conversation history
let busy = false;        // a Gemini round is in flight
let rec = null;          // SpeechRecognition
let listening = false;

// ---------- UI ----------
function status(s) { $('#status').textContent = s || ''; }
function addMsg(cls, text) {
  const d = document.createElement('div');
  d.className = 'msg ' + cls; d.textContent = text;
  $('#chat').appendChild(d);
  $('#chat').scrollTop = $('#chat').scrollHeight;
  while ($('#chat').children.length > 30) $('#chat').firstChild.remove();
}

// ---------- voices ----------
let voices = [];
function loadVoices() { try { voices = speechSynthesis.getVoices() || []; } catch (e) { voices = []; } }
function arVoices() { return voices.filter(v => (v.lang || '').replace('_', '-').toLowerCase().startsWith('ar')); }
function pickVoice() {
  const sel = store.get('voiceURI', null);
  const ar = arVoices();
  if (sel) { const v = voices.find(x => x.voiceURI === sel); if (v) return v; }
  return ar.find(v => /google/i.test(v.name) && /eg/i.test(v.lang))
      || ar.find(v => /google/i.test(v.name))
      || ar.find(v => /eg/i.test(v.lang)) || ar[0] || null;
}
function fillVoiceSel() {
  const s = $('#voiceSel');
  const ar = arVoices();
  s.innerHTML = '';
  if (!ar.length) { s.innerHTML = '<option value="">لا يوجد صوت عربي على هذا الجهاز</option>'; return; }
  const cur = pickVoice();
  ar.forEach(v => {
    const o = document.createElement('option');
    o.value = v.voiceURI; o.textContent = v.name + ' (' + v.lang + ')';
    if (cur && v.voiceURI === cur.voiceURI) o.selected = true;
    s.appendChild(o);
  });
}

// ---------- gaze helper ----------
// TalkingHead's lookAtCamera pitches the head down with this model/camera,
// so we aim a bit above screen center: upright, confident eye contact.
function lookUser(ms) {
  if (!head) return;
  try { head.lookAt(window.innerWidth / 2, window.innerHeight * 0.12, ms); } catch (e) {}
}
// idle drift pulls this model's head down, so keep re-aiming gently.
setInterval(() => { if (head) lookUser(1800); }, 2200);

// ---------- lip-sync driver ----------
// Pushes viseme animations into TalkingHead's animation queue, timed either
// by SpeechSynthesis word-boundary events or by estimate.
function scheduleWord(word, startMs) {
  const clean = arLip.preProcessText(word);
  if (!clean) return startMs + 60;
  const val = arLip.wordsToVisemes(clean);
  if (!val || !val.visemes.length) return startMs + 60 * [...word].length;
  const total = val.times[val.times.length - 1] + val.durations[val.durations.length - 1];
  const wordDur = Math.max(130, [...clean].length * 70);
  val.visemes.forEach((v, j) => {
    const t0 = startMs + (val.times[j] / total) * wordDur;
    const t1 = t0 + Math.max(50, (val.durations[j] / total) * wordDur);
    head.animQueue.push({
      template: { name: 'viseme' },
      ts: [Math.max(head.animClock, t0 - 45), t0, t1],
      vs: { ['viseme_' + v]: [null, (v === 'PP' || v === 'FF') ? 0.85 : 0.6, 0] }
    });
  });
  return startMs + wordDur + 35;
}

function speak(text) {
  if (!text.trim()) return;
  addMsg('c', text);
  // lively delivery: eyes on the user + an occasional hand gesture
  const wcount = text.split(/\s+/).filter(Boolean).length;
  if (head) {
    try { head.setMood('happy'); } catch (e) {}
    lookUser(Math.min(9000, 1500 + wcount * 350));
    if (wcount >= 3 && Math.random() < 0.6) {
      const g = ['handup', 'side', 'index', 'thumbup'][(Math.random() * 4) | 0];
      try { head.playGesture(g, 1.8, Math.random() < 0.5, 500); } catch (e) {}
    }
  }
  const u = new SpeechSynthesisUtterance(text);
  const v = pickVoice();
  if (v) { u.voice = v; u.lang = v.lang; } else { u.lang = 'ar-EG'; }
  u.rate = 1.0; u.pitch = 0.9; u.volume = 1;

  const words = text.split(/\s+/).filter(Boolean);
  let nextIdx = 0, gotBoundary = false;
  const estAll = () => {
    let t = head.animClock + 60;
    for (let i = nextIdx; i < words.length; i++) t = scheduleWord(words[i], t);
    nextIdx = words.length;
  };
  u.onstart = () => { setTimeout(() => { if (!gotBoundary) estAll(); }, 260); };
  u.onboundary = (e) => {
    if (e.charIndex === undefined) return;
    gotBoundary = true;
    const ci = e.charIndex;
    let acc = 0;
    for (let i = 0; i < words.length; i++) {
      const st = text.indexOf(words[i], acc);
      if (st === ci) {
        if (i >= nextIdx) { scheduleWord(words[i], head.animClock + 40); nextIdx = i + 1; }
        return;
      }
      acc = (st < 0 ? acc : st + words[i].length);
    }
  };
  u.onend = () => { setTimeout(() => { if (!gotBoundary && nextIdx < words.length) estAll(); }, 200); };
  speechSynthesis.speak(u);
}

function stopSpeaking() {
  try { speechSynthesis.cancel(); } catch (e) {}
}

// ---------- app context for the coach ----------
function appContext() {
  try {
    const p = store.get('profile', null);
    const h = store.get('history', []);
    let s = '';
    if (p) s += `بيانات المتدرب: العمر ${p.age || '?'} سنة، الوزن ${p.weight || '?'} كجم، الطول ${p.height || '?'} سم، المستوى ${p.level || 'مبتدئ'}.\n`;
    if (h.length) {
      const last = h.slice(-3).map(x => `${x.ex}: ${x.good || 0} صحيحة من ${(x.good || 0) + (x.bad || 0)}`).join('، ');
      s += `آخر تمارينه: ${last}. إجمالي الجلسات: ${h.length}.\n`;
    }
    return s;
  } catch (e) { return ''; }
}

const SYS = `أنت «كابتن كالي»، مدرب كلستنكس (تمارين وزن الجسم) مصري ودود وخبير، بتتكلم بالعامية المصرية البسيطة. المستخدم اسمه سعيد.
قواعد: ردودك قصيرة جداً (جملة أو اتنين، ٤٠ كلمة كحد أقصى). ممنوع إيموجي أو نجوم أو رموز تنسيق، لأن ردك هيتقال بصوت عالي. شجّع سعيد وادعمه. لو السؤال عن التمرين أو الصحة جاوب كمدرب مسؤول وحذّر باختصار عند الخطر. لو عن أي موضوع تاني جاوب كصديق باختصار. لو مش عارف، قول مش متأكد.
` + appContext();

// ---------- Gemini streaming ----------
const MODELS = ['gemini-3.5-flash-lite', 'gemini-3.8-flash']; // 2.x retired for new keys (Google, Dec 2026)
let modelIdx = 0;

// ---------- free relay (no key needed) ----------
const RELAY_W = 'https://cali-relay.saiedelmasry22.workers.dev/';
const RELAY = 'https://script.google.com/macros/s/AKfycbw5OKTPggqQFUkuKUfBrn1jNw23hQ-aJaog7fKZsP_lyqaKLZzQja4kATq4QZJiOG0Y/exec';

function relayParams(extra) {
  const h = hist.slice(-4).map(m => [m.role === 'model' ? 'a' : 'u', (m.parts[0].text || '').slice(0, 300)]);
  const params = new URLSearchParams(Object.assign({ q: (extra || '').slice(0, 800), h: JSON.stringify(h) }, {}));
  const ctx = appContext(); if (ctx.trim()) params.set('c', ctx.slice(0, 400));
  return params;
}

function relayError(code) {
  const c = String(code || 'UNKNOWN');
  if (c === 'daily_limit') return new Error('الحد اليومي المجاني خلص. جرب بكرة. [CAP]');
  if (c === 'gemini_429') return new Error('الخدمة زحمة دلوقتي. جرب بعد دقيقة. [G429]');
  if (/^gemini_/.test(c)) return new Error('مشكلة في الخدمة. جرب تاني. [' + c.replace('gemini_', 'G') + ']');
  if (c === 'no_server_key') return new Error('الخدمة مش مظبوطة. قول لسعيد يكلمني. [SRV-KEY]');
  if (c === 'NET') return new Error('مفيش اتصال بالخدمة من الشبكة دي. [NET]');
  if (c === 'TIME') return new Error('الشبكة بطيئة أو الخدمة بتاخد وقت. جرب تاني. [TIME]');
  if (c === 'BLOCK') return new Error('المتصفح حجب الاتصال بالخدمة. جرب كروم. [BLOCK]');
  return new Error('مشكلة مؤقتة في الخدمة. جرب تاني. [' + c.slice(0, 20) + ']');
}

async function askRelayFetch(text, base) {
  base = base || RELAY;
  const ctrl = new AbortController();
  const to = setTimeout(() => ctrl.abort(), 20000);
  let res;
  try { res = await fetch(base + '?' + relayParams(text).toString(), { signal: ctrl.signal, redirect: 'follow' }); }
  catch (e) { clearTimeout(to); throw relayError(e.name === 'AbortError' ? 'TIME' : 'NET'); }
  clearTimeout(to);
  if (!res.ok) throw relayError('HTTP' + res.status);
  let o;
  try { o = await res.json(); } catch (e) { throw relayError('BLOCK'); }
  if (o && o.reply) return o.reply;
  throw relayError(o && o.error ? o.error : 'EMPTY');
}

function askRelayJsonp(text) {
  return new Promise((resolve, reject) => {
    const cb = 'caliCb' + Date.now() + Math.floor(Math.random() * 1000);
    const params = relayParams(text); params.set('cb', cb);
    const s = document.createElement('script');
    let loaded = false;
    const to = setTimeout(() => { cleanup(); reject(new Error('TIME')); }, 20000);
    window[cb] = (o) => {
      cleanup();
      if (o && o.reply) resolve(o.reply);
      else reject(new Error(o && o.error ? String(o.error) : 'EMPTY'));
    };
    function cleanup() { clearTimeout(to); try { delete window[cb]; } catch (e) { window[cb] = undefined; } s.remove(); }
    s.onload = () => { loaded = true; };
    s.onerror = () => { cleanup(); reject(new Error('NET')); };
    s.src = RELAY + '?' + params.toString();
    document.head.appendChild(s);
  });
}

async function askGemini(text) {
  const key = store.get('geminiKey', null);
  if (!key) {
    // default path: free relay, zero setup. fetch first (precise errors), JSONP fallback.
    let reply;
    const bad = c => c === 'NET' || c === 'TIME' || c === 'BLOCK' || /^HTTP/.test(c);
    const tag = e => (e.message.match(/\[(\w+)\]/) || [])[1] || '?';
    try { reply = await askRelayFetch(text, RELAY_W); }
    catch (e0) {
      if (!bad(tag(e0))) throw e0;
      try { reply = await askRelayFetch(text, RELAY); }
      catch (e1) {
        const c1 = tag(e1);
        if (!bad(c1)) throw e1;
        try { reply = await askRelayJsonp(text); }
        catch (e2) {
          const c2 = String(e2.message || '?');
          if (c2 !== 'NET' && c2 !== 'TIME' && c2 !== 'EMPTY') throw relayError(c2);
          throw new Error(e1.message.replace(']', '/W-' + tag(e0) + '/' + c2.slice(0, 12) + ']'));
        }
      }
    }
    reply.split(/(?<=[.!؟?\n…])\s*/).map(s => s.trim()).filter(Boolean).forEach(speak);
    hist.push({ role: 'user', parts: [{ text }] }, { role: 'model', parts: [{ text: reply }] });
    if (hist.length > 12) hist = hist.slice(-12);
    return;
  }
  let lastErr = null;
  for (let i = modelIdx; i < MODELS.length; i++) {
    try { return await askGeminiModel(MODELS[i], key, text, i); }
    catch (e) {
      if (e.modelProblem) { lastErr = e; continue; } // try next model
      throw e;
    }
  }
  throw lastErr || new Error('تعذر الوصول لنموذج Gemini');
}

async function askGeminiModel(model, key, text, idx) {
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':streamGenerateContent?alt=sse&key=' + encodeURIComponent(key);
  const body = {
    system_instruction: { parts: [{ text: SYS }] },
    contents: hist.concat([{ role: 'user', parts: [{ text }] }]),
    generationConfig: { maxOutputTokens: 180, temperature: 0.7 }
  };
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) {
    let detail = '';
    try { const eb = await res.json(); detail = (eb && eb.error && eb.error.message) || ''; } catch (e) {}
    if (/API key not valid|API_KEY_INVALID|key is invalid/i.test(detail)) {
      const er = new Error('المفتاح غير صالح. امسحه من الإعدادات والصقه كاملاً من أول AIza.');
      er.keyProblem = true; throw er;
    }
    if (res.status === 404 || /not found|is not supported|NOT_FOUND/i.test(detail)) {
      const er = new Error('model'); er.modelProblem = true; throw er;
    }
    if (res.status === 429) throw new Error('تم تجاوز الحد المجاني مؤقتاً. جرب بعد دقيقة.');
    if (res.status === 400 || res.status === 403) throw new Error('المفتاح غير صالح أو غير مفعّل. راجعه في الإعدادات.' + (detail ? ' (' + detail.slice(0, 80) + ')' : ''));
    throw new Error('خطأ ' + res.status + (detail ? ': ' + detail.slice(0, 80) : ''));
  }
  modelIdx = idx;
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = '', full = '', done = 0;
  const flush = (final) => {
    const re = /[^.!؟?\n…]+[.!؟?\n…]+/g;
    let m, last = done;
    while ((m = re.exec(full)) !== null) {
      if (m.index + m[0].length > done) { speak(m[0].trim()); done = m.index + m[0].length; }
      last = done;
    }
    if (final && full.slice(done).trim()) speak(full.slice(done).trim());
  };
  for (;;) {
    const { done: rd, value } = await reader.read();
    if (rd) break;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (!line.startsWith('data:')) continue;
      const js = line.slice(5).trim();
      if (!js || js === '[DONE]') continue;
      try {
        const o = JSON.parse(js);
        const t = (o.candidates && o.candidates[0] && o.candidates[0].content && o.candidates[0].content.parts || []).map(p => p.text || '').join('');
        if (t) { full += t; flush(false); }
      } catch (e) {}
    }
  }
  flush(true);
  hist.push({ role: 'user', parts: [{ text }] }, { role: 'model', parts: [{ text: full }] });
  if (hist.length > 12) hist = hist.slice(-12);
}

async function ask(text) {
  if (busy || !text.trim()) return;
  busy = true;
  stopSpeaking();
  addMsg('u', text);
  status('الكابتن بيفكر...');
  if (head) head.setMood('happy');
  try {
    await askGemini(text);
    status('');
  } catch (e) {
    if (e.message !== 'nokey') { addMsg('c', '⚠️ ' + e.message); status(''); }
  }
  busy = false;
}

// ---------- mic ----------
function setupRec() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return null;
  const r = new SR();
  r.lang = 'ar-EG';
  r.interimResults = false;
  r.continuous = false;
  r.onresult = (e) => {
    const t = e.results[e.results.length - 1][0].transcript;
    $('#txt').value = '';
    ask(t);
  };
  r.onerror = (e) => { status(e.error === 'not-allowed' ? 'اسمح بالميكروفون من إعدادات المتصفح' : 'مش سامعك، جرب تاني'); };
  r.onend = () => { listening = false; $('#mic').classList.remove('on'); };
  return r;
}

// ---------- boot ----------
async function boot() {
  loadVoices();
  try { speechSynthesis.onvoiceschanged = () => { loadVoices(); fillVoiceSel(); }; } catch (e) {}
  rec = setupRec();

  $('#mic').onclick = () => {
    if (!rec) { status('التعرف الصوتي غير مدعوم في هذا المتصفح، استخدم الكتابة'); return; }
    if (listening) { try { rec.stop(); } catch (e) {} return; }
    stopSpeaking();
    try { rec.start(); listening = true; $('#mic').classList.add('on'); status('اسمعك... اتكلم'); }
    catch (e) { status('جرب تاني'); }
  };
  $('#send').onclick = () => { const t = $('#txt').value.trim(); if (t) { $('#txt').value = ''; ask(t); } };
  $('#txt').addEventListener('keydown', e => { if (e.key === 'Enter') $('#send').click(); });
  $('#bSet').onclick = () => { const p = $('#vpanel'); p.style.display = p.style.display === 'block' ? 'none' : 'block'; fillVoiceSel(); $('#keyInp').value = store.get('geminiKey', '') || ''; };
  $('#voiceSel').onchange = () => { store.set('voiceURI', $('#voiceSel').value); };
  const saveKey = async (inp) => {
    const raw = ($(inp).value || '').trim();
    // describe what was pasted without exposing the secret itself
    const desc = (t) => {
      const kinds = [];
      if (/[A-Za-z]/.test(t)) kinds.push('حروف');
      if (/[0-9]/.test(t)) kinds.push('أرقام');
      if (/[.]/.test(t)) kinds.push('نقاط');
      if (/[@]/.test(t)) kinds.push('@');
      if (/[\/:*•]/.test(t)) kinds.push('رموز');
      return t.length + ' حرف (' + kinds.join('+') + ') بدايته «' + t.slice(0, 3) + '»';
    };
    if (/^https?:/i.test(raw)) { status('ده لينك مش مفتاح! افتح اللينك، ومن جواه انسخ المفتاح نفسه (خانة password) [v14]'); return; }
    if (raw.includes('@') && !/[A-Za-z0-9][A-Za-z0-9_.\-]{29,}/.test(raw)) { status('ده إيميل مش مفتاح! انسخ خانة password من اللينك مش الإيميل [v14]'); return; }
    if (/^[•*\s]+$/.test(raw)) { status('المنسوخ نقاط مخفية مش المفتاح. في اللينك دوس على أيقونة النسخ جنب خانة الباسورد، متنسخش النجوم [v14]'); return; }
    const m = raw.match(/[A-Za-z0-9][A-Za-z0-9_.\-]{19,}/);
    if (!m) { status('اللي اتلصق: ' + desc(raw) + ' - والمفتاح حوالي ٤٣ حرف بيبدأ بـ AQ. انسخه كامل من لينك المفتاح (خانة password) [v14]'); return; }
    const k = m[0];
    status('بأكد المفتاح...');
    try {
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?key=' + encodeURIComponent(k));
      if (!r.ok) {
        let d = ''; try { const eb = await r.json(); d = (eb && eb.error && eb.error.message) || ''; } catch (e) {}
        status('Google رفض المفتاح اللي بدايته «' + k.slice(0, 3) + '» وطوله ' + k.length + ' (' + r.status + ')' + (d ? ': ' + d.slice(0, 90) : '') + (k.slice(0, 3) === 'AIz' ? ' - ده مفتاح قديم! الجديد من اللينك بيبدأ بـ AQ' : ' - انسخه تاني كامل من لينك المفتاح') + ' [v14]');
        return;
      }
    } catch (e) { status('مفيش إنترنت أو Google مش متاحة دلوقتي. جرب تاني. [v14]'); return; }
    store.set('geminiKey', k);
    $(inp).value = '';
    $('#setup').style.display = 'none';
    status('تمام، المفتاح شغال ✅ جرب تسأل الكابتن [v14]');
    setTimeout(() => status(''), 4000);
  };
  $('#keySave').onclick = () => saveKey('#keyInp');
  $('#keySave2').onclick = () => saveKey('#keyInp2');
  ['#keyInp', '#keyInp2'].forEach(id => { const el = $(id); if (el) el.addEventListener('paste', () => setTimeout(() => saveKey(id), 200)); });
  const pasteBtn = (btn, inp) => { const b = $(btn); if (!b) return; b.onclick = async () => {
    try { const t = await navigator.clipboard.readText(); if (t) { $(inp).value = t; saveKey(inp); } else status('مفيش مفتاح منسوخ، انسخه الأول من اللينك'); }
    catch (e) { status('الصقه يدويًا في المربع واضغط حفظ'); }
  }; };
  pasteBtn('#keyPaste', '#keyInp');
  pasteBtn('#keyPaste2', '#keyInp2');
  if (location.hash === '#setup') $('#setup').style.display = 'flex';

  // no key screen by default: the free relay works with zero setup. Advanced: open #setup to use your own key.

  // avatar
  head = new TalkingHead($('#avatar'), { cameraView: 'upper', lipsyncModules: ['ar'], lipsyncLang: 'ar', avatarMood: 'happy', avatarIdleEyeContact: 0.9, avatarSpeakingEyeContact: 0.9, avatarIdleHeadMove: 0.2 });
  try {
    await head.showAvatar({ url: './coach3d.glb', body: 'M', avatarMood: 'happy' }, (ev) => {
      if (ev && ev.lengthComputable) {
        const p = Math.round(100 * ev.loaded / ev.total);
        $('#lbar').style.width = p + '%'; $('#lpct').textContent = p + '%';
      }
    });
    $('#loadbar').style.display = 'none';
    lookUser(6000);
    $('#startov').style.display = 'flex';
    $('#bStart').onclick = () => {
      $('#startov').style.display = 'none';
      try { head.audioCtx.resume(); } catch (e) {}
      const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); // warm up TTS
      setTimeout(() => speak('أهلاً بيك يا سعيد! أنا كابتن كالي. اسألني في أي حاجة، عن التمرين أو غيره.'), 400);
      if (!rec) status('التعرف الصوتي غير مدعوم هنا، استخدم الكتابة');
    };
  } catch (e) {
    $('#loadbar').innerHTML = '<div>تعذر تحميل الكابتن. تأكد من الإنترنت وأعد تحميل الصفحة.</div>';
    console.error(e);
  }
}

boot();

// test hook (harmless in production)
window.__talk = {
  ask, speak,
  headObj: () => head,
  visemes(text) {
    if (!head) return 'nohead';
    let t = head.animClock + 60;
    text.split(/\s+/).filter(Boolean).forEach(w => { t = scheduleWord(w, t); });
    return 'ok';
  },
  state() { return { busy, queue: head ? head.animQueue.length : -1, clock: head ? head.animClock : -1 }; }
};
