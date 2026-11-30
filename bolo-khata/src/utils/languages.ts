import type { Language } from '../types';

export const LANGUAGES: Language[] = [
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', speechRecLanguage: 'hi-IN', speechSynthLanguage: 'hi-IN' },
  { code: 'en', name: 'English', nativeName: 'English', speechRecLanguage: 'en-IN', speechSynthLanguage: 'en-IN' },
];

export const NUMERAL_MAPPING: { [key: string]: number | null } = {
  zero: 0,
  ek: 1,
  ein: 1,
  one: 1,
  do: 2,
  two: 2,
  teens: 3,
  teen: 3,
  three: 3,
  char: 4,
  four: 4,
  panj: 5,
  paanch: 5,
  five: 5,
  chhah: 6,
  six: 6,
  saat: 7,
  seven: 7,
  aath: 8,
  eight: 8,
  nav: 9,
  nine: 9,
  das: 10,
  ten: 10,
  sau: 100,
  hazaar: 1000,
  thousand: 1000,
  dohra: 200,
  pachas: 60,
  saman: 100,
};

export const parseIndianNumber = (text: string): number | null => {
  const normalized = text.toLowerCase().trim();

  const exactMatch = NUMERAL_MAPPING[normalized];
  if (exactMatch !== null && typeof exactMatch === 'number') {
    return exactMatch;
  }

  const patterns = [
    /(\\d+(?:\\.\\d+)?)/,
    /(\\d+[\\s,]*\\d+)/,
    /(?:two\\s+)?hundred\\s+and\\s+([^\\s]+)/i,
    /(?:do\\s+)?hundred\\s+(?:and\\s+)?([^\\s]+)/i,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      if (/\\d/.test(match[1])) {
        return parseFloat(match[1].replace(/[,\\s]/g, ''));
      }
      const num = NUMERAL_MAPPING[match[1].toLowerCase()];
      if (num) return num;
    }
  }

  // Check for compound like "2.5 hazaar"
  const compoundPattern = /(\\d+(?:\\.\\d+)?|one|two|three|four|five|six|seven|eight|nine|ten|panj|do|char|teen|hazar|sau|dohra|pachas)/i;

  const compoundMatch = normalized.match(compoundPattern);

  if (compoundMatch) {
    const matchedText = compoundMatch[1].toLowerCase();
    const matchNum = NUMERAL_MAPPING[matchedText] || parseFloat(matchedText);
    if (matchNum && typeof matchNum === 'number') {
      // Check for hazaar
      if (normalized.includes('hazar') || normalized.includes('हज़ार')) {
        return matchNum * 1000;
      }
      // Check for sau
      if (normalized.includes('sau') || normalized.includes('सौ')) {
        return matchNum * 100;
      }
      return matchNum;
    }
  }

  return null;
};

export const extractAmount = (text: string): number | null => {
  // Remove currency symbols and words
  let cleaned = text.replace(/₹/g, ' ')
    .replace(/rupees?/g, ' ')
    .replace(/rupaye/g, ' ')
    .replace(/रुपये/g, ' ')
    .replace(/ सौ /g, ' 100 ')
    .replace(/हज़ार/g, ' 1000')
    .replace(/हजार/g, ' 1000')
    .replace(/hazaar/g, ' 1000');

  // Try to find decimal numbers
  const decimalMatch = cleaned.match(/(\\d+(?:\\.\\d+)?)/g);
  if (decimalMatch && decimalMatch.length > 0) {
    const nums = decimalMatch.map(n => parseFloat(n.replace(/[,\\s]/g, '')));

    // Check for hundred patterns
    if (cleaned.includes('sau') || cleaned.includes('हज़ार')) {
      // Look for the pattern
      const hundredMatch = text.match(/(?:(\\w+)\\s+hazar|(\\w+)\\s+सौ)/gi);
      if (hundredMatch) {
        const parts = hundredMatch[0].toLowerCase().split(/\\s+/);
        let multiplier = 1;
        let baseNum = 1;
        for (let i = 0; i < parts.length - 1; i++) {
          if (parts[i + 1].includes('hazar') || parts[i + 1].includes('हज़ार')) {
            multiplier = 1000;
          } else if (parts[i + 1].includes('sau') || parts[i + 1].includes('सौ')) {
            multiplier = 100;
          }
          if (NUMERAL_MAPPING[parts[i]]) {
            baseNum = NUMERAL_MAPPING[parts[i]] as number;
          } else if (/\\d/.test(parts[i])) {
            baseNum = parseFloat(parts[i]);
          }
        }
        if (baseNum && multiplier) {
          return baseNum * multiplier;
        }
      }
    }

    return nums[0];
  }

  // Check for word-based numbers
  const words = cleaned.toLowerCase().split(/\\s+/);
  let result = 0;
  let currentNumber = 0;
  let hasHazar = false;
  let hasSau = false;

  for (const word of words) {
    if (NUMERAL_MAPPING[word] !== undefined) {
      const val = NUMERAL_MAPPING[word];
      if (val === null) continue;

      if (typeof val === 'number') {
        if (word.includes('hazar') || word.includes('हज़ार') || word.includes('हजार')) {
          hasHazar = true;
          currentNumber = val;
        } else if (word.includes('sau') || word.includes('सौ')) {
          hasSau = true;
          currentNumber = val;
        } else if (hasHazar) {
          result = val * 1000;
          hasHazar = false;
        } else if (hasSau) {
          result = (currentNumber || 1) * 100;
          hasSau = false;
        } else {
          currentNumber = val;
        }
      }
    }
  }

  return result + currentNumber;
};