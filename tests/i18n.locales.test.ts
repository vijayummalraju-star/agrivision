/// <reference types="node" />
import fs from 'node:fs';
import path from 'node:path';
import { CROPS, DISEASE_CATEGORIES, TIP_COUNT } from '@/src/constants/crops';
import en from '@/src/i18n/locales/en.json';
import hi from '@/src/i18n/locales/hi.json';
import te from '@/src/i18n/locales/te.json';

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ''): Record<string, string> {
  return Object.entries(tree).reduce<Record<string, string>>((all, [key, value]) => {
    const full = prefix ? `${prefix}.${key}` : key;
    return typeof value === 'string' ? { ...all, [full]: value } : { ...all, ...flatten(value, full) };
  }, {});
}

const EN = flatten(en);
const LOCALES: [string, Record<string, string>, RegExp][] = [
  ['te', flatten(te), /[\u0C00-\u0C7F]/],
  ['hi', flatten(hi), /[\u0900-\u097F]/],
];

/** Values that are the same in every language (names and formats). */
const UNTRANSLATED = new Set(['app.name', 'plants.datePlaceholder']);

const placeholders = (text: string) => (text.match(/\{\{\s*\w+\s*\}\}/g) ?? []).sort();

function sourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(full);
    return /\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

const ROOT = path.resolve(__dirname, '..');
const GROUPS = Object.keys(en).join('|');
/** Quoted strings such as 'errors.network' that name a translation. */
const KEY_LITERAL = new RegExp(`['"\`]((?:${GROUPS})\\.[A-Za-z0-9_.]+)['"\`]`, 'g');
/** File names and similar strings that only look like keys. */
const NOT_KEYS = new Set(['scan.jpg']);

function usedKeys(): Map<string, string> {
  const found = new Map<string, string>();
  for (const dir of ['app', 'src']) {
    for (const file of sourceFiles(path.join(ROOT, dir))) {
      const text = fs.readFileSync(file, 'utf8');
      for (const match of text.matchAll(KEY_LITERAL)) {
        if (!NOT_KEYS.has(match[1])) found.set(match[1], path.relative(ROOT, file));
      }
    }
  }
  return found;
}

describe('translations', () => {
  it('has no Hindi sentence that lost its last letter', () => {
    // An old bulk edit cut one character before every full stop ("है।" became "ह।").
    const cut = /(^|\s)(ह|सक|ग|गय|थ|हु|मिल|होग|जाएग|जाएँग|नही|दे|ले|रखे|देखे|चुने|लिखे|पढ़े|पूछे|करे|जवा|सुझा)।/;
    const broken = Object.entries(flatten(hi)).filter(([, text]) => cut.test(text));
    expect(broken).toEqual([]);
  });

  it.each(LOCALES)('%s has exactly the same keys as en', (_code, locale) => {
    expect(Object.keys(locale).sort()).toEqual(Object.keys(EN).sort());
  });

  it.each(LOCALES)('%s uses the same placeholders as en', (_code, locale) => {
    const different = Object.keys(EN).filter(
      (key) => placeholders(locale[key] ?? '').join() !== placeholders(EN[key]).join(),
    );
    expect(different).toEqual([]);
  });

  it.each(LOCALES)('%s is written in its own script', (_code, locale, script) => {
    const notTranslated = Object.keys(locale).filter(
      (key) => !UNTRANSLATED.has(key) && !script.test(locale[key]),
    );
    expect(notTranslated).toEqual([]);
  });

  it('hi has no words cut off before a full stop', () => {
    // Every "है।" once lost its last sign and became "ह।". These endings are never real words.
    const cut = /(^|\s)(ह|सक|गय|ग|करे|लिखे|चुने|खोले|देखे|रखे|जाएग|जाएँग|होग|हु|नही|थ|मिल|रह)।/;
    const HI = LOCALES[1][1];
    expect(Object.keys(HI).filter((key) => cut.test(HI[key]))).toEqual([]);
    expect(Object.keys(HI).filter((key) => /[\u0C00-\u0C7F]/.test(HI[key]))).toEqual([]);
  });

  it('has no empty text in any language', () => {
    for (const locale of [EN, ...LOCALES.map(([, values]) => values)]) {
      expect(Object.keys(locale).filter((key) => !locale[key].trim())).toEqual([]);
    }
  });

  it('does not use plural forms, which need Intl.PluralRules on the device', () => {
    const plural = Object.keys(EN).filter((key) => /_(zero|one|two|few|many|other)$/.test(key));
    expect(plural).toEqual([]);
    const counted = Object.keys(EN).filter((key) => /\{\{\s*count\s*\}\}/.test(EN[key]));
    expect(counted).toEqual([]);
  });

  it('contains every key that the app refers to by name', () => {
    const used = usedKeys();
    expect(used.size).toBeGreaterThan(200);
    const allKeys = Object.keys(EN);
    // A name may also be a group that the code completes, such as 'legal.privacy'.
    const exists = (key: string) => key in EN || allKeys.some((full) => full.startsWith(`${key}.`));
    const missing = [...used].filter(([key]) => !exists(key)).map(([key, file]) => `${key} (${file})`);
    expect(missing).toEqual([]);
  });

  it('has a name for every crop and disease category', () => {
    for (const crop of CROPS) expect(EN[`crops.${crop.key}`]).toBeTruthy();
    for (const category of DISEASE_CATEGORIES) expect(EN[`diseaseCategories.${category}`]).toBeTruthy();
  });

  it('has a label for every scan outcome', () => {
    for (const status of ['healthy', 'possible_issue', 'uncertain', 'not_a_plant', 'failed', 'pending']) {
      expect(EN[`assessment.${status}`]).toBeTruthy();
    }
    for (const status of ['healthy', 'possible_issue', 'uncertain', 'not_a_plant']) {
      expect(EN[`result.statusHelp.${status}`]).toBeTruthy();
    }
  });

  it('has exactly TIP_COUNT daily tips, without doses or quantities', () => {
    const tipKeys = Object.keys(EN).filter((key) => key.startsWith('tips.'));
    expect(tipKeys.sort()).toEqual(Array.from({ length: TIP_COUNT }, (_, index) => `tips.${index}`));
    for (const locale of [EN, ...LOCALES.map(([, values]) => values)]) {
      for (const key of tipKeys) expect(locale[key]).not.toMatch(/\d/);
    }
  });

  it('never states a confidence figure or percentage', () => {
    for (const locale of [EN, ...LOCALES.map(([, values]) => values)]) {
      expect(Object.keys(locale).filter((key) => locale[key].includes('%'))).toEqual([]);
    }
    expect(Object.keys(EN).filter((key) => /confiden|accura(te|cy) of \d/i.test(EN[key]))).toEqual([]);
  });

  it('labels demo data and states the educational purpose', () => {
    expect(EN['demo.body']).toMatch(/not a real AI analysis/i);
    expect(EN['disclaimer.educational']).toMatch(/not a laboratory diagnosis/i);
  });
});
