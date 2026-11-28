export type LabelPdf = { uri: string; html: string };

export async function createLabelPdf(html: string): Promise<LabelPdf> {
  return { uri: '', html };
}

export async function printLabelPdf(pdf: LabelPdf): Promise<void> {
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.position = 'fixed';
  frame.style.width = '0';
  frame.style.height = '0';
  frame.style.border = '0';
  document.body.appendChild(frame);
  const frameWindow = frame.contentWindow;
  if (!frameWindow) {
    frame.remove();
    return;
  }
  frameWindow.document.open();
  frameWindow.document.write(pdf.html);
  frameWindow.document.close();
  frameWindow.focus();
  frameWindow.print();
  setTimeout(() => frame.remove(), 1000);
}

export async function downloadLabelPdf(pdf: LabelPdf): Promise<void> {
  await printLabelPdf(pdf);
}
