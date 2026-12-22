import { filterDiseases, parseDiseaseSources } from '@/src/services/diseases';
import { localizeDisease } from '@/src/i18n/diseaseText';
import hi from '@/src/i18n/diseases/hi.json';
import te from '@/src/i18n/diseases/te.json';
import type { Disease } from '@/src/types/database';

function disease(overrides: Partial<Disease>): Disease {
  return {
    id: 'id',
    common_name: 'Name',
    scientific_name: null,
    category: null,
    crops_affected: [],
    symptoms: '',
    management_cultural: null,
    management_chemical: null,
    prevention: null,
    sources: [],
    verified: true,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

const LIBRARY: Disease[] = [
  disease({
    id: 'blast',
    common_name: 'Rice blast',
    scientific_name: 'Magnaporthe oryzae',
    category: 'fungal',
    crops_affected: ['rice'],
    symptoms: 'Diamond-shaped lesions on leaves',
  }),
  disease({
    id: 'late',
    common_name: 'Late blight',
    scientific_name: 'Phytophthora infestans',
    category: 'oomycete',
    crops_affected: ['tomato', 'potato'],
    symptoms: 'Dark water-soaked patches',
  }),
  disease({
    id: 'wilt',
    common_name: 'Bacterial wilt',
    category: 'bacterial',
    crops_affected: ['Tomato', 'chili'],
    symptoms: 'Sudden wilting of the whole plant',
  }),
];

const ids = (list: Disease[]) => list.map((item) => item.id);

describe('filterDiseases', () => {
  it('returns everything without filters', () => {
    expect(ids(filterDiseases(LIBRARY, {}))).toEqual(['blast', 'late', 'wilt']);
    expect(ids(filterDiseases(LIBRARY, { search: '   ', crop: null, category: null }))).toEqual([
      'blast',
      'late',
      'wilt',
    ]);
  });

  it('searches names, scientific names, symptoms and crops without regard to case', () => {
    expect(ids(filterDiseases(LIBRARY, { search: 'BLIGHT' }))).toEqual(['late']);
    expect(ids(filterDiseases(LIBRARY, { search: 'oryzae' }))).toEqual(['blast']);
    expect(ids(filterDiseases(LIBRARY, { search: 'wilting' }))).toEqual(['wilt']);
    expect(ids(filterDiseases(LIBRARY, { search: 'potato' }))).toEqual(['late']);
  });

  it('filters by crop and by category', () => {
    expect(ids(filterDiseases(LIBRARY, { crop: 'tomato' }))).toEqual(['late', 'wilt']);
    expect(ids(filterDiseases(LIBRARY, { category: 'fungal' }))).toEqual(['blast']);
  });

  it('combines filters', () => {
    expect(ids(filterDiseases(LIBRARY, { crop: 'tomato', category: 'bacterial' }))).toEqual(['wilt']);
    expect(ids(filterDiseases(LIBRARY, { crop: 'rice', search: 'blight' }))).toEqual([]);
  });
});

describe('localizeDisease', () => {
  it('translates a known entry and leaves its other fields and unknown entries alone', () => {
    const local = localizeDisease(LIBRARY[0], 'te');
    expect(local.common_name).toMatch(/[\u0C00-\u0C7F]/);
    expect(local.scientific_name).toBe('Magnaporthe oryzae');
    expect(localizeDisease(LIBRARY[0], 'en')).toBe(LIBRARY[0]);
    expect(localizeDisease(LIBRARY[2], 'hi')).toBe(LIBRARY[2]);
  });

  it('finds an entry by its translated and its English name', () => {
    const name = localizeDisease(LIBRARY[1], 'hi').common_name;
    expect(ids(filterDiseases(LIBRARY, { search: name, locale: 'hi' }))).toEqual(['late']);
    expect(ids(filterDiseases(LIBRARY, { search: 'late blight', locale: 'hi' }))).toEqual(['late']);
  });

  it('has the same complete entries in both languages', () => {
    expect(Object.keys(te).sort()).toEqual(Object.keys(hi).sort());
    for (const entry of [...Object.values(te), ...Object.values(hi)]) {
      expect(Object.values(entry).every((text) => text.trim().length > 0)).toBe(true);
    }
  });
});

describe('parseDiseaseSources', () => {
  it('keeps well-formed sources', () => {
    expect(
      parseDiseaseSources([{ authority: 'ICAR', note: 'Crop guide' }, { authority: 'State university' }]),
    ).toEqual([
      { authority: 'ICAR', note: 'Crop guide' },
      { authority: 'State university', note: undefined },
    ]);
  });

  it('ignores anything malformed', () => {
    expect(parseDiseaseSources(null)).toEqual([]);
    expect(parseDiseaseSources('ICAR')).toEqual([]);
    expect(parseDiseaseSources({ authority: 'ICAR' })).toEqual([]);
    expect(
      parseDiseaseSources([null, 'text', 5, {}, { authority: '' }, { authority: 7 }, { authority: 'OK', note: 3 }]),
    ).toEqual([{ authority: 'OK', note: undefined }]);
  });
});
