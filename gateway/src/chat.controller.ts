import { BadRequestException, Body, Controller, Post } from '@nestjs/common';
import { ChatService } from './chat.service.js';

@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post()
  async chat(@Body('messages') messages: unknown): Promise<unknown> {
    // Cheap check here; Python validates roles and content in detail.
    if (!Array.isArray(messages) || messages.length === 0) {
      throw new BadRequestException('messages must be a non-empty array');
    }
    return this.chatService.chat(messages);
  }
}
