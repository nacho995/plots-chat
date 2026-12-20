import { BadRequestException } from '@nestjs/common';
import { ChatController } from './chat.controller.js';
import { ChatService } from './chat.service.js';

describe('ChatController', () => {
  const chat = vi.fn();
  const controller = new ChatController({ chat } as unknown as ChatService);

  beforeEach(() => {
    chat.mockReset();
  });

  it('forwards the messages and returns what the service answers', async () => {
    const messages = [{ role: 'user', content: 'plot run 7' }];
    chat.mockResolvedValue({ answer: 'done', plots: [] });

    await expect(controller.chat(messages)).resolves.toEqual({
      answer: 'done',
      plots: [],
    });
    expect(chat).toHaveBeenCalledWith(messages);
  });

  it.each([undefined, null, 'hello', 7, {}, []])(
    'answers 400 without calling the service when messages is %j',
    async (messages) => {
      await expect(controller.chat(messages)).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(chat).not.toHaveBeenCalled();
    },
  );
});
