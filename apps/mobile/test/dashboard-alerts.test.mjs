import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  describeCompanySubtitle,
  describeDashboardAlert,
  formatProductNames,
  formatShortDate,
} from '../src/lib/dashboard-alerts.ts';

describe('textos da tela inicial do proprietário', () => {
  it('lista produtos como no design', () => {
    assert.equal(formatProductNames(['Peito de frango']), 'Peito de frango');
    assert.equal(formatProductNames(['Peito de frango', 'Iogurte']), 'Peito de frango e Iogurte');
    assert.equal(formatProductNames(['Peito de frango', 'Iogurte', 'Leite', 'Queijo']), 'Peito de frango, Iogurte e mais 2');
  });

  it('descreve cada tipo de alerta', () => {
    assert.deepEqual(
      describeDashboardAlert({ type: 'EXPIRING_PRODUCTS', severity: 'danger', itemsCount: 2, productNames: ['Peito de frango', 'Iogurte'], withinDays: 7 }),
      { title: 'Produtos próximos do vencimento', subtitle: '2 itens · Peito de frango e Iogurte' },
    );
    assert.deepEqual(
      describeDashboardAlert({ type: 'EXPIRED_PRODUCTS', severity: 'danger', itemsCount: 1, productNames: ['Leite'] }),
      { title: 'Produtos vencidos', subtitle: '1 item · Leite' },
    );
    assert.deepEqual(
      describeDashboardAlert({ type: 'OVERDUE_TRAINING', severity: 'warning', trainingId: 't', title: 'Boas práticas', scheduledDate: '2026-09-25', participantsCount: 4 }),
      { title: 'Treinamento atrasado', subtitle: '4 participantes · Boas práticas' },
    );
    assert.deepEqual(
      describeDashboardAlert({ type: 'MONTHLY_REPORT_AVAILABLE', severity: 'info', reportId: 'r', name: 'Agosto 2026', createdAt: '2026-09-02T12:00:00Z', downloadUrl: '' }),
      { title: 'Relatório mensal disponível', subtitle: 'Agosto 2026' },
    );
  });

  it('mostra endereço e última visita no fuso de São Paulo', () => {
    assert.equal(formatShortDate('2026-08-29T01:30:00.000Z'), '28 ago');
    assert.equal(
      describeCompanySubtitle({ id: 'c', name: 'Cozinha Central', address: 'Quixadá', lastVisitAt: '2026-08-28T13:00:00.000Z' }),
      'Quixadá · Última visita: 28 ago',
    );
    assert.equal(
      describeCompanySubtitle({ id: 'c', name: 'Cozinha Central', address: null, lastVisitAt: null }),
      'Nenhuma visita registrada',
    );
  });
});
