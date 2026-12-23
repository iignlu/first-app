import baqarah from '../src/data/baqarah.json';
import { FIRST_PAGE, getAyahDisplayText, getPageAyahs, LAST_PAGE, TOTAL_PAGES } from '../src/data/quran';

const ayahs = baqarah.data.ayahs;

test('the pages cover all 286 ayahs in order', () => {
  const pages = Array.from({ length: TOTAL_PAGES }, (_, i) => getPageAyahs(FIRST_PAGE + i));
  expect(FIRST_PAGE + pages.length - 1).toBe(LAST_PAGE);
  expect(pages.flat().map((ayah) => ayah.numberInSurah)).toEqual(Array.from({ length: 286 }, (_, i) => i + 1));
});

test('ayah 1 is shown without the basmalah and otherwise unchanged', () => {
  const shown = getAyahDisplayText(ayahs[0]);
  expect(shown).toBe('\u0627\u0644\u0653\u0645\u0653');
  expect(ayahs[0].text.endsWith(` ${shown}`)).toBe(true);
});

test('every other ayah is shown exactly as in the source', () => {
  ayahs.slice(1).forEach((ayah) => expect(getAyahDisplayText(ayah)).toBe(ayah.text));
});
