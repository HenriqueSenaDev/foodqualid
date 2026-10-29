# Revalidação das entregas — 29/10/2026

## Limite da conferência do ClickUp

A tentativa de reler Cadastro de funcionários retornou `RATE_LIMIT_EXCEEDED` (100/100 chamadas diárias). Nenhum status ou responsável foi alterado. Os status informados pela usuária não foram apresentados como estado atual confirmado. As descrições de Sprint 2/3 estão disponíveis na auditoria anterior; os critérios atuais de Sprint 1 e suas subtarefas não puderam ser relidos. O backlog local foi consultado somente como referência.

## Estado preservado

- PR #28 aberto, sem merge; head `129811afcc16556d80a6610d14ec8d46f6d9a326`.
- Branch original `feat/employee-management-with-registration` preservada.
- Implementação separada em `feat/owner-checklist-view`, base `9c25992`, destinada a Draft PR separado para `dev`.
- Nenhuma alteração na tarefa dependente, nenhum PDF substituto, nenhuma mensagem enviada.

## Verificações desta rodada

| Ambiente/rodada | Resultado | Limites |
| --- | --- | --- |
| Branch do PR #28: servidor completo sem integração | 66 testes aprovados, 6 de integração inicialmente pulados | Testes unitários com mocks; não somar aos 25 abaixo como casos únicos |
| Branch do PR #28: employees.integration.spec.ts | 6 aprovados com HTTP/PostgreSQL reais | Mailer simulado |
| Branch separada: checklists.spec, checklist-reading.spec, jwt-auth.guard.spec | 25 aprovados | Unitários, com mocks |
| Branch separada: checklist-reading.integration.spec | 6 aprovados com HTTP/PostgreSQL reais | Assinatura de storage simulada; inclui ausência/invalidez/expiração do token nas quatro rotas de funcionários |
| Smoke funcionários no PR #28 | 7 cenários aprovados | App/API/banco reais; SMTP desativado |
| Smoke checklists na branch separada | 6 cenários aprovados | App/API/PostgreSQL/MinIO reais; abortos de rede controlados nos cenários de recuperação |
| Interface checklists | Loading, vazio, erros/repetição, leitura, navegação e PDF ausente aprovados | API simulada; não comprova backend |
| Typecheck e lint na branch separada | Typecheck aprovado; lint zero erros e 1 aviso preexistente | Aviso Array<T> em checklist-categories.ts |

Banco confirmado antes das gravações: `foodqualid_employees_test` no contêiner `foodqualid-employees-test`, `127.0.0.1:55439`. Storage local descartável em `127.0.0.1:9000`. Nenhum dado de produção.

## Matriz por tarefa

“Feito” abaixo refere-se ao critério técnico comprovado, não à homologação, merge ou atualização automática de status no ClickUp.

| Tarefa | Critério avaliado | Evidência | Resultado | Próximo passo |
| --- | --- | --- | --- | --- |
| [Cadastro de funcionários](https://app.clickup.com/t/86e38aug4) | Nome/e-mail, cadastro e acesso | Testes create-employee, integração e smoke real aprovados | Parcial | Reler critérios atuais; registrar a divergência do primeiro acesso; envio real não testado porque SMTP não está configurado (sem criar requisito novo) |
| [Backend cadastro](https://app.clickup.com/t/86e3beyh7) | Autorização, validação, vínculo, unicidade, senha/convite | Testes unitários e HTTP reais; convite usa senha temporária | Parcial | Persistência/autorização comprovadas; envio SMTP não verificado; divergência do primeiro acesso documentada |
| [Frontend cadastro](https://app.clickup.com/t/86e3beyuh) | Formulário, confirmação e integração | Smoke real cadastra, exibe cargo e retorna à lista | Parcial para encerramento | Critério técnico exercitado; descrição atual da subtask indisponível, execução nativa não validada |
| [Database cadastro](https://app.clickup.com/t/86e3bekuu) | User, e-mail único, perfil EMPLOYEE e vínculo com empresa | Schema, criação real e negativas de e-mail duplicado/perfil e empresa adulterados | Parcial para encerramento | Critérios de persistência comprovados; conferir requisitos completos da subtask antes de done |
| [Gerência de Funcionários](https://app.clickup.com/t/86e3jahbe) | Proprietário lista, edita, exclui logicamente | 6 testes reais e smoke; banco preservado após soft delete | Feito no fluxo web | Homologar entrega e reconciliar status quando ClickUp voltar |
| [Backend gerência](https://app.clickup.com/t/86e3kk8kd) | GET/PUT/DELETE, perfis, empresa, autenticação e exclusão lógica | Integração funcionários + matriz real de tokens nas quatro rotas | Feito | Não precisa refazer backend; refletir evidência no status após releitura |
| [Frontend e Integração gerência](https://app.clickup.com/t/86e3kk8p1) | Listagem, iniciais/cargo, ações, modais, confirmação, erros | Smoke real de cadastro, edição, cancelamento, erro 409, falhas de rede/repetição e exclusão | Feito nos critérios do Proprietário na web | Consultora somente leitura validada por rota direta; atalho Equipe ausente não foi adicionado; nativo não verificado |
| [Campo de cargo](https://app.clickup.com/t/86e3kjefq) | Banco/API/formulário, persistência e legado | Migração nullable; suíte real e smoke aprovados | Feito | Homologação e atualização de status condicionadas à releitura |
| [Padronizar item de empresas](https://app.clickup.com/t/1dfe8wf1wc8) | Altura uniforme, endereço ausente e estilo distinto | PR #28 e revalidação de cartões reais em 360/768 | Feito na web | Revisão/merge do PR #28 continuam separados; escala nativa não validada |
| [Visualização de Checklists](https://app.clickup.com/t/1dfe8wf1we5) | Histórico, detalhe, respostas, observações, fotos e somente leitura | Testes reais e simulados separados; foto real assinada e baixada do MinIO | Parcial | Integrar e validar PDF definitivo quando dependência estiver disponível |
| [Banco de Dados checklists](https://app.clickup.com/t/1dfe8wf2efj) | Relações existentes, fotos/respostas, exclusões e PDF | Consulta real; filtros de exclusão; nenhum modelo adicional | Parcial | Definir vínculo ao StorageFile definitivo do PDF e testar associação |
| [Backend checklists](https://app.clickup.com/t/1dfe8wf2efm) | Dono/Consultora vinculados, isolamento, UUIDs, fotos assinadas, PDF | 25 unitários direcionados e 6 integrações; smoke real das fotos | Parcial | Falta consultar PDF associado e validar presente/ausente/indisponível |
| [Frontend e Integração checklists](https://app.clickup.com/t/1dfe8wf2efn) | Histórico/detalhe, leitura, estados, atualização, navegação e PDF | UI simulada e smoke real; navegação da Consultora corrigida com guard de plataforma | Parcial | PDF ainda sem ação; validar abertura quando houver contrato; execução nativa pendente |
| [Resumo do Preenchimento de Checklists](https://app.clickup.com/t/1dfe8wf2f9r) | Fonte e contrato do relatório definitivo | Referências remotas atualizadas e 27 PRs consultados; nenhum vínculo PDF no Checklist encontrado | Bloqueado para integração | Faltam vínculo, serviço gerador/associador e contrato de consulta; tarefa não alterada |

## Navegação

A falha existia em origin/dev: company-home registrava BackHandler também na web. A correção restringe o listener ao Android, sem mudar destinos, layout ou botões. É diretamente necessária para percorrer o caminho existente da Consultora até Checklists. O smoke agora usa clique real no cartão e na aba Checklists, em vez de URL direta. O fluxo restante da Consultora foi preservado.

A barra da Consultora continua sem atalho Equipe. Nenhum atalho novo foi inventado. O acesso de leitura de funcionários por URL direta e as negativas de escrita pelo backend foram validados; não confundir isso com navegação por um botão inexistente.

## Ressalva do cadastro/convite

O backlog local E6.1/RN03 menciona convite/criação de senha; E1.1 menciona senha recebida. O código atual envia senha temporária e não implementa obrigatoriedade de criar uma senha no primeiro acesso. Essa escolha já existia e não foi alterada nesta rodada. Mailer simulado ou SMTP desativado não comprovam recebimento real do e-mail. Sem acesso aos critérios atuais do ClickUp e sem resolver essa divergência, não é correto encerrar integralmente a Sprint 1 apenas pelo status done do pai.

## Publicação parcial autorizada

Draft PR separado para `dev`, sem incorporar o PR #28. Não será enviado contato nem pedido de resposta externa. O contrato ausente do PDF está documentado em `checklist-reading-validation.md`; a tarefa continua parcial/bloqueada mesmo com publicação do Draft.

## Evidências locais

- `/private/tmp/foodqualid-delivery-smoke-results.json`
- `/private/tmp/foodqualid-delivery-cards-results.json`
- `/private/tmp/foodqualid-checklist-real-results.json`
- `/private/tmp/foodqualid-checklist-ui-results.json`
- `/private/tmp/foodqualid-checklist-detail-real.png`

Resultados desta rodada não comprovam execução Android/iOS, entrega de e-mail externo ou PDF presente. A publicação como Draft não encerra os critérios obrigatórios pendentes.

## Validação final desta publicação

Reexecutados na branch separada: 30 unitários direcionados (checklists, leitura, guard e cadastro), 6 integrações HTTP/PostgreSQL, typecheck, lint (0 erros, 1 aviso preexistente), build do servidor e exportações web/Android. A suíte completa da branch original e seus 6 testes de funcionários são evidências da rodada anterior nesta sessão; não foram repetidos nesta rodada final. A exportação Android não comprova execução nativa.
