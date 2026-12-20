import { NotFoundException } from '@nestjs/common';
import { PYTHON_SERVICE_URL } from './config.js';
import { PlotsController } from './plots.controller.js';

const PNG_BYTES = Buffer.from([0x89, 0x50, 0x4e, 0x47]);

function stubFetch(status: number, body: BodyInit | null = null) {
  const fetchMock = vi.fn(() =>
    Promise.resolve(new Response(body, { status })),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('PlotsController', () => {
  const controller = new PlotsController();

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns the image bytes it fetched from the Python service', async () => {
    const fetchMock = stubFetch(200, PNG_BYTES);

    const file = await controller.plot('run_7.png');

    expect(fetchMock).toHaveBeenCalledWith(
      `${PYTHON_SERVICE_URL}/plots/run_7.png`,
    );
    expect(file.getHeaders().type).toBe('image/png');
    const chunks: Buffer[] = [];
    for await (const chunk of file.getStream()) {
      chunks.push(chunk as Buffer);
    }
    expect(Buffer.concat(chunks)).toEqual(PNG_BYTES);
  });

  it('encodes the file name so it cannot climb out of /plots', async () => {
    const fetchMock = stubFetch(404);

    await expect(controller.plot('../../.env')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(fetchMock).toHaveBeenCalledWith(
      `${PYTHON_SERVICE_URL}/plots/..%2F..%2F.env`,
    );
  });

  it('answers 404 when the Python service does not have the chart', async () => {
    stubFetch(404);

    await expect(controller.plot('run_999.png')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
