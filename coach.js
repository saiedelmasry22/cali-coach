(function () {
'use strict';
const C = CaliCore;
const VER = '1.0';
const MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task';

// ---------- storage ----------
const store = {
  get(k, d) { try { const v = localStorage.getItem('cali.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('cali.' + k, JSON.stringify(v)); } catch (e) {} }
};
let lang = store.get('lang', 'ar');
let voiceOn = store.get('voice', true);
let profile = store.get('profile', null);
let history = store.get('history', []);
let startDate = store.get('start', null);

// ---------- text ----------
const T = {
  ar: {
    home: 'الرئيسية', ex: 'التمارين', plan: 'خطتي', prog: 'تقدمي', set: 'الإعدادات', talk3d: 'الكابتن',
    hello: 'أهلاً بك يا بطل', coachname: 'الكابتن كالي', tagline: 'مدربك الشخصي بالكاميرا، مجاناً',
    todays: 'تمرين اليوم', start: 'ابدأ', setup: 'أنشئ ملفك وخطتك أولاً', createPlan: 'إنشاء الخطة',
    age: 'العمر (سنة)', weight: 'الوزن (كجم)', height: 'الطول (سم)', level: 'مستواك الحالي',
    l0: 'مبتدئ (من الصفر / وزن زائد / لم أتمرن منذ مدة)', l1: 'متوسط (أتمرن أحياناً)', l2: 'متقدم (أتمرن بانتظام)',
    goal: 'هدفك', g0: 'خسارة الوزن', g1: 'لياقة عامة', g2: 'قوة عضلية', g3: 'مهارات الكلستنكس',
    limits: 'هل عندك أي مما يلي؟', knee: 'ألم أو إصابة في الركبة', back: 'ألم في الظهر', shoulder: 'ألم في الكتف', wrist: 'ألم في الرسغ',
    heart: 'مشكلة في القلب أو ضغط مرتفع أو دوخة', save: 'حفظ',
    safeTitle: 'تنبيه صحي',
    s_heart: 'بسبب القلب/الضغط: استشر طبيبك قبل أي تمرين، وتوقف فوراً عند أي دوخة أو ألم في الصدر. التطبيق لا يغني عن الطبيب.',
    s_knee: 'الركبة: لا تنزل في السكوات أكثر مما يريحك، وأنقصنا العدد لك.',
    s_back: 'الظهر: حافظ على ظهر مستقيم، وتوقف عند أي ألم حاد. أنقص مدة البلانك إذا شعرت بإجهاد.',
    s_shoulder: 'الكتف/الرسغ: خفّفنا الضغط. توقف عند أي ألم.',
    s_age: 'بسبب العمر: بدأنا بمستوى مبتدئ وبوتيرة هادئة.',
    s_bmi: 'بسبب الوزن: بدأنا بمستوى مبتدئ لحماية المفاصل، وسنزيد تدريجياً.',
    generalWarn: 'هذا التطبيق للتوجيه العام وليس بديلاً عن الطبيب. توقف عند أي ألم حاد.',
    bmi: 'مؤشر كتلة الجسم', week: 'الأسبوع', days: 'أيام التمرين أسبوعياً', rest: 'راحة بين المجموعات (ثانية)',
    squat: 'سكوات', pushup: 'ضغط', plank: 'بلانك',
    sets: 'مجموعات', reps: 'عدّات', secs: 'ثانية',
    howto: 'الطريقة', mistakes: 'أخطاء شائعة', phoneAt: 'ضع الهاتف', camTip: 'ضع الهاتف على الأرض بجانبك (من الجنب)، مستنداً إلى شيء، بحيث يظهر جسمك كاملاً من الرأس إلى القدمين.',
    soon: 'قريباً', ready: 'جاهز',
    loadingModel: 'جاري تحميل نموذج تتبع الجسم... (أول مرة فقط، يحتاج إنترنت)', camErr: 'تعذر فتح الكاميرا. اسمح للتطبيق باستخدام الكاميرا ثم أعد المحاولة.',
    modelErr: 'تعذر تحميل نموذج التتبع. تأكد من الإنترنت لأول مرة فقط.',
    total: 'الإجمالي', last: 'آخر جلسات', none: 'لا توجد جلسات بعد', reset: 'حذف كل بياناتي',
    confirmReset: 'اضغط مرة أخرى للتأكيد', language: 'اللغة', voice: 'صوت المدرب', on: 'يعمل', off: 'متوقف',
    installTip: 'للتثبيت على أندرويد: قائمة المتصفح (⋮) ثم «تثبيت التطبيق».',
    privacy: 'خصوصيتك: الكاميرا تعمل على جوالك فقط. لا يتم تسجيل أو رفع أي صورة أو فيديو.',
    repsL: 'التكرار', goodL: 'صحيحة', badL: 'خاطئة', setL: 'المجموعة', holdL: 'ثبات',
    restTime: 'راحة', done: 'أحسنت! انتهى التمرين', summary: 'ملخص الجلسة', close: 'إغلاق',
    sec: 'ث', demoNote: 'نسخة تجريبية: دقة التتبع تتأثر بالإضاءة وزاوية الهاتف.', voiceMissing: 'لم أجد صوتاً عربياً في جوالك، سأكتب لك التعليمات على الشاشة. ثبّت «Speech Recognition & Synthesis» من Google وفعّل العربية.',
    getReady: 'استعد', bodyLine: 'جسم مستقيم'
  },
  en: {
    home: 'Home', ex: 'Exercises', plan: 'My plan', prog: 'Progress', set: 'Settings', talk3d: 'Coach',
    hello: 'Welcome, champ', coachname: 'Coach Cali', tagline: 'Your camera personal trainer, free',
    todays: "Today's workout", start: 'Start', setup: 'Create your profile and plan first', createPlan: 'Create plan',
    age: 'Age (years)', weight: 'Weight (kg)', height: 'Height (cm)', level: 'Current level',
    l0: 'Beginner (from zero / overweight / long break)', l1: 'Intermediate (train sometimes)', l2: 'Advanced (train regularly)',
    goal: 'Goal', g0: 'Lose weight', g1: 'General fitness', g2: 'Muscle strength', g3: 'Calisthenics skills',
    limits: 'Do you have any of these?', knee: 'Knee pain or injury', back: 'Back pain', shoulder: 'Shoulder pain', wrist: 'Wrist pain',
    heart: 'Heart condition, high blood pressure or dizziness', save: 'Save',
    safeTitle: 'Health notice',
    s_heart: 'Heart/blood pressure: see your doctor before training and stop at any dizziness or chest pain. This app does not replace a doctor.',
    s_knee: 'Knee: only squat as deep as is comfortable. We reduced your volume.',
    s_back: 'Back: keep your back straight and stop on sharp pain. Shorten planks if you feel strain.',
    s_shoulder: 'Shoulder/wrist: we reduced the load. Stop on any pain.',
    s_age: 'Because of age: we started at beginner level with a calm pace.',
    s_bmi: 'Because of weight: we started at beginner level to protect your joints and will progress gradually.',
    generalWarn: 'This app is general guidance, not a substitute for a doctor. Stop on sharp pain.',
    bmi: 'BMI', week: 'Week', days: 'Training days per week', rest: 'Rest between sets (s)',
    squat: 'Squat', pushup: 'Push-up', plank: 'Plank',
    sets: 'sets', reps: 'reps', secs: 'sec',
    howto: 'How to', mistakes: 'Common mistakes', phoneAt: 'Phone placement', camTip: 'Put the phone on the floor beside you (side view), leaning on something, so your full body from head to feet is visible.',
    soon: 'Soon', ready: 'Ready',
    loadingModel: 'Loading body tracking model... (first time only, needs internet)', camErr: 'Could not open the camera. Allow camera access and try again.',
    modelErr: 'Could not load the tracking model. Internet is needed the first time only.',
    total: 'Total', last: 'Recent sessions', none: 'No sessions yet', reset: 'Delete all my data',
    confirmReset: 'Tap again to confirm', language: 'Language', voice: 'Coach voice', on: 'On', off: 'Off',
    installTip: 'To install on Android: browser menu (⋮) then "Install app".',
    privacy: 'Privacy: the camera runs on your phone only. No image or video is recorded or uploaded.',
    repsL: 'Reps', goodL: 'Good', badL: 'Bad', setL: 'Set', holdL: 'Hold',
    restTime: 'Rest', done: 'Well done! Workout finished', summary: 'Session summary', close: 'Close',
    sec: 's', demoNote: 'Beta: tracking accuracy depends on lighting and phone angle.', voiceMissing: 'No Arabic voice found on your phone, so I will show instructions on screen. Install Google "Speech Recognition & Synthesis" and enable Arabic.',
    getReady: 'Get ready', bodyLine: 'Straight body'
  }
};
const t = k => (T[lang][k] !== undefined ? T[lang][k] : k);

const EX = {
  squat: {
    ic: '🏋️',
    how: { ar: ['قف والقدمان بعرض الكتفين.', 'انزل للخلف كأنك تجلس على كرسي حتى تصبح الركبة قرابة 90 درجة.', 'الصدر مرفوع والظهر مستقيم.', 'اصعد بقوة وافرد الركبتين.'],
           en: ['Stand with feet shoulder-width apart.', 'Sit back as if onto a chair until knees reach about 90 degrees.', 'Chest up, back straight.', 'Drive up and straighten your knees.'] },
    mist: { ar: ['عدم النزول بعمق كافٍ.', 'ميل الجذع للأمام كثيراً.', 'رفع الكعبين عن الأرض.'], en: ['Not going deep enough.', 'Leaning too far forward.', 'Heels lifting off the floor.'] }
  },
  pushup: {
    ic: '💪',
    how: { ar: ['ضع يديك أوسع قليلاً من الكتفين وجسمك خط مستقيم.', 'انزل حتى يصبح المرفق قرابة 90 درجة.', 'لا تُنزل الحوض ولا ترفعه.', 'ادفع للأعلى حتى تفرد الذراعين.'],
           en: ['Hands slightly wider than shoulders, body in one straight line.', 'Lower until elbows reach about 90 degrees.', 'Do not sag or pike the hips.', 'Push up until arms are straight.'] },
    mist: { ar: ['نزول الحوض.', 'رفع الحوض لأعلى.', 'نصف تكرار بدون نزول كافٍ.'], en: ['Sagging hips.', 'Hips too high.', 'Half reps without enough depth.'] }
  },
  plank: {
    ic: '🧱',
    how: { ar: ['ارتكز على الساعدين والقدمين.', 'اجعل الجسم خطاً مستقيماً من الرأس إلى القدمين.', 'شدّ البطن والمؤخرة وتنفّس بانتظام.'],
           en: ['Rest on forearms and toes.', 'Keep your body in a straight line from head to feet.', 'Brace abs and glutes and breathe steadily.'] },
    mist: { ar: ['نزول الحوض.', 'رفع الحوض.', 'حبس النفس.'], en: ['Sagging hips.', 'Hips too high.', 'Holding your breath.'] }
  }
};
const SOON = [
  ['lunge', '🦵', { ar: 'اندفاع (Lunge)', en: 'Lunge' }], ['bridge', '🌉', { ar: 'جسر المؤخرة', en: 'Glute bridge' }],
  ['pull', '🧗', { ar: 'عقلة (Pull-up)', en: 'Pull-up' }], ['dips', '⬇️', { ar: 'متوازي (Dips)', en: 'Dips' }],
  ['pike', '🔺', { ar: 'ضغط البايك', en: 'Pike push-up' }], ['hollow', '🌙', { ar: 'هولو هولد', en: 'Hollow hold' }]
];

// coach phrases [ar, en]
const SAY = {
  showbody: [['أبعد الهاتف قليلاً حتى يظهر جسمك كله', 'Move the phone back so I can see your whole body']],
  position: [['خذ وضع التمرين وسأبدأ العد', 'Get into position and I will start counting']],
  lean: [['ارفع صدرك، لا تنحني للأمام', 'Chest up, do not lean forward']],
  depth: [['انزل أكثر', 'Go lower'], ['نزولاً أعمق من فضلك', 'A bit deeper please']],
  depth_push: [['انزل أكثر في الضغط', 'Lower your chest more']],
  bottom: [['ممتاز، اصعد', 'Great, now up'], ['جميل، ادفع للأعلى', 'Nice, drive up']],
  hips_low: [['ارفع حوضك، ضع ظهرك مستقيماً', 'Lift your hips, keep your back straight']],
  hips_high: [['اخفض حوضك قليلاً', 'Lower your hips a little']],
  good: [['أحسنت', 'Good'], ['ممتاز', 'Excellent'], ['رائع', 'Nice one'], ['استمر يا بطل', 'Keep going, champ']],
  hold10: [['ثبات جيد، استمر', 'Good hold, keep going']],
  setdone: [['انتهت المجموعة، ارتح قليلاً', 'Set done, rest a little']],
  alldone: [['أحسنت يا بطل، انتهى تمرين اليوم', 'Well done champ, today\'s workout is complete']],
  ready: [['استعد، سأبدأ العد بعد خمس ثوان', 'Get ready, I start counting in five seconds']],
  go: [['هيا ابدأ', 'Go']],
  next: [['استعد للمجموعة التالية', 'Get ready for the next set']]
};
const AR_NUM = ['صفر', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر', 'عشرون'];
const numWord = n => (lang === 'ar' && n <= 20 ? AR_NUM[n] : String(n));

// ---------- helpers ----------
const $ = s => document.querySelector(s);
const h = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; };
let tab = 'home';
let sub = null; // sub-screen

function planWeek() {
  if (!startDate) return 0;
  return Math.min(3, Math.floor((Date.now() - startDate) / (7 * 864e5)));
}
function weekTargets() {
  const plan = profile.plan; return plan.weeks[planWeek()];
}
function fmtTarget(k, w) { const x = w[k]; return k === 'plank' ? `${x[0]} × ${x[1]}${t('sec')}` : `${x[0]} × ${x[1]}`; }

// ---------- avatar ----------
function avatarSVG() {
  return `<svg viewBox="0 0 100 118" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
  <defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9a273"/><stop offset="1" stop-color="#c08558"/></linearGradient></defs>
  <path d="M8 118 Q10 88 50 84 Q90 88 92 118Z" fill="#f5a524"/>
  <path d="M38 86 L50 100 L62 86Z" fill="#1b1b1b"/>
  <rect x="41" y="70" width="18" height="18" rx="6" fill="#b87b50"/>
  <ellipse cx="50" cy="48" rx="27" ry="31" fill="url(#sk)"/>
  <ellipse cx="23.5" cy="52" rx="4.5" ry="7" fill="#c9915f"/><ellipse cx="76.5" cy="52" rx="4.5" ry="7" fill="#c9915f"/>
  <path d="M22 44 Q20 14 50 14 Q80 14 78 44 Q72 28 50 28 Q28 28 22 44Z" fill="#14100d"/>
  <path d="M24 56 Q26 90 50 94 Q74 90 76 56 Q72 70 62 72 Q50 66 38 72 Q28 70 24 56Z" fill="#14100d"/>
  <path d="M38 72 Q50 78 62 72 Q50 69 38 72Z" fill="#14100d"/>
  <path d="M30 40 Q37 35 44 39" stroke="#14100d" stroke-width="3.2" fill="none" stroke-linecap="round"/>
  <path d="M56 39 Q63 35 70 40" stroke="#14100d" stroke-width="3.2" fill="none" stroke-linecap="round"/>
  <ellipse cx="38" cy="47" rx="3.6" ry="2.6" fill="#fff"/><ellipse cx="62" cy="47" rx="3.6" ry="2.6" fill="#fff"/>
  <circle cx="38.4" cy="47.2" r="1.9" fill="#2a1a10"/><circle cx="61.6" cy="47.2" r="1.9" fill="#2a1a10"/>
  <path d="M50 48 Q46 58 49 61 Q52 62 54 60" stroke="#a8693f" stroke-width="1.8" fill="none" stroke-linecap="round"/>
  <path d="M40 68 Q50 66 60 68" stroke="#14100d" stroke-width="3" fill="none" stroke-linecap="round"/>
  <g class="mouth" id="mouth"><ellipse cx="50" cy="73" rx="6.5" ry="1.8" fill="#5a1a1a"/></g>
  </svg>`;
}
let talkTimer = null;
function mouthTalk(on) {
  const m = document.getElementById('mouth'); if (!m) return;
  clearInterval(talkTimer);
  if (!on) { m.style.transform = 'scaleY(1)'; return; }
  talkTimer = setInterval(() => { m.style.transform = `scaleY(${1 + Math.random() * 2.6})`; }, 110);
}

// ---------- voice ----------
let voices = [];
function loadVoices() { try { voices = speechSynthesis.getVoices(); } catch (e) { voices = []; } }
if ('speechSynthesis' in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
function pickVoice() {
  const lc = lang === 'ar' ? 'ar' : 'en';
  const list = voices.filter(v => v.lang.toLowerCase().startsWith(lc));
  const male = list.find(v => /male/i.test(v.name) && !/female/i.test(v.name));
  return male || list.find(v => !/female/i.test(v.name)) || list[0] || null;
}
let lastSpoken = 0, lastCue = {}, voiceWarned = false;
function say(text, opts) {
  opts = opts || {};
  const b = $('#bubble'); if (b) { b.textContent = text; b.className = opts.err ? 'err' : ''; }
  if (!voiceOn || !('speechSynthesis' in window)) return;
  const v = pickVoice();
  if (!v && lang === 'ar' && !voiceWarned) { voiceWarned = true; if (b) b.textContent = text + ' — ' + t('voiceMissing'); return; }
  try {
    if (opts.interrupt) speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    if (v) u.voice = v; u.lang = v ? v.lang : (lang === 'ar' ? 'ar-SA' : 'en-US');
    u.pitch = 0.8; u.rate = 1.0;
    u.onstart = () => mouthTalk(true); u.onend = () => mouthTalk(false); u.onerror = () => mouthTalk(false);
    speechSynthesis.speak(u);
  } catch (e) {}
}
function cue(code, minGap, interrupt) {
  const now = Date.now();
  if (lastCue[code] && now - lastCue[code] < (minGap || 4000)) return;
  if (now - lastSpoken < 1800 && !interrupt) return;
  lastCue[code] = now; lastSpoken = now;
  const arr = SAY[code]; const p = arr[Math.floor(Math.random() * arr.length)];
  say(p[lang === 'ar' ? 0 : 1], { interrupt: !!interrupt, err: ['lean', 'depth', 'depth_push', 'hips_low', 'hips_high', 'showbody', 'position'].includes(code) });
}

// ---------- screens ----------
function render() {
  const app = $('#app');
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  const nav = $('#nav');
  const tabs = [['home', '🏠', 'home'], ['ex', '📚', 'ex'], ['plan', '📋', 'plan'], ['prog', '📈', 'prog'], ['talk3d', '🧔🏻‍♂️', 'talk3d'], ['set', '⚙️', 'set']];
  nav.innerHTML = tabs.map(x => `<button data-tab="${x[0]}" class="${tab === x[0] ? 'on' : ''}"><span>${x[1]}</span>${t(x[2])}</button>`).join('');
  nav.querySelectorAll('button').forEach(b => b.onclick = () => { if (b.dataset.tab === 'talk3d') { location.href = 'talk.html'; return; } tab = b.dataset.tab; sub = null; render(); window.scrollTo(0, 0); });
  if (!profile && tab !== 'set' && tab !== 'ex') { app.innerHTML = head() + profileForm(); bindProfile(); return; }
  if (tab === 'home') app.innerHTML = head() + homeView();
  else if (tab === 'ex') app.innerHTML = head() + exView();
  else if (tab === 'plan') app.innerHTML = head() + (sub === 'edit' ? profileForm() : planView());
  else if (tab === 'prog') app.innerHTML = head() + progView();
  else app.innerHTML = head() + setView();
  bindCommon(app);
  if (sub === 'edit' || !profile) bindProfile();
}
function head() {
  return `<div class="row" style="margin-top:4px"><div style="width:70px;height:82px">${avatarSVG().replace(/id="(sk|mouth)"/g, m => m.replace('"', '"') )}</div><div class="grow"><h1>${t('coachname')}</h1><div class="muted">${t('tagline')}</div></div></div>`;
}
function homeView() {
  const w = weekTargets();
  let rows = ['squat', 'pushup', 'plank'].map(k => `<div class="card ex"><div class="ic">${EX[k].ic}</div><div class="grow"><h3>${t(k)}</h3><div class="muted">${fmtTarget(k, w)}</div></div><button class="pri" data-go="${k}">${t('start')}</button></div>`).join('');
  return `<div class="card"><h2>${t('todays')}</h2><div class="muted">${t('week')} ${planWeek() + 1}/4 · ${t('camTip')}</div></div>${rows}<div class="warn">${t('generalWarn')}</div><div class="muted">${t('privacy')}</div><div class="muted" style="margin-top:6px">${t('demoNote')}</div>`;
}
function exView() {
  const lst = ['squat', 'pushup', 'plank'].map(k => `<div class="card"><div class="ex"><div class="ic">${EX[k].ic}</div><div class="grow"><h3>${t(k)}</h3></div><span class="tag">${t('ready')}</span></div>
    <h3>${t('howto')}</h3><ol>${EX[k].how[lang].map(x => `<li>${x}</li>`).join('')}</ol>
    <h3>${t('mistakes')}</h3><ul>${EX[k].mist[lang].map(x => `<li>${x}</li>`).join('')}</ul></div>`).join('');
  const soon = SOON.map(s => `<div class="card ex"><div class="ic">${s[1]}</div><div class="grow">${s[2][lang]}</div><span class="tag soon">${t('soon')}</span></div>`).join('');
  return lst + soon;
}
function planView() {
  const p = profile.plan, pf = profile.pf;
  const notes = p.notes.map(n => `<div class="warn"><b>${t('safeTitle')}:</b> ${t('s_' + (n === 'bmi' ? 'bmi' : n === 'age' ? 'age' : n === 'wrist' ? 'shoulder' : n))}</div>`).join('');
  const lvl = [t('l0'), t('l1'), t('l2')][p.level];
  const rowsW = p.weeks.map((w, i) => `<tr><td>${t('week')} ${i + 1}</td><td>${fmtTarget('squat', w)}</td><td>${fmtTarget('pushup', w)}</td><td>${fmtTarget('plank', w)}</td></tr>`).join('');
  return `<div class="card"><h2>${t('plan')}</h2>
  <div class="muted">${t('level')}: ${lvl}<br>${t('bmi')}: ${p.bmi} · ${t('days')}: ${p.days} · ${t('rest')}: ${p.rest}</div></div>${notes}
  <div class="card"><table style="width:100%;text-align:center;border-collapse:collapse"><tr class="muted"><th></th><th>${t('squat')}</th><th>${t('pushup')}</th><th>${t('plank')}</th></tr>${rowsW}</table></div>
  <button class="ghost big" id="editProf">${t('save') === 'حفظ' ? 'تعديل الملف' : 'Edit profile'}</button>`;
}
function profileForm() {
  const pf = (profile && profile.pf) || { age: 30, weight: 75, height: 175, level: 0, goal: 1, limits: {} };
  const L = pf.limits || {};
  return `<div class="card"><h2>${t('setup')}</h2>
  <label>${t('age')}</label><input id="pAge" type="number" inputmode="numeric" min="10" max="90" value="${pf.age}">
  <label>${t('weight')}</label><input id="pW" type="number" inputmode="decimal" min="30" max="250" value="${pf.weight}">
  <label>${t('height')}</label><input id="pH" type="number" inputmode="numeric" min="120" max="230" value="${pf.height}">
  <label>${t('level')}</label><select id="pL">${[0, 1, 2].map(i => `<option value="${i}" ${pf.level === i ? 'selected' : ''}>${t('l' + i)}</option>`).join('')}</select>
  <label>${t('goal')}</label><select id="pG">${[0, 1, 2, 3].map(i => `<option value="${i}" ${pf.goal === i ? 'selected' : ''}>${t('g' + i)}</option>`).join('')}</select>
  <label>${t('limits')}</label>
  ${['knee', 'back', 'shoulder', 'wrist', 'heart'].map(k => `<label class="chk"><input type="checkbox" id="c_${k}" ${L[k] ? 'checked' : ''}> ${t(k)}</label>`).join('')}
  <button class="pri big" id="saveProf" style="margin-top:12px">${t('createPlan')}</button></div>`;
}
function bindProfile() {
  const b = $('#saveProf'); if (!b) return;
  b.onclick = () => {
    const pf = { age: +$('#pAge').value || 30, weight: +$('#pW').value || 75, height: +$('#pH').value || 175, level: +$('#pL').value, goal: +$('#pG').value, limits: {} };
    ['knee', 'back', 'shoulder', 'wrist', 'heart'].forEach(k => pf.limits[k] = $('#c_' + k).checked);
    profile = { pf, plan: C.buildPlan(pf) };
    store.set('profile', profile);
    if (!startDate) { startDate = Date.now(); store.set('start', startDate); }
    tab = 'plan'; sub = null; render();
  };
}
function progView() {
  const tot = { squat: 0, pushup: 0, plank: 0 };
  history.forEach(s => { tot[s.ex] += s.ex === 'plank' ? Math.round(s.hold || 0) : s.good; });
  const last = history.slice(-8).reverse().map(s => `<div class="card"><b>${t(s.ex)}</b> · ${new Date(s.t).toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-GB')}<br><span class="muted">${s.ex === 'plank' ? Math.round(s.hold) + t('sec') : '✅ ' + s.good + '  ❌ ' + s.bad}</span></div>`).join('');
  return `<div class="card"><h2>${t('total')}</h2><div class="row" style="justify-content:space-around;text-align:center">
   <div><b style="font-size:1.6rem">${tot.squat}</b><div class="muted">${t('squat')}</div></div>
   <div><b style="font-size:1.6rem">${tot.pushup}</b><div class="muted">${t('pushup')}</div></div>
   <div><b style="font-size:1.6rem">${tot.plank}${t('sec')}</b><div class="muted">${t('plank')}</div></div></div></div>
   <h3>${t('last')}</h3>${last || `<div class="muted">${t('none')}</div>`}`;
}
let resetArm = false;
function setView() {
  return `<div class="card"><label>${t('language')}</label><div class="row"><button class="${lang === 'ar' ? 'pri' : ''}" data-lang="ar">العربية</button><button class="${lang === 'en' ? 'pri' : ''}" data-lang="en">English</button></div>
  <label>${t('voice')}</label><button id="tVoice" class="${voiceOn ? 'pri' : ''}">${voiceOn ? t('on') : t('off')}</button>
  <button id="tTest" style="margin-top:8px">🔊 Test</button></div>
  <div class="card muted">${t('installTip')}<br><br>${t('privacy')}<br><br>v${VER}</div>
  <button class="ghost" id="bReset" style="color:var(--bad)">${resetArm ? t('confirmReset') : t('reset')}</button>`;
}
function bindCommon(app) {
  app.querySelectorAll('[data-go]').forEach(b => b.onclick = () => startWorkout(b.dataset.go));
  app.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => { lang = b.dataset.lang; store.set('lang', lang); render(); });
  const tv = $('#tVoice'); if (tv) tv.onclick = () => { voiceOn = !voiceOn; store.set('voice', voiceOn); render(); };
  const tt = $('#tTest'); if (tt) tt.onclick = () => { const w = voiceOn; voiceOn = true; say(lang === 'ar' ? 'أنا الكابتن كالي، جاهز لتدريبك' : 'I am Coach Cali, ready to train you', { interrupt: true }); voiceOn = w; };
  const ep = $('#editProf'); if (ep) ep.onclick = () => { sub = 'edit'; render(); };
  const br = $('#bReset'); if (br) br.onclick = () => {
    if (!resetArm) { resetArm = true; render(); return; }
    ['profile', 'history', 'start'].forEach(k => localStorage.removeItem('cali.' + k)); profile = null; history = []; startDate = null; resetArm = false; tab = 'home'; render();
  };
  // mini avatars: remove duplicate ids
  app.querySelectorAll('svg #mouth').forEach(e => e.removeAttribute('id'));
}

// ---------- training ----------
let lmk = null, stream = null, running = false, facing = 'user', session = null;
async function getLandmarker() {
  if (lmk) return lmk;
  const mod = await import(MP + '/vision_bundle.mjs');
  const fs = await mod.FilesetResolver.forVisionTasks(MP + '/wasm');
  const mk = d => mod.PoseLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: MODEL, delegate: d }, runningMode: 'VIDEO', numPoses: 1, minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5 });
  try { lmk = await mk('GPU'); } catch (e) { lmk = await mk('CPU'); }
  return lmk;
}
async function openCamera() {
  if (stream) stream.getTracks().forEach(x => x.stop());
  stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 960 }, height: { ideal: 540 } }, audio: false });
  const v = $('#vid'); v.srcObject = stream; await v.play();
  $('#vid').style.transform = $('#cv').style.transform = facing === 'user' ? 'scaleX(-1)' : 'none';
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const CONN = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];

async function startWorkout(ex) {
  const w = weekTargets()[ex];
  const rest = profile.plan.rest;
  session = { ex, sets: w[0], target: w[1], rest, cur: 1, good: 0, bad: 0, hold: 0, stop: false, skipRest: false };
  $('#train').classList.add('on'); document.body.style.overflow = 'hidden';
  $('#avatar').innerHTML = avatarSVG();
  ['tRepsL', 'tGoodL', 'tBadL', 'tSetL'].forEach((id, i) => $('#' + id).textContent = [ex === 'plank' ? t('holdL') : t('repsL'), t('goodL'), t('badL'), t('setL')][i]);
  $('#msg').textContent = ''; $('#bubble').textContent = '';
  const ld = $('#loading'); ld.style.display = 'flex'; $('#loadTxt').textContent = t('loadingModel');
  try { await getLandmarker(); } catch (e) { $('#loadTxt').textContent = t('modelErr') + ' (' + (e.message || e) + ')'; setTimeout(endWorkout, 3500); return; }
  try { await openCamera(); } catch (e) { $('#loadTxt').textContent = t('camErr'); setTimeout(endWorkout, 3000); return; }
  ld.style.display = 'none';
  running = true; loop();
  $('#bMute').textContent = voiceOn ? '🔊' : '🔇';
  $('#bMute').onclick = () => { voiceOn = !voiceOn; store.set('voice', voiceOn); $('#bMute').textContent = voiceOn ? '🔊' : '🔇'; if (!voiceOn) speechSynthesis.cancel(); };
  $('#bStop').onclick = () => { session.stop = true; };
  $('#bFlip').onclick = async () => { facing = facing === 'user' ? 'environment' : 'user'; try { await openCamera(); } catch (e) {} };
  await runSession();
}
let tracker = null, latest = null, lastVidT = -1;
function loop() {
  if (!running) return;
  const v = $('#vid'), cv = $('#cv');
  if (v.readyState >= 2 && v.currentTime !== lastVidT && lmk) {
    lastVidT = v.currentTime;
    if (cv.width !== v.videoWidth) { cv.width = v.videoWidth; cv.height = v.videoHeight; }
    let res = null; try { res = lmk.detectForVideo(v, performance.now()); } catch (e) {}
    const ctx = cv.getContext('2d'); ctx.clearRect(0, 0, cv.width, cv.height);
    latest = res && res.landmarks && res.landmarks[0] ? res.landmarks[0] : null;
    if (latest) {
      const bad = tracker && tracker.lastOK === false;
      ctx.lineWidth = 5; ctx.strokeStyle = bad ? '#f87171' : '#34d399'; ctx.fillStyle = '#fff';
      CONN.forEach(c => { const a = latest[c[0]], b = latest[c[1]]; if ((a.visibility || 1) > 0.4 && (b.visibility || 1) > 0.4) { ctx.beginPath(); ctx.moveTo(a.x * cv.width, a.y * cv.height); ctx.lineTo(b.x * cv.width, b.y * cv.height); ctx.stroke(); } });
      [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28].forEach(i => { const p = latest[i]; if ((p.visibility || 1) > 0.4) { ctx.beginPath(); ctx.arc(p.x * cv.width, p.y * cv.height, 6, 0, 7); ctx.fill(); } });
    }
    if (tracker && session && session.tracking) {
      const o = tracker.update(latest, v.videoWidth / v.videoHeight, performance.now() / 1000);
      tracker.lastOK = o.ok;
      onResult(o);
    }
  }
  requestAnimationFrame(loop);
}
function ui() {
  const s = session, tr = tracker;
  if (!s) return;
  const plank = s.ex === 'plank';
  $('#tReps').textContent = plank ? Math.floor(tr ? tr.hold : 0) : (tr ? tr.good + tr.bad : 0);
  $('#tGood').textContent = plank ? Math.floor(s.target) : (tr ? tr.good : 0);
  $('#tBad').textContent = tr ? (plank ? (tr.state === 'broken' ? 1 : 0) : tr.bad) : 0;
  $('#tSet').textContent = s.cur + '/' + s.sets;
  if (plank) { $('#tGoodL').textContent = t('sec') + ' ' + (lang === 'ar' ? 'الهدف' : 'goal'); $('#tBadL').textContent = ''; $('#tBad').textContent = ''; }
}
let setDone = false;
function onResult(o) {
  const s = session;
  if (o.event === 'good') { cue_rep(); }
  for (const c of o.cues) {
    if (c === 'bottom') cue('bottom', 2500);
    else if (c === 'hold10') cue('hold10', 5000, true);
    else cue(c, c === 'showbody' ? 6000 : 3500, o.event === 'bad');
  }
  ui();
  if (s.ex === 'plank') { if (tracker.hold >= s.target) setDone = true; }
  else if (tracker.good >= s.target) setDone = true;
}
function cue_rep() {
  const g = tracker.good;
  const now = Date.now(); lastSpoken = now;
  const msg = numWord(g);
  say(msg, { interrupt: true });
  const el = $('#msg'); el.style.color = '#34d399'; el.textContent = g; setTimeout(() => { if (el.textContent == g) el.textContent = ''; }, 900);
}
async function countdown(sec, label) {
  const el = $('#msg');
  for (let i = sec; i > 0; i--) { if (session.stop) break; el.style.color = '#fff'; el.textContent = label ? label + ' ' + i : i; await sleep(1000); }
  el.textContent = '';
}
async function runSession() {
  const s = session;
  try {
    for (s.cur = 1; s.cur <= s.sets && !s.stop; s.cur++) {
      tracker = new C.Tracker(s.ex); tracker.lastOK = true; setDone = false; s.tracking = false; ui();
      cue('ready', 0, true);
      await countdown(5, t('getReady'));
      if (s.stop) break;
      lastCue = {}; lastSpoken = 0; cue('go', 0, true);
      s.tracking = true;
      while (!setDone && !s.stop) await sleep(200);
      s.tracking = false;
      s.good += tracker.good; s.bad += tracker.bad; s.hold += tracker.hold;
      if (s.stop) break;
      if (s.cur < s.sets) {
        cue('setdone', 0, true);
        await sleep(2500);
        for (let i = s.rest; i > 0 && !s.stop; i--) { $('#msg').style.color = '#f5a524'; $('#msg').textContent = t('restTime') + ' ' + i; await sleep(1000); }
        $('#msg').textContent = '';
        if (!s.stop) { cue('next', 0, true); await sleep(1500); }
      }
    }
    if (!s.stop) { cue('alldone', 0, true); }
    if (s.good + s.bad + s.hold > 0) {
      history.push({ t: Date.now(), ex: s.ex, good: s.good, bad: s.bad, hold: s.hold, sets: s.sets }); history = history.slice(-200); store.set('history', history);
    }
    $('#msg').style.color = '#fff'; $('#msg').style.fontSize = '1.6rem';
    $('#msg').innerHTML = t('summary') + '<br>' + (s.ex === 'plank' ? Math.round(s.hold) + t('sec') : '✅ ' + s.good + ' · ❌ ' + s.bad);
    await sleep(s.stop ? 300 : 4500);
  } finally { endWorkout(); }
}
function endWorkout() {
  running = false; session = null; tracker = null;
  try { speechSynthesis.cancel(); } catch (e) {}
  if (stream) { stream.getTracks().forEach(x => x.stop()); stream = null; }
  $('#msg').style.fontSize = ''; $('#msg').textContent = '';
  $('#train').classList.remove('on'); document.body.style.overflow = '';
  $('#loading').style.display = 'none';
  render();
}

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
render();
window.__cali = { C, T };
})();
