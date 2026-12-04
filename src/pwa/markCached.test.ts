import { CACHE_HEADER } from '../data/useTerm.ts';
import { markCachedResponse } from './markCached.ts';

describe('markCachedResponse (service worker eklentisi)', () => {
  it('önbellekten gelen yanıta işaret başlığı ekler, gövde ve durum korunur', async () => {
    const cached = new Response('{"a":1}', { status: 200, headers: { 'content-type': 'application/json' } });
    const out = await markCachedResponse({ cachedResponse: cached });
    expect(out!.headers.get(CACHE_HEADER)).toBe('1');
    expect(out!.headers.get('content-type')).toBe('application/json');
    expect(out!.status).toBe(200);
    expect(await out!.text()).toBe('{"a":1}');
  });
  it('önbellekte yoksa null', async () => {
    expect(await markCachedResponse({ cachedResponse: undefined })).toBeNull();
  });
});
