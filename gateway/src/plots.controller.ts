import {
  Controller,
  Get,
  NotFoundException,
  Param,
  StreamableFile,
} from '@nestjs/common';
import { PYTHON_SERVICE_URL } from './config.js';

@Controller('plots')
export class PlotsController {
  // Fetches the chart from Python so the browser only ever talks to the gateway.
  @Get(':file')
  async plot(@Param('file') file: string): Promise<StreamableFile> {
    const response = await fetch(
      `${PYTHON_SERVICE_URL}/plots/${encodeURIComponent(file)}`,
    );
    if (!response.ok) {
      throw new NotFoundException();
    }
    const image = Buffer.from(await response.arrayBuffer());
    return new StreamableFile(image, { type: 'image/png' });
  }
}
