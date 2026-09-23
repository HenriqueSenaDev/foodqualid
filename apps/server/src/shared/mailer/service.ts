import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

export interface SendMailParams {
  to: string;
  subject: string;
  html: string;
}

@Injectable()
export class MailerService {
  private readonly logger = new Logger(MailerService.name);
  private readonly from: string;
  private readonly transporter: Transporter | null;

  constructor(private readonly config: ConfigService) {
    const host = this.config.get<string>('SMTP_HOST');
    this.from = this.config.get<string>('MAIL_FROM') ?? 'nao-responda@foodqualid.com';

    if (!host) {
      this.transporter = null;
      this.logger.warn(
        'SMTP_HOST is not configured, outgoing e-mails will only be logged',
      );
      return;
    }

    const port = Number(this.config.get<string>('SMTP_PORT') ?? 587);
    const secure = this.config.get<string>('SMTP_SECURE') === 'true';
    const user = this.config.get<string>('SMTP_USER');
    const pass = this.config.get<string>('SMTP_PASS');

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: user && pass ? { user, pass } : undefined,
    });
  }

  async sendMail({ to, subject, html }: SendMailParams): Promise<void> {
    if (!this.transporter) {
      this.logger.log(`E-mail not sent (SMTP disabled) to=${to} subject=${subject}`);
      return;
    }

    await this.transporter.sendMail({ from: this.from, to, subject, html });
    this.logger.log(`E-mail sent to=${to} subject=${subject}`);
  }
}
