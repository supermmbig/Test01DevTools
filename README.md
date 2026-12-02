# DevTools E2E Tests (Playwright + TypeScript)

เทสต์อัตโนมัติสำหรับเว็บ https://dev-tool-coral.vercel.app/en ด้วย Playwright (Chromium)

## สิ่งที่ต้องมี
- Node.js 18 ขึ้นไป

## ติดตั้ง
```bash
npm install
npx playwright install chromium
```

## รันเทสต์
```bash
npx playwright test                 # รันทั้งหมด (headless)
npx playwright test --headed        # เห็นหน้าต่างเบราว์เซอร์
npx playwright test tests/home.spec.ts
npx playwright test --ui            # โหมด UI
npx playwright show-report          # เปิดรายงาน HTML
```

## ดูผลทดสอบจาก Excel
ไฟล์ผลทดสอบอยู่ในโฟลเดอร์ `output`:
- `output/DevTools-Test-Result.xlsx`
- `output/DevTools-Test-Result-v2.xlsx`

เปิดดูผลได้โดยดับเบิลคลิกไฟล์ใน Windows หรือใช้คำสั่ง:
```powershell
start .\output\DevTools-Test-Result.xlsx
start .\output\DevTools-Test-Result-v2.xlsx
```

## โครงสร้าง
- `playwright.config.ts` – ตั้งค่า (baseURL, Chromium, reporter)
- `tests/home.spec.ts` – หน้าแรก: หัวข้อ, หมวดเครื่องมือ, ค้นหา, เมนูข้าง, สลับภาษา, Dark Mode
- `tests/tools.spec.ts` – หน้าเครื่องมือ: โหลดหน้า, JSON Formatter, การนำทางจาก sidebar

เทสต์ใช้ locator แบบ `getByRole` เป็นหลัก
