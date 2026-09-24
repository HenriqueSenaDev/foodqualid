export interface PasswordRecoveryParams {
  userName: string;
  userEmail: string;
  resetPasswordUrl: string;
}

export interface PasswordRecoveryTemplate {
  subject: string;
  html: string;
}

export function passwordRecoveryTemplate({
  userName,
  userEmail,
  resetPasswordUrl,
}: PasswordRecoveryParams): PasswordRecoveryTemplate {
  const subject = 'Recuperação de senha - FoodQualid';

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <title>${subject}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#F4F4F4;font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#F4F4F4;padding:24px 0;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background-color:#FFFFFF;border-radius:12px;overflow:hidden;">
            <tr>
              <td align="center" style="background-color:#123B35;padding:24px;text-align:center;">
                <h1 style="margin:0;color:#FFFFFF;font-size:20px;text-align:center;">FoodQualid</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:24px;color:#123B35;font-size:15px;line-height:22px;">
                <p style="margin:0 0 16px 0;">Ol&aacute;, ${userName}!</p>
                <p style="margin:0 0 16px 0;">
                  Recebemos uma solicita&ccedil;&atilde;o para redefinir a senha da sua conta associada ao e-mail <strong>${userEmail}</strong>.
                </p>
                <p style="margin:0 0 16px 0;">
                  Clique no bot&atilde;o abaixo para criar uma nova senha:
                </p>
                <table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:24px auto;text-align:center;">
                  <tr>
                    <td align="center" style="border-radius:8px;background-color:#123B35;text-align:center;">
                      <a href="${resetPasswordUrl}" target="_blank" style="display:inline-block;padding:12px 28px;color:#FFFFFF;font-size:15px;font-weight:bold;text-decoration:none;border-radius:8px;text-align:center;">
                        Redefinir senha
                      </a>
                    </td>
                  </tr>
                </table>
                <p style="margin:0 0 8px 0;font-size:13px;color:#666666;">
                  Ou se preferir, acesse o link abaixo:
                </p>
                <p style="margin:0 0 16px 0;font-size:13px;word-break:break-all;color:#123B35;">
                  <a href="${resetPasswordUrl}" target="_blank" style="color:#123B35;">${resetPasswordUrl}</a>
                </p>
                <p style="margin:0 0 16px 0;font-size:13px;color:#666666;">
                  Por seguran&ccedil;a, este link expirar&aacute; em <strong>30 minutos</strong>. Se voc&ecirc; n&atilde;o solicitou a recupera&ccedil;&atilde;o de senha, desconsidere este e-mail.
                </p>
                <p style="margin:0;">Equipe FoodQualid</p>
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
