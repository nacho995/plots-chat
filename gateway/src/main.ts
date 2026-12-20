import { NestFactory } from '@nestjs/core';
import { AppModule, ObserveInstrument } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });
  // Loopback by default, so nothing else on the network can reach the gateway
  // and spend the API key. A container sets HOST=0.0.0.0 to be reachable from
  // the other containers on its private network.
  await app.listen(process.env.PORT ?? 3000, process.env.HOST ?? '127.0.0.1');
}
await bootstrap();
