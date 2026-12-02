const { chromium } = require('@playwright/test');
const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');
const SHOTS = path.join(__dirname, '..', 'screenshots');
fs.mkdirSync(SHOTS, { recursive: true });

const BASE = 'https://dev-tool-coral.vercel.app/en/tools/';
const TOKEN =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

const typeInto = async (pg, idx, text) => {
  await pg.getByRole('main').getByRole('textbox').nth(idx).click();
  await pg.keyboard.type(text);
};
const btn = (pg, name) => pg.getByRole('main').getByRole('button', { name, exact: true });
const text = (pg) => pg.getByRole('main').innerText();

const tools = [
  { path: 'json', name: 'JSON Formatter', cat: 'Data Conversion', step: 'พิมพ์ {"a":1,"b":[1,2]} แล้วกด Format', expect: '"b": [',
    run: async (pg) => { await typeInto(pg, 0, '{"a":1,"b":[1,2]}'); await btn(pg, 'Format').click(); } },
  { path: 'yaml', name: 'YAML ↔ JSON', cat: 'Data Conversion', step: 'พิมพ์ a: 1 แล้วกด Convert', expect: '"a": 1',
    run: async (pg) => { await typeInto(pg, 0, 'a: 1'); await btn(pg, 'Convert').click(); } },
  { path: 'json-xml', name: 'JSON ↔ XML', cat: 'Data Conversion', step: 'พิมพ์ {"a":1} แล้วกด Convert', expect: '<a>1</a>',
    run: async (pg) => { await typeInto(pg, 0, '{"a":1}'); await btn(pg, 'Convert').click(); } },
  { path: 'xslt', name: 'XSLT Transform', cat: 'Data Conversion', step: 'ใส่ XML + XSLT แล้วกด Run Transform', expect: 'HELLO-XSLT',
    run: async (pg) => {
      await typeInto(pg, 0, '<r><n>x</n></r>');
      await typeInto(pg, 1, '<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform"><xsl:output method="text"/><xsl:template match="/">HELLO-XSLT</xsl:template></xsl:stylesheet>');
      await btn(pg, 'Run Transform').click();
    } },
  { path: 'diff', name: 'Diff Viewer', cat: 'Data Conversion', step: 'ใส่ข้อความ 2 ช่องที่ต่างกันแล้วกด Compare', expect: /cherry/,
    run: async (pg) => { await typeInto(pg, 0, 'apple\nbanana'); await typeInto(pg, 1, 'apple\ncherry'); await btn(pg, 'Compare').click(); },
    verify: async (pg) => (await pg.getByRole('main').getByText(/cherry/).count()) > 1 },
  { path: 'html-pretty', name: 'HTML Formatter', cat: 'HTML & CSS', step: 'พิมพ์ <div><p>hi</p></div> แล้วกด Format', expect: /<p>hi<\/p>/,
    run: async (pg) => { await typeInto(pg, 0, '<div><p>hi</p></div>'); await btn(pg, 'Format').click(); },
    verify: async (pg) => /\n\s+<p>hi<\/p>/.test(await text(pg)) },
  { path: 'html-minify', name: 'HTML Minifier', cat: 'HTML & CSS', step: 'พิมพ์ HTML มี comment/ช่องว่าง แล้วกด Minify', expect: '<div><p>hi</p></div>',
    run: async (pg) => { await typeInto(pg, 0, '<div>  <!-- c -->  <p>hi</p>  </div>');     await btn(pg, 'Minify').click(); await pg.waitForTimeout(500); } },
  { path: 'css', name: 'CSS Formatter', cat: 'HTML & CSS', step: 'พิมพ์ a{color:red} แล้วกด Format', expect: 'color: red',
    run: async (pg) => { await typeInto(pg, 0, 'a{color:red}'); await btn(pg, 'Format').click(); } },
  { path: 'markdown', name: 'Markdown Preview', cat: 'HTML & CSS', step: 'พิมพ์ # Hello แล้วดู Preview', expect: 'Hello',
    run: async (pg) => { await typeInto(pg, 0, '# Hello'); await pg.waitForTimeout(500); },
    verify: async (pg) => (await pg.getByRole('main').getByText('Hello', { exact: true }).count()) > 0 },
  { path: 'base64', name: 'Base64', cat: 'Encoding & Security', step: 'พิมพ์ hello แล้วกด Encode', expect: 'aGVsbG8=',
    run: async (pg) => { await typeInto(pg, 0, 'hello'); await pg.getByRole('main').getByRole('button', { name: 'Encode', exact: true }).last().click(); } },
  { path: 'jwt', name: 'JWT Decoder', cat: 'Encoding & Security',   step: 'วาง JWT ตัวอย่าง แล้วกดปุ่ม JWT (Decode)', expect: 'John Doe',
    run: async (pg) => { await pg.getByRole('main').getByRole('textbox').first().fill(TOKEN); await btn(pg, 'JWT').click(); await pg.waitForTimeout(800); } },
  { path: 'url', name: 'URL Encoder', cat: 'Encoding & Security', step: 'ใส่ "a b&c" แล้วกด Encode Component → Encode', expect: 'a%20b%26c',
    run: async (pg) => {
      await pg.getByRole('main').getByRole('textbox').first().fill('a b&c');
      await btn(pg, 'Encode Component').click();
      await btn(pg, 'Encode').click();
    } },
  { path: 'hash', name: 'Hash Generator', cat: 'Encoding & Security', step: 'ใส่ hello แล้วกด Hash Text', expect: '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824',
    run: async (pg) => { await pg.getByRole('main').getByRole('textbox').first().fill('hello'); await btn(pg, 'Hash Text').click(); } },
  { path: 'image-base64', name: 'Image to Base64', cat: 'Encoding & Security', step: 'อัปโหลดรูป PNG 1x1', expect: 'Base64 size',
    run: async (pg) => { await pg.locator('input[type=file]').setInputFiles({ name: 't.png', mimeType: 'image/png', buffer: PNG }); await pg.waitForTimeout(1000); } },
  { path: 'sql', name: 'SQL Formatter', cat: 'Formatters', step: 'พิมพ์ select a from b แล้วกด Format', expect: 'SELECT',
    run: async (pg) => { await typeInto(pg, 0, 'select a from b where c=1'); await btn(pg, 'Format').click(); } },
  { path: 'regex', name: 'Regex Tester', cat: 'Utilities', step: 'pattern \\d+ กับข้อความ a1 b22 c333', expect: '3 matches',
    run: async (pg) => { await pg.getByRole('main').getByRole('textbox').first().fill('\\d+'); await pg.locator('main textarea').fill('a1 b22 c333'); } },
  { path: 'color', name: 'Color Converter', cat: 'Utilities', step: 'ใส่ #ff0000', expect: /255,\s*0,\s*0/,
    run: async (pg) => { await pg.getByRole('main').getByRole('textbox').last().fill('#ff0000'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(500); } },
  { path: 'uuid', name: 'UUID Generator', cat: 'Utilities', step: 'กด Generate', expect: /[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/,
    run: async (pg) => { await btn(pg, 'Generate').click(); } },
  { path: 'timestamp', name: 'Timestamp Converter', cat: 'Utilities', step: 'ใส่ 0 แล้วกด Parse', expect: /1970/,
    run: async (pg) => { await pg.getByRole('main').getByRole('textbox').first().fill('0'); await btn(pg, 'Parse').click(); } },
  { path: 'number-base', name: 'Number Base Converter', cat: 'Utilities', step: 'ใส่ 255', expect: /11111111/,
    run: async (pg) => { await pg.getByRole('main').getByRole('textbox').first().fill('255'); await pg.waitForTimeout(500); } },
  { path: 'cron', name: 'Cron Parser', cat: 'Utilities', step: 'ใส่ 0 9 * * 1-5', expect: /9:00|weekday|Monday/i,
    run: async (pg) => { await pg.getByRole('main').getByRole('textbox').first().fill('0 9 * * 1-5'); await pg.waitForTimeout(800); } },
];

(async () => {
  const browser = await chromium.launch();
  const results = [];
  for (const [i, t] of tools.entries()) {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
    const pg = await ctx.newPage();
    const errs = [];
    pg.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 120)));
    pg.on('pageerror', (e) => errs.push('pageerror: ' + e.message.slice(0, 120)));
    const r = { no: i + 1, name: t.name, cat: t.cat, url: BASE + t.path, opens: 'FAIL', func: 'FAIL', step: t.step, note: '' };
    try {
      const resp = await pg.goto(r.url, { waitUntil: 'networkidle' });
      const h1 = pg.getByRole('main').getByRole('heading', { level: 1 });
      await h1.waitFor({ timeout: 8000 });
      r.opens = resp && resp.status() < 400 ? 'PASS' : 'FAIL';
      r.note = 'H1: ' + (await h1.innerText());
      await t.run(pg);
      await pg.waitForTimeout(300);
      r.shot = path.join(SHOTS, String(r.no).padStart(2, '0') + '-' + t.path + '.png');
      await pg.screenshot({ path: r.shot });
      const out = await text(pg);
      const ok = t.verify ? await t.verify(pg) : typeof t.expect === 'string' ? out.includes(t.expect) : t.expect.test(out);
      r.func = ok ? 'PASS' : 'FAIL';
      if (!ok) r.note += ' | ไม่พบผลลัพธ์ที่คาดหวัง: ' + t.expect;
    } catch (e) {
      r.note += ' | ' + e.message.split('\n')[0].slice(0, 160);
    }
    r.errs = errs.length ? errs.join(' ; ') : '-';
    results.push(r);
    console.log(r.no, r.name, r.opens, r.func, r.errs === '-' ? '' : r.errs, r.func === 'FAIL' ? r.note : '');
    await ctx.close();
  }
  await browser.close();

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Test Result');
  ws.columns = [
    { header: '#', key: 'no', width: 5 },
    { header: 'Screenshot', key: 'shot', width: 58 },
    { header: 'เครื่องมือ', key: 'name', width: 24 },
    { header: 'หมวด', key: 'cat', width: 22 },
    { header: 'URL', key: 'url', width: 52 },
    { header: 'เปิดใช้งานได้', key: 'opens', width: 14 },
    { header: 'ทดสอบฟังก์ชัน', key: 'func', width: 15 },
    { header: 'ขั้นตอนที่ทดสอบ', key: 'step', width: 48 },
    { header: 'Console error', key: 'errs', width: 50 },
    { header: 'หมายเหตุ', key: 'note', width: 60 },
  ];
  results.forEach((r) => { const row = ws.addRow({ ...r, shot: '' }); row.height = 190; });
  ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E78' } };
  ws.views = [{ state: 'frozen', ySplit: 1 }];
  ws.autoFilter = 'A1:J1';
  ws.eachRow((row, n) => {
    if (n === 1) return;
    row.alignment = { vertical: 'top', wrapText: true };
    for (const c of [6, 7]) {
      const cell = row.getCell(c);
      cell.alignment = { horizontal: 'center', vertical: 'top' };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: cell.value === 'PASS' ? 'FFC6EFCE' : 'FFFFC7CE' } };
    }
  });
  results.forEach((r, i) => {
    if (!r.shot) return;
    const id = wb.addImage({ filename: r.shot, extension: 'png' });
    ws.addImage(id, { tl: { col: 1.05, row: i + 1.05 }, ext: { width: 400, height: 245 } });
  });
  const pass = results.filter((r) => r.opens === 'PASS' && r.func === 'PASS').length;
  const s = wb.addWorksheet('Summary');
  s.addRows([
    ['เว็บที่ทดสอบ', 'https://dev-tool-coral.vercel.app/en'],
    ['วันที่ทดสอบ', new Date().toISOString().slice(0, 10)],
    ['เบราว์เซอร์', 'Chromium (Playwright)'],
    ['จำนวนเครื่องมือ', results.length],
    ['เปิดได้', results.filter((r) => r.opens === 'PASS').length],
    ['ฟังก์ชันหลักทำงานถูกต้อง', results.filter((r) => r.func === 'PASS').length],
    ['ผ่านทั้งหมด', pass],
    ['ไม่ผ่าน', results.length - pass],
  ]);
  s.getColumn(1).width = 28; s.getColumn(2).width = 40; s.getColumn(1).font = { bold: true };
  const file = path.join(__dirname, '..', 'DevTools-Test-Result-v2.xlsx');
  await wb.xlsx.writeFile(file);
  console.log('Saved', file, 'pass', pass, '/', results.length);
})();
