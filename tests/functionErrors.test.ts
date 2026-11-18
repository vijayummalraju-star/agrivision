import { toEdgeFunctionError } from '@/src/services/functionErrors';

function httpError(status: number, body: unknown) {
  return Object.assign(new Error('Edge Function returned a non-2xx status code'), {
    context: { status, json: async () => body },
  });
}

describe('toEdgeFunctionError', () => {
  it('reads code and message from the function response', async () => {
    const err = await toEdgeFunctionError(
      httpError(503, { error: 'AI analysis is not configured', code: 'AI_PROVIDER_NOT_CONFIGURED' }),
    );
    expect(err.code).toBe('AI_PROVIDER_NOT_CONFIGURED');
    expect(err.status).toBe(503);
    expect(err.message).toBe('AI analysis is not configured');
  });

  it('falls back when the body is not JSON', async () => {
    const error = Object.assign(new Error('boom'), {
      context: {
        status: 500,
        json: async () => {
          throw new SyntaxError('bad json');
        },
      },
    });
    const err = await toEdgeFunctionError(error);
    expect([err.code, err.status, err.message]).toEqual([null, 500, 'boom']);
  });

  it('handles network errors without a response', async () => {
    const err = await toEdgeFunctionError(new TypeError('Network request failed'));
    expect([err.code, err.status, err.message]).toEqual([null, null, 'Network request failed']);
  });
});
