import { BadGatewayException, BadRequestException } from '@nestjs/common';
import { ChatService } from './chat.service.js';
import { PYTHON_SERVICE_URL } from './config.js';

/** Replace global fetch with one that always answers the same way. */
function stubFetch(status: number, body: unknown) {
  const fetchMock = vi.fn(() =>
    Promise.resolve(new Response(JSON.stringify(body), { status })),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('ChatService', () => {
  const service = new ChatService();
  const messages = [{ role: 'user', content: 'plot run 7' }];

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('posts the messages to the Python service and returns its answer', async () => {
    const answer = { answer: 'Mean is 2.0', plots: ['/plots/run_7.png'] };
    const fetchMock = stubFetch(200, answer);

    await expect(service.chat(messages)).resolves.toEqual(answer);

    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe(`${PYTHON_SERVICE_URL}/chat`);
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body as string)).toEqual({ messages });
  });

  it('turns a 422 from Python into a 400: the caller sent bad messages', async () => {
    stubFetch(422, { detail: [] });

    await expect(service.chat(messages)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it.each([500, 503, 404])(
    'turns a %i from Python into a 502',
    async (status) => {
      stubFetch(status, {});

      await expect(service.chat(messages)).rejects.toBeInstanceOf(
        BadGatewayException,
      );
    },
  );
});
