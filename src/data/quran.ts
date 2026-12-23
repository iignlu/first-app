import baqarahData from './baqarah.json';

export const FIRST_PAGE = 2;
export const LAST_PAGE = 49;
export const TOTAL_PAGES = LAST_PAGE - FIRST_PAGE + 1;

export interface Ayah {
  number: number;
  text: string;
  numberInSurah: number;
  page: number;
}

const ayahs: Ayah[] = baqarahData.data.ayahs;

export const getPageAyahs = (page: number): Ayah[] =>
  ayahs.filter((ayah) => ayah.page === page).sort((a, b) => a.numberInSurah - b.numberInSurah);

const BASMALAH_LETTERS = 'بسم الله الرحمن الرحيم';

const lettersOnly = (text: string) => text.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '').replace(/\u0671/g, 'ا');

/**
 * The source text prefixes ayah 1 with the basmalah, which the screen already shows as a header.
 * Drops those four words for display and leaves the rest of the ayah untouched.
 */
export const getAyahDisplayText = (ayah: Ayah): string => {
  if (ayah.numberInSurah !== 1) return ayah.text;
  const words = ayah.text.split(' ');
  const hasBasmalah = lettersOnly(words.slice(0, 4).join(' ')) === BASMALAH_LETTERS;
  return hasBasmalah ? words.slice(4).join(' ') : ayah.text;
};
