import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  EMAIL_MAX_LENGTH_MESSAGE,
  PASSWORD_MAX_BYTES_MESSAGE,
} from '../src/common/auth/credential-limits';
import { RecoverPasswordDto } from '../src/common/auth/recover-password.dto';
import { ResetPasswordDto } from '../src/common/auth/reset-password.dto';
import { SignInDto } from '../src/common/auth/sign-in.dto';
import { renderResetPasswordPage } from '../src/common/auth/views/reset-password.view';

const email = 'consultora@foodqualid.com';
const longEmail = `${'a'.repeat(64)}@${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(58)}.com`;

async function messages(dto: object) {
  return (await validate(dto)).flatMap((error) => Object.values(error.constraints ?? {}));
}

describe('CT-US2.1.1-20 limite de caracteres de e-mail e senha', () => {
  it('aceita senha de até 72 bytes no login e na redefinição', async () => {
    const password = 'a'.repeat(72);

    expect(await messages(plainToInstance(SignInDto, { email, password }))).toEqual([]);
    expect(await messages(plainToInstance(ResetPasswordDto, { token: 't', password }))).toEqual([]);
  });

  it('recusa senha acima de 72 bytes, contando acentos como 2 bytes', async () => {
    for (const password of ['a'.repeat(73), 'é'.repeat(37)]) {
      expect(await messages(plainToInstance(SignInDto, { email, password }))).toEqual([
        PASSWORD_MAX_BYTES_MESSAGE,
      ]);
      expect(await messages(plainToInstance(ResetPasswordDto, { token: 't', password }))).toEqual([
        PASSWORD_MAX_BYTES_MESSAGE,
      ]);
    }
  });

  it('recusa e-mail acima de 254 caracteres no login e na recuperação', async () => {
    expect(longEmail.length).toBe(255);

    expect(
      await messages(plainToInstance(SignInDto, { email: longEmail, password: 'senha123' })),
    ).toContain(EMAIL_MAX_LENGTH_MESSAGE);
    expect(await messages(plainToInstance(RecoverPasswordDto, { email: longEmail }))).toContain(
      EMAIL_MAX_LENGTH_MESSAGE,
    );
  });

  it('limita os campos da página de redefinição de senha', () => {
    const html = renderResetPasswordPage({ token: 'token' });

    expect(html.match(/maxlength="72"/g)).toHaveLength(2);
    expect(html).toContain('var PASSWORD_MAX_BYTES = 72;');
  });
});
