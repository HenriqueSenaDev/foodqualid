import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { CONSULTANT_SUCCESS_MESSAGES } from '../src/constants/success-messages.ts';
import { clearedRouteToastParams, resolveRouteToast } from '../src/lib/route-toast.ts';

describe('mensagens de sucesso da Consultora', () => {
  it('usa exatamente os textos dos critérios de aceite', () => {
    assert.equal(CONSULTANT_SUCCESS_MESSAGES.companyCreated, 'Empresa Cadastrada com Sucesso');
    assert.equal(
      CONSULTANT_SUCCESS_MESSAGES.monthlyReportCreated,
      'Novo Relatório enviado com sucesso',
    );
  });
});

describe('toast guiado por parâmetro de rota', () => {
  const messages = { created: 'Criado', archived: 'Arquivado' };

  it('não exibe nada sem parâmetro de sucesso (ex.: após erro na API)', () => {
    assert.equal(resolveRouteToast(messages, {}), null);
    assert.equal(resolveRouteToast(messages, { created: undefined }), null);
    assert.equal(resolveRouteToast(messages, { created: '  ' }), null);
    assert.equal(resolveRouteToast(messages, { companyName: 'Cozinha Central' }), null);
  });

  it('exibe a mensagem do parâmetro presente', () => {
    assert.deepEqual(resolveRouteToast(messages, { archived: '1732550000000' }), {
      param: 'archived',
      message: 'Arquivado',
      token: 'archived:1732550000000',
    });
  });

  it('gera um token diferente para cada operação concluída', () => {
    const first = resolveRouteToast(messages, { created: 'empresa-1' });
    const second = resolveRouteToast(messages, { created: 'empresa-2' });
    assert.notEqual(first?.token, second?.token);
  });

  it('segue a ordem das mensagens quando há mais de um parâmetro', () => {
    assert.equal(resolveRouteToast(messages, { archived: '2', created: '1' })?.param, 'created');
  });

  it('aceita parâmetro repetido na URL usando o primeiro valor', () => {
    assert.equal(resolveRouteToast(messages, { created: ['a', 'b'] })?.token, 'created:a');
  });

  it('limpa todos os parâmetros de toast', () => {
    assert.deepEqual(clearedRouteToastParams(messages), {
      created: undefined,
      archived: undefined,
    });
  });
});