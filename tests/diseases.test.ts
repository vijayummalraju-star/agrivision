import {
  cropInText,
  filterDiseases,
  findRelatedDiseases,
  localizeDisease,
  parseDiseaseSources,
} from '@/src/services/diseases';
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
    translations: {},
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

describe('localizeDisease', () => {
  const te = { common_name: 'వరి అగ్గి తెగులు', symptoms: 'నూలుకండె ఆకారపు మచ్చలు' };
  const blast = disease({
    common_name: 'Rice blast',
    symptoms: 'Lesions',
    management_chemical: 'Ask locally',
    prevention: 'Scout',
    translations: { te, hi: { common_name: 5 } },
  });

  it('uses the translation, and English where a field has none', () => {
    const result = localizeDisease(blast, 'te');
    expect(result.translated).toBe(true);
    expect(result.disease).toMatchObject({ ...te, prevention: 'Scout', management_chemical: 'Ask locally' });
  });

  it('never replaces chemical guidance, even if the row contains a translation', () => {
    const row = disease({
      management_chemical: 'English',
      translations: { te: { ...te, management_chemical: 'అనువాదం' } },
    });
    expect(localizeDisease(row, 'te').disease.management_chemical).toBe('English');
  });

  it('falls back to English for missing or malformed translations', () => {
    expect(localizeDisease(blast, 'hi')).toEqual({ disease: blast, translated: false });
    expect(localizeDisease(blast, 'en').translated).toBe(false);
    for (const translations of [null, 'x', [], { te: null }]) {
      expect(localizeDisease(disease({ translations }), 'te').translated).toBe(false);
    }
  });

  it('can be searched by the translated name', () => {
    expect(filterDiseases([blast], { search: 'అగ్గి' })).toEqual([blast]);
  });
});

describe('findRelatedDiseases', () => {
  const library = [
    disease({ id: 'eb', common_name: 'Early blight', scientific_name: 'Alternaria solani', crops_affected: ['tomato', 'potato'] }),
    disease({ id: 'lb', common_name: 'Late blight', scientific_name: 'Phytophthora infestans', crops_affected: ['tomato', 'potato'] }),
    disease({ id: 'lbp', common_name: 'Late blight of potato', scientific_name: 'Phytophthora infestans', crops_affected: ['potato'] }),
    disease({ id: 'pm', common_name: 'Powdery mildew of mango', scientific_name: 'Oidium mangiferae', crops_affected: ['mango'] }),
    disease({ id: 'cv', common_name: 'Chili leaf curl virus', crops_affected: ['chili'] }),
    disease({ id: 'n', common_name: 'Nitrogen deficiency', crops_affected: ['maize'], translations: { te: { common_name: 'నత్రజని లోపం', symptoms: 'x' } } }),
  ];
  const ids = (issue: string, crop: string | null) => findRelatedDiseases(issue, library, crop).map((d) => d.id);

  it('matches names regardless of case, punctuation and spelling of chilli', () => {
    expect(ids('Possible early-blight (Alternaria)', 'tomato')).toEqual(['eb']);
    expect(ids('Chilli leaf curl virus', null)).toEqual(['cv']);
    expect(ids('సాధ్యమైన నత్రజని లోపం', null)).toEqual(['n']);
  });

  it('shows one entry per organism, the one for the crop first', () => {
    expect(ids('Late blight', 'potato')).toEqual(['lbp']);
    expect(ids('Late blight', 'tomato')).toEqual(['lb']);
  });

  it('uses the short name only when the crop is known', () => {
    expect(ids('Powdery mildew', 'mango')).toEqual(['pm']);
    expect(ids('Powdery mildew', null)).toEqual([]);
  });

  it('suggests nothing for another crop, part of a word or an empty name', () => {
    expect(ids('Early blight', 'mango')).toEqual([]);
    expect(ids('Late blightlike marks', 'tomato')).toEqual([]);
    expect(ids('  ', 'tomato')).toEqual([]);
  });

  it('finds the crop in a plant name', () => {
    expect(cropInText('Tomato (Solanum lycopersicum)')).toBe('tomato');
    expect(cropInText('Chili pepper')).toBe('chili');
    expect(cropInText('Licorice')).toBeNull();
    expect(cropInText(null)).toBeNull();
  });
});
