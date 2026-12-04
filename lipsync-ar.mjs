/**
* @class Arabic lip-sync processor (Egyptian-friendly), rule-based.
* Arabic spelling is nearly phonemic, so a direct grapheme-to-viseme
* mapping approximates speech well enough for real-time lip-sync.
* Implements the TalkingHead lipsync module interface:
*   preProcessText(s) and wordsToVisemes(w) -> {words, visemes, times, durations, i}
*/
class LipsyncAr {

  constructor() {
    this.visemeDurations = {
      'aa': 0.95, 'E': 0.90, 'I': 0.92, 'O': 0.96, 'U': 0.95, 'PP': 1.08,
      'SS': 1.23, 'TH': 1, 'DD': 1.05, 'FF': 1.00, 'kk': 1.21, 'nn': 0.88,
      'RR': 0.88, 'CH': 1.10, 'sil': 1
    };
    this.specialDurations = { ' ': 1, ',': 3, '،': 3, ';': 3, '؛': 3, '-': 0.5, "'": 0.5 };

    // Arabic consonants -> Oculus visemes
    this.cons = {
      'ب': 'PP', 'م': 'PP', 'پ': 'PP',
      'ف': 'FF', 'ڤ': 'FF',
      'ث': 'TH', 'ذ': 'TH', 'ظ': 'TH',
      'ت': 'DD', 'د': 'DD', 'ط': 'DD', 'ض': 'DD', 'ة': 'DD',
      'ك': 'kk', 'ق': 'kk', 'خ': 'kk', 'غ': 'kk', 'ح': 'kk', 'ه': 'kk', 'ع': 'kk', 'ء': 'kk',
      'ج': 'CH', 'چ': 'CH', 'ش': 'CH',
      'س': 'SS', 'ص': 'SS', 'ز': 'SS',
      'ن': 'nn', 'ل': 'nn',
      'ر': 'RR',
      'g': 'kk', 'p': 'PP', 'v': 'FF', 'c': 'SS', 'x': 'kk', 'q': 'kk', 'h': 'kk', 'j': 'CH',
      'b': 'PP', 'm': 'PP', 'f': 'FF', 't': 'DD', 'd': 'DD', 'k': 'kk',
      's': 'SS', 'z': 'SS', 'n': 'nn', 'l': 'nn', 'r': 'RR'
    };
    // long vowels / glides
    this.vowels = {
      'ا': 'aa', 'آ': 'aa', 'ى': 'aa', 'أ': 'aa', 'إ': 'I',
      'و': 'U', 'ؤ': 'U',
      'ي': 'I', 'ئ': 'I',
      'a': 'aa', 'e': 'E', 'i': 'I', 'o': 'O', 'u': 'U', 'y': 'I', 'w': 'U'
    };
    // short vowel diacritics
    this.harakat = { 'َ': 'E', 'ُ': 'U', 'ِ': 'I' };      // fatha damma kasra
    this.tanwin = { 'ً': ['E', 'nn'], 'ٌ': ['U', 'nn'], 'ٍ': ['I', 'nn'] };

    this.digits = ['صفر', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة',
      'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر'];
    this.tens = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
    this.hundreds = ['', 'مائة', 'مائتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة', 'ستمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة'];
  }

  numToWords(n) {
    n = Math.floor(Math.abs(n));
    if (n < 20) return this.digits[n];
    if (n < 100) {
      const o = n % 10, t = Math.floor(n / 10);
      return o ? this.digits[o] + ' و' + this.tens[t] : this.tens[t];
    }
    if (n < 1000) {
      const h = Math.floor(n / 100), r = n % 100;
      return this.hundreds[h] + (r ? ' و' + this.numToWords(r) : '');
    }
    if (n < 1000000) {
      const th = Math.floor(n / 1000), r = n % 1000;
      let tw;
      if (th === 1) tw = 'ألف';
      else if (th === 2) tw = 'ألفان';
      else if (th <= 10) tw = this.numToWords(th) + ' آلاف';
      else tw = this.numToWords(th) + ' ألف';
      return tw + (r ? ' و' + this.numToWords(r) : '');
    }
    return String(n);
  }

  preProcessText(s) {
    let r = ' ' + s.replace(/ـ/g, ' ') + ' '; // remove tatweel
    // Arabic-Indic digits -> western
    r = r.replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
    // numbers -> Arabic words
    r = r.replace(/\d+/g, m => ' ' + this.numToWords(Number(m)) + ' ');
    // drop characters that are never spoken
    r = r.replace(/[#_*"«»()（）\[\]{}<>~^|=+\\\/@£$€¥%&]/g, ' ');
    r = r.replace(/\s+/g, ' ').trim();
    return r;
  }

  wordsToVisemes(w) {
    const word = w.toLowerCase();
    let o = { words: word, visemes: [], times: [], durations: [], i: 0 };
    let t = 0;
    const push = (v, mult = 1) => {
      const d = (this.visemeDurations[v] || 1) * mult;
      if (o.visemes.length && o.visemes[o.visemes.length - 1] === v) {
        o.durations[o.durations.length - 1] += d * 0.7;
        t += d * 0.7;
      } else {
        o.visemes.push(v); o.times.push(t); o.durations.push(d); t += d;
      }
    };
    const chars = [...word];
    for (let i = 0; i < chars.length; i++) {
      const c = chars[i];
      if (this.harakat[c]) { push(this.harakat[c], 0.55); continue; }
      if (this.tanwin[c]) { push(this.tanwin[c][0], 0.55); push(this.tanwin[c][1], 0.8); continue; }
      if (c === 'ّ') { // shadda: lengthen previous consonant
        if (o.visemes.length) { const d = o.durations[o.durations.length - 1] * 0.6; o.durations[o.durations.length - 1] += d; t += d; }
        continue;
      }
      if (c === 'ْ') continue; // sukun
      if (this.cons[c]) { push(this.cons[c]); continue; }
      if (this.vowels[c]) { push(this.vowels[c]); continue; }
      if (this.specialDurations[c] !== undefined) { t += this.specialDurations[c]; continue; }
      t += 0.3; // unknown char: small advance
    }
    return o;
  }
}

export { LipsyncAr };
