import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  describeReportFile,
  formatReportDate,
  formatReportFileSize,
  getMonthlyReportFileAction,
  getMonthlyReportScreenMode,
  getMonthlyReportsErrorKind,
  getReportDownloadedMessage,
  REPORT_CREATED_MESSAGE,
} from '../src/lib/monthly-report-view.ts';

const report = (file) => ({
  id: 'report-1',
  name: 'Relatório mensal - Outubro/2026',
  status: 'SATISFACTORY',
  createdAt: '2026-10-31T12:00:00.000Z',
  file,
});

const storedFile = (downloadUrl) => ({
  id: 'file-1',
  size: 2_500_000,
  mimetype: 'application/pdf',
  downloadUrl,
});

describe('relatórios mensais — ações visíveis por perfil', () => {
  it('Proprietário vê a tela em modo somente leitura', () => {
    const mode = getMonthlyReportScreenMode('OWNER');

    assert.equal(mode.role, 'OWNER');
    assert.equal(mode.isReadOnly, true);
    assert.equal(mode.canCreate, false);
    assert.equal(mode.canEdit, false);
    assert.equal(mode.canDelete, false);
    assert.equal(mode.emptyMessage, 'Nenhum relatório disponível.');
  });

  it('Consultora mantém o botão de novo relatório', () => {
    for (const role of ['CONSULTANT', undefined]) {
      const mode = getMonthlyReportScreenMode(role);

      assert.equal(mode.role, 'CONSULTANT');
      assert.equal(mode.isReadOnly, false);
      assert.equal(mode.canCreate, true);
      assert.equal(mode.emptyMessage, 'Nenhum relatório enviado.');
    }
  });

  it('nenhum perfil recebe ações de edição ou exclusão', () => {
    for (const role of ['OWNER', 'CONSULTANT']) {
      const mode = getMonthlyReportScreenMode(role);
      assert.equal(mode.canEdit, false);
      assert.equal(mode.canDelete, false);
    }
  });
});

describe('relatórios mensais — ação de visualização do arquivo', () => {
  it('abre o PDF pela URL assinada retornada pela API', () => {
    const url = 'https://storage.example.com/reports/file-1.pdf?X-Amz-Signature=abc';

    assert.deepEqual(getMonthlyReportFileAction(report(storedFile(url))), {
      type: 'open',
      url,
    });
  });

  it('não oferece ação quando o arquivo foi excluído', () => {
    assert.deepEqual(getMonthlyReportFileAction(report(null)), {
      type: 'unavailable',
      message: 'O arquivo deste relatório foi removido.',
    });
  });

  it('não oferece ação quando não há URL disponível', () => {
    for (const downloadUrl of [null, '', '   ']) {
      assert.deepEqual(getMonthlyReportFileAction(report(storedFile(downloadUrl))), {
        type: 'unavailable',
        message: 'O arquivo deste relatório não está disponível no momento.',
      });
    }
  });
});

describe('relatórios mensais — metadados exibidos', () => {
  it('formata o tamanho do arquivo', () => {
    assert.equal(formatReportFileSize(2_500_000), '2.4 MB');
    assert.equal(formatReportFileSize(300 * 1024), '300 KB');
    assert.equal(formatReportFileSize(10), '1 KB');
    assert.equal(formatReportFileSize(undefined), '');
    assert.equal(formatReportFileSize(null), '');
  });

  it('formata a data de envio', () => {
    assert.match(formatReportDate('2026-10-31T12:00:00.000Z'), /^31 out 2026$/);
    assert.equal(formatReportDate('data-invalida'), '');
  });

  it('descreve envio e tamanho, omitindo o tamanho de arquivo excluído', () => {
    assert.equal(
      describeReportFile(report(storedFile('https://x'))),
      'Enviado em 31 out 2026 · 2.4 MB',
    );
    assert.equal(describeReportFile(report(null)), 'Enviado em 31 out 2026');
  });
});

describe('relatórios mensais — estados de erro', () => {
  it('trata 403 e 404 como acesso negado e demais falhas como erro recuperável', () => {
    assert.equal(getMonthlyReportsErrorKind(403), 'access-denied');
    assert.equal(getMonthlyReportsErrorKind(404), 'access-denied');
    assert.equal(getMonthlyReportsErrorKind(500), 'generic');
    assert.equal(getMonthlyReportsErrorKind(0), 'generic');
    assert.equal(getMonthlyReportsErrorKind(undefined), 'generic');
  });
});

describe('relatórios mensais — avisos de sucesso', () => {
  it('informa o relatório baixado pelo nome', () => {
    assert.equal(
      getReportDownloadedMessage('Relatório mensal - Agosto/2026'),
      'Relatório mensal - Agosto/2026 baixado com sucesso!',
    );
    assert.equal(getReportDownloadedMessage('   '), 'Relatório baixado com sucesso!');
  });

  it('mantém a mensagem de envio da consultora', () => {
    assert.equal(REPORT_CREATED_MESSAGE, 'Novo relatório enviado com sucesso!');
  });
});