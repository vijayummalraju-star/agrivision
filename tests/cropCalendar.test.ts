import { cropCalendar, daysSincePlanting, stageForDay } from '@/src/constants/cropCalendar';
import { CROPS } from '@/src/constants/crops';
import en from '@/src/i18n/locales/en.json';

describe('crop calendar', () => {
  it('has continuous stages with a name and a check for each', () => {
    const covered = CROPS.filter((crop) => cropCalendar(crop.key));
    expect(covered).toHaveLength(8);
    for (const crop of covered) {
      const { stages } = cropCalendar(crop.key)!;
      expect(stages[0].fromDay).toBe(0);
      stages.forEach((stage, index) => {
        expect(stage.toDay).toBeGreaterThan(stage.fromDay);
        if (index > 0) expect(stage.fromDay).toBe(stages[index - 1].toDay + 1);
        expect(en.calendar.stages[stage.key].name).toBeTruthy();
        expect(en.calendar.stages[stage.key].check).toBeTruthy();
      });
    }
  });

  it('leaves out crops without a usable source', () => {
    for (const crop of ['potato', 'mango', 'banana'] as const) expect(cropCalendar(crop)).toBeNull();
    expect(cropCalendar(null)).toBeNull();
  });

  it('counts calendar days, whatever the time of day', () => {
    expect(daysSincePlanting('2026-06-15', new Date(2026, 5, 15, 0, 1))).toBe(0);
    expect(daysSincePlanting('2026-06-15', new Date(2026, 6, 15, 23, 59))).toBe(30);
    expect(daysSincePlanting('2026-06-15', new Date(2026, 5, 14))).toBe(-1);
    expect(daysSincePlanting('soon')).toBeNull();
  });

  it('finds the stage for a day', () => {
    const { stages } = cropCalendar('maize')!;
    expect(stageForDay(stages, 14)?.key).toBe('establishment');
    expect(stageForDay(stages, 15)?.key).toBe('vegetative');
    expect(stageForDay(stages, 96)).toBeNull();
    expect(stageForDay(stages, -1)).toBeNull();
  });
});
