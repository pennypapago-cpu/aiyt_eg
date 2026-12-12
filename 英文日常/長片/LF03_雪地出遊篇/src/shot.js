const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const [pj, out] = process.argv.slice(2);
  const svgs = JSON.parse(fs.readFileSync(pj, 'utf8'));
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  for (let i = 0; i < svgs.length; i++) {
    await p.setContent(`<html><body style="margin:0">${svgs[i]}</body></html>`);
    await p.screenshot({ path: path.join(out, 'p' + String(i).padStart(3, '0') + '.png') });
  }
  await b.close();
})();
