import { ExecutionContext, Injectable } from '@nestjs/common';
import { ThrottlerException, ThrottlerGuard, ThrottlerLimitDetail } from '@nestjs/throttler';

export const AUTH_THROTTLE_LIMIT = 5;
export const AUTH_THROTTLE_TTL_MS = 60_000;

@Injectable()
export class AuthThrottlerGuard extends ThrottlerGuard {
  protected async getTracker(req: Record<string, any>): Promise<string> {
    const ip = await super.getTracker(req);
    const email = req.body?.email;

    return typeof email === 'string' ? `${ip}:${email.trim().toLowerCase()}` : ip;
  }

  protected async throwThrottlingException(
    _context: ExecutionContext,
    { timeToBlockExpire }: ThrottlerLimitDetail,
  ): Promise<void> {
    throw new ThrottlerException(
      `Muitas tentativas. Aguarde ${Math.max(timeToBlockExpire, 1)} segundos e tente novamente.`,
    );
  }
}
