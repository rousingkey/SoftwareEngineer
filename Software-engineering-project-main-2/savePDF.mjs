// savePdf.mjs
import puppeteer from "puppeteer";
import MarkdownIt from "markdown-it";

const md = new MarkdownIt({ breaks: true });

export async function saveMarkdownToPDF(markdown, outPath = "output.pdf") {
  const html = `
    <html>
      <head>
        <meta charset="utf-8" />
        <style>
          @page { margin: 20mm; }
          body { font-family: Arial, Helvetica, sans-serif; margin: 0; line-height: 1.5; }
          h1,h2,h3 { margin: 1em 0 .4em }
          p { margin: .4em 0 }
          code, pre { background: #f6f8fa; border-radius: 4px; }
          code { padding: 2px 4px; }
          pre { padding: 10px; overflow: auto; }
          ul,ol { margin: .4em 0 .4em 1.4em; }
          table { border-collapse: collapse; width: 100%; margin: .6em 0; }
          th, td { border: 1px solid #ddd; padding: 6px 8px; }
          th { background: #f3f3f3; }
          hr { margin: 16px 0; border: none; border-top: 1px solid #e5e5e5; }
        </style>
      </head>
      <body>${md.render(markdown)}</body>
    </html>`;

  const browser = await puppeteer.launch(); // uses bundled Chromium
  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: "networkidle0" });
  await page.pdf({ path: outPath, format: "A4", printBackground: true });
  await browser.close();
  return outPath;
}
