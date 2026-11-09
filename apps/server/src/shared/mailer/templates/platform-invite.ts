import { UserRole } from '@prisma/client';

export type PlatformInviteRole = typeof UserRole.OWNER | typeof UserRole.EMPLOYEE;

export interface PlatformInviteParams {
  recipientName: string;
  recipientEmail: string;
  temporaryPassword: string;
  companyName: string;
  role: PlatformInviteRole;
}

export interface PlatformInviteTemplate {
  subject: string;
  html: string;
}

const ROLE_LABELS: Record<PlatformInviteRole, string> = {
  [UserRole.OWNER]: 'propriet&aacute;rio',
  [UserRole.EMPLOYEE]: 'funcion&aacute;rio',
};

const escapeHtml = (value: string): string =>
  value.replace(
    /[&<>"']/g,
    (char) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[char]!,
  );

export function platformInviteTemplate({
  recipientName,
  recipientEmail,
  temporaryPassword,
  companyName,
  role,
}: PlatformInviteParams): PlatformInviteTemplate {
  const subject = `Convite para a plataforma FoodQualid - ${companyName}`;

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(subject)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#F4F4F4;font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#F4F4F4;padding:24px 0;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background-color:#FFFFFF;border-radius:12px;overflow:hidden;">
            <tr>
              <td style="background-color:#123B35;padding:24px;">
                <h1 style="margin:0;color:#FFFFFF;font-size:20px;">FoodQualid</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:24px;color:#123B35;font-size:15px;line-height:22px;">
                <p style="margin:0 0 16px 0;">Ol&aacute;, ${escapeHtml(recipientName)}!</p>
                <p style="margin:0 0 16px 0;">
                  Voc&ecirc; foi convidado para a plataforma FoodQualid como ${ROLE_LABELS[role]} da empresa
                  <strong>${escapeHtml(companyName)}</strong>.
                </p>
                <p style="margin:0 0 8px 0;">Use os dados abaixo para o seu primeiro acesso:</p>
                <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 16px 0;background-color:#F4F4F4;border-radius:8px;padding:16px;">
                  <tr>
                    <td style="padding:12px 16px;color:#123B35;font-size:15px;line-height:22px;">
                      <div><strong>E-mail:</strong> ${escapeHtml(recipientEmail)}</div>
                      <div><strong>Senha tempor&aacute;ria:</strong> ${escapeHtml(temporaryPassword)}</div>
                    </td>
                  </tr>
                </table>
                <p style="margin:0 0 16px 0;">
                  Por seguran&ccedil;a, altere a sua senha tempor&aacute;ria no primeiro acesso.
                </p>
                <p style="margin:0;">Bem-vindo &agrave; FoodQualid!</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, html };
}