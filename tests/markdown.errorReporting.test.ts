import { redactErrorText } from '@/src/services/errorReporting';
import { parseMarkdown } from '@/src/utils/markdown';
import { isScanRunning } from '@/src/utils/scanStatus';
import type { Scan } from '@/src/types/database';

describe('parseMarkdown', () => {
  it('reads bold text, headings and lists', () => {
    expect(parseMarkdown('## Water\n\nUse **less** water\n- one\n2. two')).toEqual([
      { kind: 'heading', parts: [{ text: 'Water', bold: false }] },
      {
        kind: 'text',
        parts: [
          { text: 'Use ', bold: false },
          { text: 'less', bold: true },
          { text: ' water', bold: false },
        ],
      },
      { kind: 'bullet', marker: '•', parts: [{ text: 'one', bold: false }] },
      { kind: 'bullet', marker: '2.', parts: [{ text: 'two', bold: false }] },
    ]);
  });

  it('keeps unmatched marks as text', () => {
    expect(parseMarkdown('5 ** 2 and **open')[0].parts).toEqual([{ text: '5 ** 2 and **open', bold: false }]);
  });
});

describe('redactErrorText', () => {
  it('removes addresses, links, ids and tokens', () => {
    const text = redactErrorText(
      'Failed https://x.supabase.co/a?token=1 for asha@example.com aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9abc 9876543210',
    );
    expect(text).toBe('Failed [url] for [email] [id] [token] [number]');
  });
});

describe('isScanRunning', () => {
  const now = Date.parse('2026-12-22T10:00:00Z');
  const scan = (status: Scan['status'], secondsAgo: number) =>
    ({ status, updated_at: new Date(now - secondsAgo * 1000).toISOString() }) as Scan;

  it('is true only for a recent unfinished scan', () => {
    expect(isScanRunning(scan('processing', 30), now)).toBe(true);
    expect(isScanRunning(scan('processing', 121), now)).toBe(false);
    expect(isScanRunning(scan('failed', 1), now)).toBe(false);
    expect(isScanRunning(null, now)).toBe(false);
  });
});
