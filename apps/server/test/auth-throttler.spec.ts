import 'reflect-metadata';
import { INestApplication, UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ThrottlerModule } from '@nestjs/throttler';
import { AddressInfo } from 'net';
import {
  AUTH_THROTTLE_LIMIT,
  AUTH_THROTTLE_TTL_MS,
  AuthThrottlerGuard,
} from '../src/common/auth/auth-throttler.guard';
import { AuthController } from '../src/common/auth/controller';
import { AuthService } from '../src/common/auth/service';

describe('CT-US2.1.1-19 limite de tentativas de login', () => {
  let app: INestApplication;
  let baseUrl: string;

  beforeEach(async () => {
    const authService = {
      signIn: jest.fn().mockRejectedValue(new UnauthorizedException('E-mail ou senha inválidos')),
    };
    const moduleRef = await Test.createTestingModule({
      imports: [
        ThrottlerModule.forRoot([{ ttl: AUTH_THROTTLE_TTL_MS, limit: AUTH_THROTTLE_LIMIT }]),
      ],
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: authService }, AuthThrottlerGuard],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.listen(0);
    baseUrl = `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}`;
  });

  afterEach(() => app.close());

  function signIn(email: string) {
    return fetch(`${baseUrl}/auth/sign-in`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'senhaErrada' }),
    });
  }

  it('bloqueia com 429 depois do limite de tentativas para o mesmo e-mail', async () => {
    for (let attempt = 0; attempt < AUTH_THROTTLE_LIMIT; attempt++) {
      expect((await signIn('consultora@foodqualid.com')).status).toBe(401);
    }

    const blocked = await signIn(' CONSULTORA@foodqualid.com ');
    expect(blocked.status).toBe(429);
    expect((await blocked.json()).message).toMatch(/^Muitas tentativas\. Aguarde \d+ segundos/);
  });

  it('não bloqueia outro e-mail por causa das tentativas de um e-mail', async () => {
    for (let attempt = 0; attempt <= AUTH_THROTTLE_LIMIT; attempt++) {
      await signIn('consultora@foodqualid.com');
    }

    expect((await signIn('funcionario@foodqualid.com')).status).toBe(401);
  });
});
