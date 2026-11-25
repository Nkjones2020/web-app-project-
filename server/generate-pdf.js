const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

async function generatePdf() {
  const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const htmlPath = path.resolve(__dirname, '../docs/design-document-print.html');
  const pdfPath = path.resolve(__dirname, '../docs/KNUST_FindIt_Design_Document.pdf');

  console.log('Launching Edge from:', edgePath);
  console.log('Reading HTML from:', htmlPath);

  const browser = await puppeteer.launch({
    executablePath: edgePath,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu']
  });

  const page = await browser.newPage();
  await page.goto(`file://${htmlPath.replace(/\\/g, '/')}`, {
    waitUntil: 'networkidle0'
  });

  console.log('Rendering PDF...');
  await page.pdf({
    path: pdfPath,
    format: 'A4',
    printBackground: true,
    margin: {
      top: '12mm',
      bottom: '12mm',
      left: '12mm',
      right: '12mm'
    }
  });

  await browser.close();
  console.log('SUCCESS: Design Document PDF generated at:', pdfPath);
}

generatePdf().catch((err) => {
  console.error('PDF Generation failed:', err);
  process.exit(1);
});

