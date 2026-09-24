type EmployeeInviteParams = {
  name: string;
  email: string;
  companyName: string;
  temporaryPassword: string;
};

const escapeHtml = (value: string) =>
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

export function employeeInviteTemplate({
  name,
  email,
  companyName,
  temporaryPassword,
}: EmployeeInviteParams): { subject: string; html: string } {
  const subject = `Convite para a plataforma FoodQualid - ${companyName}`;
  const html = `<!DOCTYPE html>
<html lang="pt-BR">
  <head><meta charset="utf-8" /><title>${escapeHtml(subject)}</title></head>
  <body style="margin:0;padding:24px;background-color:#F4F4F4;font-family:Arial,Helvetica,sans-serif;">
    <main style="max-width:560px;margin:auto;background-color:#FFFFFF;border-radius:12px;overflow:hidden;">
      <header style="background-color:#123B35;padding:24px;color:#FFFFFF;font-size:20px;font-weight:bold;">FoodQualid</header>
      <div style="padding:24px;color:#123B35;font-size:15px;line-height:22px;">
        <p>Olá, ${escapeHtml(name)}!</p>
        <p>Você foi convidado para acessar a FoodQualid como funcionário de <strong>${escapeHtml(companyName)}</strong>.</p>
        <p>Use estes dados para entrar no aplicativo:</p>
        <p style="background-color:#F4F4F4;padding:16px;border-radius:8px;">
          <strong>E-mail:</strong> ${escapeHtml(email)}<br />
          <strong>Senha temporária:</strong> ${escapeHtml(temporaryPassword)}
        </p>
        <p>Por segurança, altere sua senha temporária no primeiro acesso.</p>
      </div>
    </main>
  </body>
</html>`;
  return { subject, html };
}
