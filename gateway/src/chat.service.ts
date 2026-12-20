import {
  BadGatewayException,
  BadRequestException,
  Injectable,
} from '@nestjs/common';
import { PYTHON_SERVICE_URL } from './config.js';

// The Python FastAPI service that holds the AI brain.

@Injectable()
export class ChatService {
  async chat(messages: unknown[]): Promise<unknown> {
    const response = await fetch(`${PYTHON_SERVICE_URL}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages }),
    });

    // 422 means Python rejected the shape of the messages: the caller's fault.
    if (response.status === 422) {
      throw new BadRequestException('Invalid messages');
    }
    if (!response.ok) {
      throw new BadGatewayException(`Python service error: ${response.status}`);
    }

    return response.json();
  }
}
