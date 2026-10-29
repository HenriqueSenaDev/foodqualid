# Visualização de checklists — entrega parcial para revisão

Branch: `feat/owner-checklist-view`, base `origin/dev` em `9c25992`.
Esta entrega não incorpora o PR #28 e não conclui a tarefa enquanto o PDF estiver bloqueado.

## Comportamento implementado

- Proprietário: Início → Checklists → empresa autorizada → histórico → detalhe.
- Consultora mantém categorias e criação; o histórico também permite abrir o detalhe.
- `GET /checklists/companies`: empresas ativas do Proprietário autenticado.
- `GET /companies/:companyId/checklists/access`: empresa autorizada e capacidade de gerenciamento.
- `GET /companies/:companyId/checklists`: histórico para Proprietário/Consultora vinculados.
- `GET /companies/:companyId/checklists/:checklistId`: data, categorias, itens, respostas, observações e fotos assinadas.
- Perfil e vínculo são verificados no servidor; parâmetros de navegação não concedem autorização.
- Categorias/itens excluídos são ignorados; fotos excluídas não são assinadas. Falha ao assinar uma foto não impede a leitura das respostas.
- UUIDs de empresa/checklist são validados. O detalhe filtra simultaneamente empresa e checklist.
- Nenhuma rota de escrita foi liberada ao Proprietário. Categorias e template continuam exclusivos da Consultora.
- Histórico tem loading, vazio, erro/repetição, atualização por botão e pull-to-refresh. Detalhe tem loading, erro/repetição e recuperação de foto.
- Não há botão de PDF. O texto informa “Relatório PDF ainda não disponível.”
- O BackHandler da tela de histórico foi limitado ao Android, onde há botão físico de retorno; não é chamado pela nova leitura web.

## Evidências em 29/10/2026

| Critério | Evidência | Resultado |
| --- | --- | --- |
| Regras e respostas do detalhe | `test/checklist-reading.spec.ts` e regressão de `test/checklists.spec.ts` | Passou: junto ao guard, 25 testes unitários direcionados |
| Proprietário/Consultora vinculados, perfis negados, empresa alheia, UUIDs | `test/checklist-reading.integration.spec.ts` | Passou: 6 testes com HTTP/PostgreSQL reais; assinatura de storage simulada nessa suíte |
| Não ampliar escrita | Integração: POST checklist/categoria e GET categorias/template negados ao Proprietário; PUT/DELETE do checklist indisponíveis | Passou |
| Exclusões e legado de leitura | Integração exclui item lógico da resposta; unitário verifica filtro de categoria/item e não assina foto excluída | Passou, com os limites de cada tipo de teste |
| História/detalhe, respostas e modo leitura | `test/checklist-reading.ui.cjs` | Passou com API simulada |
| Loading, vazio, erro/repetição, falha de foto e atualização | `test/checklist-reading.ui.cjs` | Passou com API simulada |
| Cadastro de checklist pela Consultora, foto e URL assinada | `test/checklist-reading.real.cjs` | Passou com API, PostgreSQL e MinIO reais; download comparado ao arquivo enviado |
| Proprietário: login, empresa, histórico, detalhe, imagem e ausência de ações de escrita | Smoke real no Chromium | Passou |
| Consultora: histórico, detalhe e entrada na criação | Smoke real por clique: empresa → Checklists → detalhe → criação | Passou após limitar o listener de retorno físico ao Android em company-home |
| Sprint 2: token ausente/inválido/expirado em GET/POST/PUT/DELETE employees | Suíte HTTP/PostgreSQL | Passou |
| Sprint 2: cancelamento de edição e recuperação de falha de rede na edição/exclusão | Smoke real com abortos controlados de rede, conferência de banco e repetição | Passou |
| Navegação Consultora → Checklists pelo company-home | Listener BackHandler limitado ao Android; smoke por clique repetido com sucesso | Passou |
| Navegação Consultora → Equipe | Barra atual não oferece Equipe | Bloqueado; nenhum novo atalho foi introduzido |
| PDF presente, geração e associação definitiva | Nenhum contrato/implementação encontrado | Bloqueado |
| PDF ausente | Resposta `report: { available: false, url: null }`, texto sem ação na UI | Passou apenas para o estado indisponível |
| Android/iOS em aparelho e gesto nativo de refresh | Não executados | Não verificado |

Build do servidor e typecheck do app passaram. Lint: zero erros e um aviso preexistente em `lib/checklist-categories.ts` (`Array<T>`).
A suíte completa do servidor não foi reexecutada: esta rodada foi direcionada aos módulos alterados e à autenticação. Não incorpora a correção de mock de funcionários que pertence ao PR #28.

Artefatos locais da rodada (não versionados):
- `/private/tmp/foodqualid-checklist-real-results.json`
- `/private/tmp/foodqualid-checklist-ui-results.json`
- `/private/tmp/foodqualid-checklist-detail-real.png`

Os testes reais usam apenas `foodqualid_employees_test`, em `127.0.0.1:55439`, e conferem `current_database()` antes dos fixtures. MinIO descartável sem volume: `foodqualid-checklist-storage-test`, publicado somente em `127.0.0.1:9000`. API de teste em 3010, app em 8091. SMTP desativado. Nenhuma evidência de envio real de e-mail é reivindicada.

## PDF: investigação e contrato necessário

Dependência: [Resumo do Preenchimento de Checklists](https://app.clickup.com/t/1dfe8wf2f9r).
Foram examinadas as 26 referências remotas disponíveis e os PRs acessíveis. Nenhum modelo `Checklist` nessas referências contém vínculo de relatório/PDF/StorageFile. O [PR #22](https://github.com/HenriqueSenaDev/foodqualid/pull/22) registra a página de resumo como pendente. O [PR #16](https://github.com/HenriqueSenaDev/foodqualid/pull/16) salva respostas e fotos; o [PR #18](https://github.com/HenriqueSenaDev/foodqualid/pull/18) trata de upload manual de relatório mensal. Nenhum desses fluxos define o PDF definitivo da inspeção.
A releitura mais recente da dependência no ClickUp foi limitada pela cota diária; não se afirma que não exista trabalho ainda não publicado.

É necessário alinhar com a tarefa dependente:
1. **Modelo e vínculo:** nome do campo/relacionamento entre Checklist e StorageFile definitivo, nulabilidade, exclusão e substituição/versionamento do arquivo.
2. **Responsável pela geração e associação:** qual fluxo/serviço finaliza o PDF, quando grava o vínculo e como sinaliza pendência/falha. Esta entrega não gera arquivo.
3. **Consulta e URL assinada:** como o detalhe localizará esse vínculo e qual contrato de resposta indicará disponibilidade, URL e expiração. O mecanismo existente é `StorageService.generatePresignedDownloadUrl({ key })`, que retorna `{ downloadUrl, expiresAt }`. Falta a referência ao arquivo; não falta um segundo assinador.
4. **Validação:** fixture de PDF definitivo associado, consulta autorizada/negada, ausência, exclusão/indisponibilidade e abertura real no app.

O campo `report` desta entrega expressa somente indisponibilidade. Não representa implementação do contrato final nem faz associação com MonthlyReport.

## Reproduzir

No worktree, após instalar pelo lockfile e gerar Prisma:

```sh
pnpm install --frozen-lockfile
pnpm -F server exec prisma generate
pnpm -F server test --runTestsByPath test/checklists.spec.ts test/checklist-reading.spec.ts test/jwt-auth.guard.spec.ts
pnpm -F mobile typecheck
pnpm -F mobile lint
```

Defina `TEST_DATABASE_URL` externamente para o banco descartável confirmado, sem editar `.env`:

```sh
pnpm -F server test --runTestsByPath test/checklist-reading.integration.spec.ts
```

Com app em 8091 e API em 3010, e Playwright disponível externamente em `PLAYWRIGHT_MODULE` (ou instalado no ambiente):

```sh
node apps/mobile/test/checklist-reading.ui.cjs
node apps/mobile/test/checklist-reading.real.cjs
```

O primeiro script simula a API. O segundo cria fixtures reais e exige `TEST_DATABASE_URL` local. Os scripts não são intercambiáveis como evidência de backend. Antes de repetir, confirme novamente o destino do banco.

## Arquivos para revisão

Inventário final de 19 arquivos abaixo. Nenhuma alteração de schema/migration, credenciais ou arquivos do PR #28.

- `apps/mobile/src/app/companies/[id]/checklist-categories/index.tsx`
- `apps/mobile/src/app/companies/[id]/checklists/[checklistId].tsx`
- `apps/mobile/src/app/company-home.tsx`
- `apps/mobile/src/app/home.tsx`
- `apps/mobile/src/app/owner-checklists.tsx`
- `apps/mobile/src/components/checklist-reader.tsx`
- `apps/mobile/src/lib/checklists.ts`
- `apps/mobile/test/checklist-reading.real.cjs`
- `apps/mobile/test/checklist-reading.ui.cjs`
- `apps/server/src/domain/checklists/module.ts`
- `apps/server/src/domain/checklists/read-access.ts`
- `apps/server/src/domain/checklists/read.controller.ts`
- `apps/server/src/domain/checklists/use-cases/list/controller.ts`
- `apps/server/src/domain/checklists/use-cases/list/use-case.ts`
- `apps/server/test/checklist-reading.integration.spec.ts`
- `apps/server/test/checklist-reading.spec.ts`
- `apps/server/test/checklists.spec.ts`
- `docs/checklist-reading-validation.md`
- `docs/sprints-acceptance-audit.md`

## Rodada final para o Draft PR

30 unitários direcionados aprovados (25 de checklists/guard + 5 de cadastro), 6 integrações aprovadas, typecheck e build aprovados. Lint: 0 erros e 1 aviso preexistente. Exportações web e Android aprovadas em `/private/tmp/foodqualid-owner-final-export`; não equivalem a execução em aparelho. SMTP real não foi testado porque não está configurado. O fluxo existente de senha temporária foi preservado; a divergência com convite/criação de senha do backlog está registrada na auditoria.

Smoke final após reiniciar o build da API: 6 cenários reais aprovados e interface simulada aprovada. `origin/dev` avançou para `1f004e9` após a validação; as mudanças novas são de treinamentos e seed, sem sobreposição com os arquivos desta entrega. A validação foi realizada sobre a base `9c25992`, sem merge adicional.

O comando padrão `pnpm -F mobile test` também passou (8 testes existentes de formulários/datas de treinamentos); não substitui os cenários de checklists.
