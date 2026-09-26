import { PASSWORD_MAX_BYTES } from '../credential-limits';

export interface ResetPasswordViewParams {
  token?: string;
  errorMessage?: string;
}

export function renderResetPasswordPage({
  token,
  errorMessage,
}: ResetPasswordViewParams): string {
  const hasToken = Boolean(token && token.trim().length > 0);

  const eyeIconSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zm0 12.5c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/>
  </svg>`;

  const eyeOffIconSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 6.5c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.44-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 6.63 11.35 6.5 12 6.5zM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78l3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z"/>
  </svg>`;

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="icon" type="image/png" href="/public/images/icon.png" />
  <title>FoodQualid - Criar nova senha</title>
  <style>
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      background-color: #123B35;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #FFFFFF;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      padding: 48px 30px 32px 30px;
    }
    .container {
      width: 100%;
      max-width: 380px;
      display: flex;
      flex-direction: column;
      flex: 1;
    }
    .header {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      margin-bottom: 96px;
    }
    .logo-container {
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .logo-icon {
      width: 32px;
      height: 32px;
      object-fit: contain;
    }
    .logo-wordmark {
      font-size: 24px;
      font-weight: 700;
      color: #FFFFFF;
      letter-spacing: -0.2px;
      line-height: 28px;
    }
    .tagline {
      color: #FFFFFF;
      font-size: 12px;
      line-height: 16px;
      text-align: center;
    }
    .section-title {
      color: #D8F36B;
      font-size: 14px;
      font-weight: 700;
      margin-bottom: 18px;
    }
    .field-wrapper {
      margin-bottom: 19px;
    }
    .field-box {
      background-color: #3F615B;
      border: 1px solid #637F7A;
      border-radius: 8px;
      min-height: 43px;
      padding: 5px 10px;
      display: flex;
      align-items: center;
      transition: border-color 0.2s;
    }
    .field-box.error {
      border-color: #FF765C;
    }
    .field-box:focus-within {
      border-color: #D8F36B;
    }
    .control {
      flex: 1;
      display: flex;
      flex-direction: column;
    }
    .field-label {
      color: #B2CF67;
      font-size: 10px;
      line-height: 12px;
    }
    .field-input {
      background: transparent;
      border: none;
      outline: none;
      color: #F3F5F5;
      font-size: 13px;
      line-height: 17px;
      margin-top: 1px;
      width: 100%;
      font-family: inherit;
    }
    .field-input::placeholder {
      color: #C4CECC;
    }
    .toggle-btn {
      background: none;
      border: none;
      cursor: pointer;
      padding: 4px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #D8F36B;
      width: 32px;
      height: 32px;
      margin-right: -4px;
    }
    .btn-submit {
      background-color: #D8F36B;
      color: #123B35;
      border: none;
      border-radius: 8px;
      min-height: 40px;
      padding: 10px 16px;
      font-size: 14px;
      font-weight: 500;
      width: 100%;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-top: 6px;
      font-family: inherit;
      transition: opacity 0.2s;
      text-decoration: none;
    }
    .btn-submit:hover {
      opacity: 0.85;
    }
    .btn-submit:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
    .error-msg {
      color: #FF765C;
      font-size: 11px;
      margin-top: 6px;
    }
    .submit-error {
      color: #FF765C;
      fontSize: 12px;
      line-height: 16px;
      margin-top: 12px;
      margin-bottom: 8px;
    }
    .helper-text {
      color: #FFFFFF;
      font-size: 14px;
      line-height: 20px;
      margin-bottom: 20px;
    }
    .success-card {
      background-color: #3F615B;
      border: 1px solid #637F7A;
      border-radius: 8px;
      padding: 24px 20px;
      text-align: center;
    }
    .success-card h3 {
      color: #D8F36B;
      font-size: 16px;
      font-weight: 700;
      margin-bottom: 12px;
    }
    .success-card p {
      color: #F3F5F5;
      font-size: 13px;
      line-height: 19px;
    }
    .footer {
      color: #FFFFFF;
      font-size: 12px;
      line-height: 16px;
      text-align: center;
      margin-top: 48px;
    }
    .spinner {
      width: 18px;
      height: 18px;
      border: 2px solid #123B35;
      border-top-color: transparent;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="logo-container">
        <img src="/public/images/icon.png" alt="FoodQualid" class="logo-icon" width="32" height="32" />
        <span class="logo-wordmark">FoodQualid</span>
      </div>
      <p class="tagline">Qualidade alimentar, sem papel e sem ru&iacute;do.</p>
    </div>

    ${!hasToken || errorMessage
      ? `
      <div class="body">
        <h2 class="section-title">Link inv&aacute;lido</h2>
        <p class="helper-text">
          ${errorMessage ?? 'N&atilde;o foi identificado um token de recupera&ccedil;&atilde;o v&aacute;lido neste link. Por favor, solicite uma nova recupera&ccedil;&atilde;o pelo aplicativo.'}
        </p>
      </div>
      `
      : `
      <div class="body" id="form-container">
        <h2 class="section-title">Criar nova senha</h2>

        <form id="reset-form" onsubmit="handleFormSubmit(event)">
          <input type="hidden" id="token" value="${token}" />

          <div class="field-wrapper">
            <div class="field-box" id="box-password">
              <div class="control">
                <label class="field-label" for="password">Nova senha</label>
                <input
                  type="password"
                  id="password"
                  class="field-input"
                  autocomplete="new-password"
                  required
                  minlength="6"
                  maxlength="${PASSWORD_MAX_BYTES}"
                  oninput="handlePasswordInput(this)"
                  placeholder="********"
                />
              </div>
              <button type="button" class="toggle-btn" onclick="togglePassword('password', this)" aria-label="Mostrar senha">
                ${eyeIconSvg}
              </button>
            </div>
            <div class="error-msg" id="err-password" style="display:none;"></div>
          </div>

          <div class="field-wrapper">
            <div class="field-box" id="box-passwordConfirmation">
              <div class="control">
                <label class="field-label" for="passwordConfirmation">Repetir nova senha</label>
                <input
                  type="password"
                  id="passwordConfirmation"
                  class="field-input"
                  autocomplete="new-password"
                  required
                  minlength="6"
                  maxlength="${PASSWORD_MAX_BYTES}"
                  oninput="handlePasswordInput(this)"
                  placeholder="********"
                />
              </div>
              <button type="button" class="toggle-btn" onclick="togglePassword('passwordConfirmation', this)" aria-label="Mostrar senha">
                ${eyeIconSvg}
              </button>
            </div>
            <div class="error-msg" id="err-passwordConfirmation" style="display:none;"></div>
          </div>

          <div class="submit-error" id="submit-error" style="display:none;"></div>

          <button type="submit" class="btn-submit" id="submit-btn">
            Criar nova senha
          </button>
        </form>
      </div>

      <div class="body" id="success-container" style="display:none;">
        <div class="success-card">
          <h3>Senha alterada com sucesso!</h3>
          <p>Sua nova senha foi definida com sucesso. Voc&ecirc; j&aacute; pode fechar esta p&aacute;gina e acessar a sua conta pelo aplicativo FoodQualid.</p>
        </div>
      </div>
      `
    }
  </div>

  <footer class="footer">
    FoodQualid - Seguran&ccedil;a em cada etapa
  </footer>

  <script>
    var EYE_ON_SVG = ${JSON.stringify(eyeIconSvg)};
    var EYE_OFF_SVG = ${JSON.stringify(eyeOffIconSvg)};

    function togglePassword(inputId, btn) {
      var input = document.getElementById(inputId);
      if (input.type === 'password') {
        input.type = 'text';
        btn.innerHTML = EYE_OFF_SVG;
        btn.setAttribute('aria-label', 'Ocultar senha');
      } else {
        input.type = 'password';
        btn.innerHTML = EYE_ON_SVG;
        btn.setAttribute('aria-label', 'Mostrar senha');
      }
    }

    var PASSWORD_MAX_BYTES = ${PASSWORD_MAX_BYTES};
    var LIMIT_REACHED_MESSAGE = 'Limite de caracteres atingido.';

    function byteLength(value) {
      return new TextEncoder().encode(value).length;
    }

    function handlePasswordInput(input) {
      var err = document.getElementById('err-' + input.id);
      var limitReached = byteLength(input.value) >= PASSWORD_MAX_BYTES;
      if (limitReached) {
        err.innerText = LIMIT_REACHED_MESSAGE;
        err.style.display = 'block';
      } else if (err.innerText === LIMIT_REACHED_MESSAGE) {
        err.style.display = 'none';
      }
    }

    async function handleFormSubmit(event) {
      event.preventDefault();

      var password = document.getElementById('password').value;
      var passwordConfirmation = document.getElementById('passwordConfirmation').value;
      var token = document.getElementById('token').value;
      var submitError = document.getElementById('submit-error');
      var errPass = document.getElementById('err-password');
      var errConf = document.getElementById('err-passwordConfirmation');
      var btn = document.getElementById('submit-btn');

      submitError.style.display = 'none';
      errPass.style.display = 'none';
      errConf.style.display = 'none';
      document.getElementById('box-password').classList.remove('error');
      document.getElementById('box-passwordConfirmation').classList.remove('error');

      if (!password || password.length < 6) {
        errPass.innerText = 'A senha deve ter pelo menos 6 caracteres.';
        errPass.style.display = 'block';
        document.getElementById('box-password').classList.add('error');
        return;
      }

      if (byteLength(password) > PASSWORD_MAX_BYTES) {
        errPass.innerText = 'A senha deve ter no máximo ' + PASSWORD_MAX_BYTES + ' caracteres.';
        errPass.style.display = 'block';
        document.getElementById('box-password').classList.add('error');
        return;
      }

      if (password !== passwordConfirmation) {
        errConf.innerText = 'As senhas não coincidem.';
        errConf.style.display = 'block';
        document.getElementById('box-passwordConfirmation').classList.add('error');
        return;
      }

      btn.disabled = true;
      btn.innerHTML = '<div class="spinner"></div>';

      try {
        var response = await fetch('/auth/reset-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: token, password: password })
        });

        var data = await response.json().catch(function() { return {}; });

        if (!response.ok) {
          var msg = data.message;
          if (Array.isArray(msg)) msg = msg.join(' ');
          submitError.innerText = msg || 'Não foi possível redefinir a senha. Tente novamente.';
          submitError.style.display = 'block';
          btn.disabled = false;
          btn.innerHTML = 'Criar nova senha';
          return;
        }

        document.getElementById('form-container').style.display = 'none';
        document.getElementById('success-container').style.display = 'block';
      } catch (err) {
        submitError.innerText = 'Falha na conexão. Verifique sua rede e tente novamente.';
        submitError.style.display = 'block';
        btn.disabled = false;
        btn.innerHTML = 'Criar nova senha';
      }
    }
  </script>
</body>
</html>`;
}
