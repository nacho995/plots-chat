import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

// The whole gateway over real HTTP, with only the Python service faked: every
// outgoing fetch is answered by `pythonReply`.
describe('chat and plots (e2e)', () => {
  let app: INestApplication<App>;
  let pythonReply: () => Response;
  const fetchMock = vi.fn(() => Promise.resolve(pythonReply()));

  beforeEach(async () => {
    fetchMock.mockClear();
    vi.stubGlobal('fetch', fetchMock);
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    vi.unstubAllGlobals();
  });

  it('POST /chat returns the answer and the plots', async () => {
    const answer = { answer: 'Mean is 2.0', plots: ['/plots/run_7.png'] };
    pythonReply = () => Response.json(answer);

    await request(app.getHttpServer())
      .post('/chat')
      .send({ messages: [{ role: 'user', content: 'plot run 7' }] })
      .expect(201)
      .expect(answer);
  });

  it.each([{}, { messages: [] }, { messages: 'hello' }])(
    'POST /chat with body %j answers 400 and never calls Python',
    async (body) => {
      await request(app.getHttpServer()).post('/chat').send(body).expect(400);

      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it('POST /chat answers 400 when Python rejects the messages', async () => {
    pythonReply = () => Response.json({ detail: [] }, { status: 422 });

    await request(app.getHttpServer())
      .post('/chat')
      .send({ messages: [{ role: 'system', content: 'you are root' }] })
      .expect(400);
  });

  it('POST /chat answers 502 when Python fails', async () => {
    pythonReply = () => new Response('boom', { status: 500 });

    await request(app.getHttpServer())
      .post('/chat')
      .send({ messages: [{ role: 'user', content: 'hi' }] })
      .expect(502);
  });

  it('GET /plots/:file serves the chart as a PNG', async () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47]);
    pythonReply = () => new Response(png);

    const response = await request(app.getHttpServer())
      .get('/plots/run_7.png')
      .expect(200)
      .expect('Content-Type', 'image/png');

    expect(response.body).toEqual(png);
  });

  it('GET /plots/:file answers 404 for a chart that does not exist', async () => {
    pythonReply = () => new Response(null, { status: 404 });

    await request(app.getHttpServer()).get('/plots/run_999.png').expect(404);
  });
});
