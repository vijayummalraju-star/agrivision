import { fetchForecast, searchPlaces, weatherTips, type WeatherDay } from '@/src/services/weather';

const PLACE = { name: 'Guntur', region: 'Andhra Pradesh, India', latitude: 16.3, longitude: 80.45 };

const day = (overrides: Partial<WeatherDay> = {}, index = 0): WeatherDay => ({
  date: `2026-07-0${index + 1}`,
  minC: 24,
  maxC: 33,
  rainMm: 0.5,
  humidity: 60,
  ...overrides,
});
const week = (overrides: Partial<WeatherDay> = {}) =>
  Array.from({ length: 7 }, (_, index) => day(overrides, index));
const keys = (days: WeatherDay[]) => weatherTips(days).map((tip) => tip.key);

describe('weatherTips', () => {
  it('says nothing for ordinary or missing weather', () => {
    expect(keys(week())).toEqual([]);
    expect(keys([])).toEqual([]);
    expect(keys(week({ minC: null, maxC: null, rainMm: null, humidity: null }))).toEqual([]);
  });

  it('names the first day of each condition', () => {
    const days = week();
    days[2] = day({ humidity: 90, minC: 20, maxC: 28 }, 2);
    days[4] = day({ rainMm: 60 }, 4);
    expect(weatherTips(days)).toEqual([
      { key: 'heavyRain', date: '2026-07-05' },
      { key: 'humid', date: '2026-07-03' },
    ]);
  });

  it('covers heat, cold, near rain and dry spells', () => {
    expect(keys(week({ maxC: 42, rainMm: 0 }))).toEqual(['heat', 'dry']);
    expect(keys(week({ minC: 2, maxC: 15 }))).toEqual(['cold']);
    expect(keys([day({ rainMm: 8 }), ...week().slice(1)])).toEqual(['rain']);
    // A saved forecast with few days left is not enough to call it a dry spell.
    expect(keys(week({ maxC: 37, rainMm: 0 }).slice(5))).toEqual([]);
  });
});

describe('Open-Meteo requests', () => {
  const fetchMock = jest.fn();
  const reply = (body: unknown, ok = true) => ({ ok, json: async () => body });
  const original = globalThis.fetch;
  beforeEach(() => {
    fetchMock.mockReset();
    globalThis.fetch = fetchMock as never;
  });
  afterAll(() => {
    globalThis.fetch = original;
  });

  it('sends only the typed name and keeps a rounded position', async () => {
    fetchMock.mockResolvedValue(
      reply({ results: [{ name: 'Guntur', latitude: 16.29974, longitude: 80.45729, admin1: 'Andhra Pradesh', country: 'India' }] }),
    );
    await expect(searchPlaces(' Guntur & x ', 'te')).resolves.toEqual([
      { name: 'Guntur', region: 'Andhra Pradesh, India', latitude: 16.3, longitude: 80.46 },
    ]);
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://geocoding-api.open-meteo.com/v1/search?name=Guntur%20%26%20x&count=8&language=te&format=json',
    );
  });

  it('returns an empty list when nothing matches', async () => {
    fetchMock.mockResolvedValue(reply({ generationtime_ms: 0.1 }));
    await expect(searchPlaces('zzz', 'en')).resolves.toEqual([]);
  });

  it('reads a forecast and accepts missing columns', async () => {
    fetchMock.mockResolvedValue(
      reply({ daily: { time: ['2026-07-01'], temperature_2m_max: [31.2], temperature_2m_min: [null] } }),
    );
    await expect(fetchForecast(PLACE)).resolves.toEqual([
      { date: '2026-07-01', maxC: 31.2, minC: null, rainMm: null, humidity: null },
    ]);
  });

  it.each([
    ['a server error', () => fetchMock.mockResolvedValue(reply({}, false))],
    ['no connection', () => fetchMock.mockRejectedValue(new Error('Network request failed'))],
    ['an unexpected reply', () => fetchMock.mockResolvedValue(reply({ daily: { time: 'x' } }))],
  ])('reports %s with a translated message key', async (_label, arrange) => {
    arrange();
    await expect(fetchForecast(PLACE)).rejects.toThrow('errors.weatherUnavailable');
  });
});
