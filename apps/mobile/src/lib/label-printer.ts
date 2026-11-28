import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

export type LabelPdf = { uri: string };

export async function createLabelPdf(html: string): Promise<LabelPdf> {
  const { uri } = await Print.printToFileAsync({ html });
  return { uri };
}

export async function printLabelPdf(pdf: LabelPdf): Promise<void> {
  try {
    await Print.printAsync({ uri: pdf.uri });
  } catch {
    return;
  }
}

export async function downloadLabelPdf(
  pdf: LabelPdf,
  fileName: string,
): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('O compartilhamento de arquivos não está disponível neste dispositivo.');
  }
  await Sharing.shareAsync(pdf.uri, {
    dialogTitle: fileName,
    mimeType: 'application/pdf',
    UTI: 'com.adobe.pdf',
  });
}
