# FoodQualid

## Identificação da Equipe

- **Disciplina:** Programação para Dispositivos Móveis
- **Período:** 2026.2
- **Projeto:** FoodQualid

| Nome completo | Matrícula | Turma | Turno | GitHub |
| --- | --- | --- | --- | --- |
| Ana Julia Chaves Souto da Costa | 569565 | T01A | Tarde | [@liapsps](https://github.com/liapsps) |
| Levi Gomes Ferreira | 556935 | T02 | Noite | [@levigtri](https://github.com/levigtri) |
| Luiz Henrique Nunes Sena | 568584 | T01A | Tarde | [@HenriqueSenaDev](https://github.com/HenriqueSenaDev) |
| Pâmella Kyrla de Sousa Neco | 565637 | T01A | Tarde | [@pamellaneco](https://github.com/pamellaneco) |

### Descrição do projeto

Restaurantes, lanchonetes e cozinhas industriais precisam seguir as boas práticas de manipulação de alimentos exigidas pela vigilância sanitária. Na prática, quem acompanha isso é uma consultora de segurança de alimentos que atende várias empresas ao mesmo tempo, e o controle costuma ficar espalhado em papel, planilhas e conversas de WhatsApp: checklists de inspeção impressos, relatórios enviados por e-mail, treinamentos sem registro de quem participou e etiquetas de validade escritas à mão.

O **FoodQualid** reúne esse acompanhamento em um aplicativo móvel com três perfis:

- **Consultora**: cadastra as empresas que atende e seus proprietários, aplica checklists de boas práticas, publica relatórios mensais e registra treinamentos da equipe.
- **Proprietário**: acompanha a situação da própria empresa (alertas, checklists, relatórios e treinamentos) e cadastra os funcionários.
- **Funcionário**: opera o estoque da cozinha (entrada de lotes, porcionamento, saídas e etiquetas de validade) e consulta os treinamentos de que participou.

**Caso de uso concreto:** a consultora visita um restaurante, abre o app e preenche o checklist da cozinha item a item (conforme, não conforme ou não se aplica), anexando foto e observação nas não conformidades. No fim do mês, publica o relatório em PDF classificado como satisfatório, atenção ou ruim. O proprietário recebe isso na sua tela inicial, junto com alertas de treinamentos pendentes. Na cozinha, o funcionário registra a chegada de 5 kg de carne com a validade original, porciona em partes menores e o app calcula a nova data de validade de cada porção e gera a etiqueta para impressão, mantendo o histórico de quem fez cada operação.

### API REST

**Tecnologias:** TypeScript, Node.js 20+, NestJS 11, Prisma 6, PostgreSQL 17, MinIO (armazenamento compatível com S3 para arquivos), autenticação JWT com bcrypt, class-validator para validação, Nodemailer para e-mails, Jest para testes, Docker Compose e pnpm workspaces.

**Execução:**

1. Pré-requisitos: Node.js 20+, pnpm e Docker.
2. Instalar as dependências na raiz:
   ```bash
   pnpm install
   ```
3. Copiar as variáveis de ambiente:
   ```bash
   cp .env.example .env
   cp apps/mobile/.env.example apps/mobile/.env
   ```
   | Variável | Finalidade |
   | --- | --- |
   | `DATABASE_URL` | conexão com o PostgreSQL |
   | `JWT_SECRET` / `JWT_REFRESH_SECRET` | assinatura dos tokens de acesso e de renovação |
   | `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | envio de convites e recuperação de senha |
   | `APP_URL` | endereço público da API, usado nos links dos e-mails |
   | `PORT` | porta da API (padrão 3000) |
   | `EXPO_PUBLIC_BASE_URL` (mobile) | endereço da API acessível pelo celular ou emulador |
4. Subir o banco e o armazenamento de arquivos:
   ```bash
   docker compose up -d
   ```
   PostgreSQL em `localhost:5432`, MinIO em `http://localhost:9000` e console do MinIO em `http://localhost:9001` (`minioadmin` / `minioadmin`).
5. Aplicar as migrations e popular o banco:
   ```bash
   pnpm db:deploy
   pnpm db:seed
   ```
6. Iniciar a API:
   ```bash
   cd apps/server
   pnpm dev
   ```

Outros comandos de banco: `pnpm db:generate`, `pnpm db:migrate`, `pnpm db:reset` e `pnpm db:studio`.

**Entidades:**

| Entidade | Atributos principais |
| --- | --- |
| `User` | nome completo, cargo, e-mail, senha (hash), perfil (`CONSULTANT`, `OWNER`, `EMPLOYEE`), empresa |
| `VerificationToken` | token, usuário, expiração (convites e recuperação de senha) |
| `Company` | nome, CNPJ, endereço, consultora, proprietário, data de arquivamento |
| `ChecklistCategory` / `ChecklistCategoryItem` | categoria do checklist com observações e seus itens (enunciados) |
| `Checklist` / `ChecklistCategoryItemAnswer` | checklist aplicado e resposta de cada item (`COMPLIANT`, `NON_COMPLIANT`, `NOT_APPLICABLE`), observação e foto |
| `MonthlyReport` | nome, status (`SATISFACTORY`, `WARNING`, `POOR`), arquivo PDF |
| `Training` / `TrainingParticipant` | título, data prevista, data realizada, status, material, participantes e comentário |
| `Product` | nome, grupo (carnes, peixes, massas, laticínios, hortifruti, em uso), unidade de medida, observações |
| `StockLot` | produto, quantidade original e disponível, validade original, validade após porcionar e após abrir |
| `StockPortion` | lote de origem, quantidade, status (`AVAILABLE`, `CONSUMED`), quem porcionou e quem deu saída |
| `StockLotExit` | saída de quantidade de um lote, saldo restante, responsável |
| `StockLabel` | origem (porcionamento ou abertura), validade original, nova validade, cópias, responsável |
| `StorageFile` | referência ao arquivo no armazenamento (id externo, tipo e tamanho) |

**Endpoints:** todas as rotas, exceto as de `/auth`, exigem o cabeçalho `Authorization: Bearer <accessToken>` e são liberadas conforme o perfil do usuário.

| Método | Rota | Finalidade |
| --- | --- | --- |
| POST | `/auth/sign-in` | login com e-mail e senha |
| POST | `/auth/refresh` | renovar o token de acesso |
| POST | `/auth/recover-password` | enviar e-mail de recuperação de senha |
| GET / POST | `/auth/reset-password` | página e envio da nova senha |
| GET / POST | `/companies` | listar e cadastrar empresas (consultora) |
| PATCH | `/companies/:id` | editar empresa e proprietário |
| PATCH | `/companies/:id/archive` · `/companies/:id/unarchive` | arquivar e desarquivar empresa |
| GET / POST | `/employees` | listar e cadastrar funcionários (proprietário) |
| PUT / DELETE | `/employees/:id` | editar e excluir funcionário |
| GET | `/alerts` · `/alerts/companies/:companyId` | alertas da consultora e de uma empresa |
| GET | `/companies/:companyId/dashboard` | resumo da tela inicial do proprietário |
| GET / POST | `/companies/:companyId/checklist-categories` | listar e criar categorias de checklist |
| GET / PATCH / DELETE | `/companies/:companyId/checklist-categories/:categoryId` | detalhar, editar e excluir categoria |
| GET | `/companies/:companyId/checklists/template` | modelo de checklist com as categorias da empresa |
| GET / POST | `/companies/:companyId/checklists` | histórico e preenchimento de checklist |
| GET / PATCH | `/companies/:companyId/checklists/:checklistId` | visualizar e editar checklist preenchido |
| GET / POST | `/companies/:companyId/monthly-reports` | listar e publicar relatórios mensais (PDF) |
| GET / DELETE | `/companies/:companyId/monthly-reports/:reportId` | visualizar e excluir relatório |
| GET / POST | `/companies/:companyId/trainings` | listar e cadastrar treinamentos |
| GET / PATCH / DELETE | `/companies/:companyId/trainings/:trainingId` | detalhar, editar e excluir treinamento |
| GET / POST | `/companies/:companyId/products` | listar e cadastrar produtos |
| PATCH / DELETE | `/companies/:companyId/products/:productId` | editar e excluir produto |
| GET / POST | `/companies/:companyId/stock/lots` | listar lotes e registrar entrada |
| GET | `/companies/:companyId/stock/lots/:lotId` | detalhes do lote |
| POST | `/companies/:companyId/stock/lots/:lotId/portions` | porcionar lote |
| POST | `/companies/:companyId/stock/lots/:lotId/exits` | saída de quantidade do lote |
| GET | `/companies/:companyId/stock/portions` · `/stock/portions/:portionId` | listar e detalhar porções |
| POST | `/companies/:companyId/stock/portions/:portionId/exit` | saída de porção |
| GET / POST | `/companies/:companyId/stock/portions/:portionId/label` | etiqueta da porção |
| GET / POST | `/companies/:companyId/stock/lot-exits/:lotExitId/label` | etiqueta da saída de lote |
| GET | `/companies/:companyId/stock/labels` · `/stock/labels/:labelId` | histórico e detalhe de etiquetas |
| GET | `/companies/:companyId/stock/pending-labels` | etiquetas pendentes de geração |

Exemplo de login:

```http
POST /auth/sign-in
Content-Type: application/json

{ "email": "consultora@foodqualid.com", "password": "123456" }
```

```json
{
  "accessToken": "eyJhbGciOi...",
  "refreshToken": "eyJhbGciOi...",
  "user": {
    "id": "4f1c...",
    "fullName": "Maria Souza",
    "email": "consultora@foodqualid.com",
    "role": "CONSULTANT",
    "companyId": null,
    "companyName": null
  }
}
```

Exemplo de cadastro de empresa:

```http
POST /companies
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "name": "Restaurante Sabor da Terra",
  "cnpj": "12345678000190",
  "address": "Rua das Flores, 100",
  "ownerName": "João Lima",
  "ownerEmail": "joao@sabordaterra.com"
}
```

Resposta `201 Created` com a empresa criada; o proprietário recebe um e-mail de convite para definir a senha.

**Validações:** os dados de entrada são validados com `class-validator` em um `ValidationPipe` global, que também descarta campos não previstos. Exemplos de regras:

- E-mail válido, com tamanho máximo, e senha com pelo menos 6 caracteres e limite de bytes.
- CNPJ com 14 dígitos e único no sistema; nome da empresa e do proprietário entre 2 e 120 caracteres.
- Produto com grupo e unidade de medida dentro das opções permitidas.
- Saídas e porcionamentos não podem passar do saldo disponível do lote; uma porção não pode sair duas vezes.
- Cada perfil só acessa as rotas e as empresas que lhe pertencem; usuário excluído perde o acesso na hora.

Respostas de erro seguem o padrão do NestJS (`statusCode`, `message`, `error`) com mensagens em português:

| Status | Quando | Exemplo de mensagem |
| --- | --- | --- |
| 400 | dados inválidos | `Informe um e-mail válido` |
| 401 | credenciais ou token inválidos | `E-mail ou senha inválidos` |
| 403 | perfil sem permissão | `Apenas funcionários podem operar o estoque` |
| 404 | registro inexistente | `Empresa não encontrada` |
| 409 | conflito de dados | `CNPJ já cadastrado`, `O lote não possui saldo disponível` |

**Persistência:** os dados ficam em um banco PostgreSQL 17, acessado pelo Prisma ORM, com o esquema versionado em migrations (`apps/server/prisma`). Exclusões de empresas, produtos, relatórios e treinamentos são lógicas (`deletedAt`), preservando o histórico. Arquivos (PDFs de relatórios, fotos de checklist e materiais de treinamento) são enviados ao MinIO, compatível com S3, e o banco guarda apenas a referência em `StorageFile`. Ambos rodam via Docker Compose com volumes persistentes.

### Aplicação mobile

**Protótipo:** [FoodQualid - PIES III no Figma](https://www.figma.com/design/Zj63KQZP3D90Doye06CLC4/FoodQualid---PIES-III)

O app é feito em React Native com Expo e Expo Router (navegação por arquivos), React Hook Form e Zod nos formulários, Axios para a API e Expo SecureStore para guardar a sessão. Para rodar:

```bash
cd apps/mobile
pnpm dev
```

Funcionalidades já implementadas:

- **Acesso:** login com e-mail e senha, recuperação de senha por e-mail, sessão com renovação automática do token e telas específicas para cada perfil.
- **Consultora:** cadastro, listagem, edição, arquivamento e desarquivamento de empresas; categorias e itens de checklist; preenchimento, visualização e edição de checklists com foto; publicação e exclusão de relatórios mensais; cadastro de treinamentos; alertas das empresas atendidas.
- **Proprietário:** tela inicial com alertas da empresa, cadastro e gestão de funcionários, visualização de checklists, relatórios mensais e treinamentos.
- **Funcionário:** tela inicial, cadastro de produtos, entrada de lotes, porcionamento, saída de lote e de porção, detalhes de lote e porção, geração e impressão de etiquetas de validade, histórico e etiquetas pendentes, e consulta aos próprios treinamentos.

### Organização Git

- **main:** versão estável e entregável do projeto.
- **dev:** integração das funcionalidades em desenvolvimento; todo pull request aponta para ela.
- **feat/\* e feature/\*:** uma branch por funcionalidade, por exemplo `feat/email-password-login`, `feature/monthly-reports` e `feat/stock-portioning`. Correções usam `fix/*`.

Os commits seguem o padrão Conventional Commits e cada funcionalidade entra na `dev` por pull request revisado.

**Contribuições:**

> **Aviso:** a quantidade de pull requests varia entre os integrantes porque cada membro da equipe tinha uma responsabilidade diferente no projeto, e as tasks foram distribuídas de acordo com essas responsabilidades. Abaixo estão os quatro pull requests mais relevantes de cada integrante.

**Ana Julia Chaves Souto da Costa** ([@liapsps](https://github.com/liapsps))

- [#7 Cadastro de funcionários](https://github.com/HenriqueSenaDev/foodqualid/pull/7)
- [#21 Gestão de funcionários com cadastro](https://github.com/HenriqueSenaDev/foodqualid/pull/21)
- [#35 Visualização de checklists pelo proprietário](https://github.com/HenriqueSenaDev/foodqualid/pull/35)
- [#28 Estabilidade da sessão web e cartões de empresa](https://github.com/HenriqueSenaDev/foodqualid/pull/28)

**Levi Gomes Ferreira** ([@levigtri](https://github.com/levigtri))

- [#3 Login com e-mail e senha](https://github.com/HenriqueSenaDev/foodqualid/pull/3)
- [#16 Preenchimento de checklist](https://github.com/HenriqueSenaDev/foodqualid/pull/16)
- [#34 Porcionamento de lotes](https://github.com/HenriqueSenaDev/foodqualid/pull/34)
- [#50 Geração de etiquetas](https://github.com/HenriqueSenaDev/foodqualid/pull/50)

**Luiz Henrique Nunes Sena** ([@HenriqueSenaDev](https://github.com/HenriqueSenaDev))

- [#14 Checklists](https://github.com/HenriqueSenaDev/foodqualid/pull/14)
- [#18 Relatórios mensais](https://github.com/HenriqueSenaDev/foodqualid/pull/18)
- [#33 Entrada de lotes no estoque](https://github.com/HenriqueSenaDev/foodqualid/pull/33)
- [#6 Sessão e renovação de token](https://github.com/HenriqueSenaDev/foodqualid/pull/6)

**Pâmella Kyrla de Sousa Neco** ([@pamellaneco](https://github.com/pamellaneco))

- [#4 Listagem de empresas no painel da consultora](https://github.com/HenriqueSenaDev/foodqualid/pull/4)
- [#15 Tela inicial da empresa](https://github.com/HenriqueSenaDev/foodqualid/pull/15)
- [#19 Edição de empresa e proprietário pela consultora](https://github.com/HenriqueSenaDev/foodqualid/pull/19)
- [#30 Treinamentos para proprietário e funcionário](https://github.com/HenriqueSenaDev/foodqualid/pull/30)

Lista completa de pull requests: [github.com/HenriqueSenaDev/foodqualid/pulls](https://github.com/HenriqueSenaDev/foodqualid/pulls?q=is%3Apr)
