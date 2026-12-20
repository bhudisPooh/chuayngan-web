# ช่วยงาน (ChuayNgan)

ซองช่วยงานดิจิทัลสำหรับงานแต่ง งานบวช งานศพ และงานอื่น ๆ
แขกสแกน QR ใส่ชื่อ โอนพร้อมเพย์เข้าบัญชีเจ้าภาพโดยตรง แล้วแนบสลิป เจ้าภาพได้รายชื่อและยอดรวมอัตโนมัติ
ช่วยงานไม่ได้ถือเงินของใคร

## โครงสร้าง

| โฟลเดอร์ | คืออะไร | สถานะ |
| --- | --- | --- |
| `web/` | หน้าบ้าน React 18 + Vite 5 + Tailwind 3 | ใช้ได้ ต่อ API แล้ว (ต้องรัน `api/` คู่กัน) |
| `api/` | หลังบ้าน Node 20+ + Express 5 + Postgres | ใช้ได้ มี test ครบ ยังไม่ deploy |
| `shared/` | กติกาที่ใช้ร่วมกัน: ราคาแพ็ก โควตา จำนวนรูป | หน้าบ้านกับหลังบ้าน import ไฟล์เดียวกัน |

## รันหน้าบ้าน

```bash
cd web
npm install
npm run dev     # http://localhost:5174 (ส่ง /api และ /auth ต่อไปที่ :8787)
npm run build
```

## รันหลังบ้าน

```bash
cd api
npm install
cp .env.example .env   # ค่าเริ่มต้นใช้ได้เลยในเครื่อง
npm run dev            # http://localhost:8787
npm test               # 34 test: สิทธิ์ โควตา จ่ายเงิน webhook LINE Login
```

- ในเครื่องใช้ PGlite (Postgres ที่รันในตัว Node) เก็บไว้ที่ `api/data/` ไม่ต้องลง Docker
- production ใช้ Supabase Postgres: ตั้ง `DATABASE_URL` แล้วรัน `npm run migrate`
- `DEV_LOGIN=true` ให้ปุ่ม LINE เข้าเป็นเจ้าภาพทดลองได้ และ `PAYMENT_MODE=demo` จ่ายแล้วผ่านทันทีโดยไม่เก็บเงิน
- server ไม่ยอมเปิดใน production ถ้ายังเปิดทางลัดสองอย่างนี้ไว้ หรือยังไม่ได้ตั้ง Postgres / cookie secure

### API

| เส้นทาง | ใคร | ทำอะไร |
| --- | --- | --- |
| `GET /auth/line` → `/auth/line/callback` | เจ้าภาพ | เข้าสู่ระบบด้วย LINE ได้ cookie httpOnly |
| `POST /auth/dev-login`, `POST /auth/logout` | เจ้าภาพ | เข้าแบบทดลอง (ปิดใน production) / ออกจากระบบ |
| `GET /api/public/events/:slug` | แขก | ข้อมูลที่แขกต้องใช้โอน ไม่มีสมุดซอง |
| `POST /api/public/events/:slug/gifts` | แขก | ใส่ซอง + สลิป (เฉพาะงานที่จ่ายแล้ว) |
| `GET/POST /api/events`, `GET/PATCH /api/events/:slug` | เจ้าภาพ | งานของตัวเองเท่านั้น |
| `GET /api/events/:slug/gifts` | เจ้าภาพ | สมุดซอง ชื่อที่เกินโควตาไม่ส่งออกจาก server |
| `POST/DELETE /api/events/:slug/gifts` | เจ้าภาพ | จดซองกระดาษ / ลบ |
| `GET /api/events/:slug/export.csv` | เจ้าภาพ | ส่งออก Excel |
| `POST /api/events/:slug/checkout`, `/upgrade` | เจ้าภาพ | จ่ายค่าแพ็ก / จ่ายส่วนต่าง ราคาคิดที่ server |
| `POST /api/webhooks/omise` | Omise | ยืนยันการจ่าย (ถาม Omise ซ้ำเอง ไม่เชื่อ body) |

ทุกคำขอที่เปลี่ยนข้อมูลจาก browser ต้องมี header `X-Requested-With: chuayngan` กัน CSRF

## Golden test (ภาพหน้าจอ)

ทุกหน้าถูกถ่ายภาพในสถานะตายตัว (ข้อมูลตัวอย่าง เวลา 14 ก.พ. 2570 10:00 น.) ทั้งจอคอม 1280px และมือถือ 375px
โดยใช้ API จำลองใน `web/tests/golden/fakeApi.js` จึงไม่ต้องเปิด `api/` ตอนรัน test
แล้วเทียบกับภาพที่อนุมัติไว้ใน `web/tests/golden/__golden__/` ทีละพิกเซล

```bash
cd web
npx playwright install chromium   # ครั้งแรกครั้งเดียว
npm run test:golden               # เทียบกับภาพที่อนุมัติ
npm run test:golden:update        # ตั้งใจเปลี่ยนหน้าตา: ถ่ายภาพใหม่ แล้วดู diff ก่อน commit
```

ถ้า test ไม่ผ่าน ดูภาพ expected / actual / diff ได้ใน `web/tests/report/index.html`
ภาพ golden ถ่ายบน Windows ถ้าจะรันบน CI ที่เป็น Linux ต้องถ่ายภาพชุดใหม่บนเครื่องนั้น เพราะฟอนต์เรนเดอร์ต่างกัน

## หน้าในระบบ

- `/` หน้าแรก: ขั้นตอนใช้งาน และราคา
- `/e/:slug` หน้าแขก: ชื่อ → โอน (QR พร้อมเพย์) → แนบสลิป
- `/login` เข้าสู่ระบบด้วย LINE
- `/host` งานของฉัน
- `/host/new` สร้างงาน
- `/host/events/:slug/checkout` ชำระค่าบริการ
- `/host/events/:slug` แดชบอร์ดเจ้าภาพ: รายชื่อ ยอดรวม ซองกระดาษ ส่งออก Excel
- `/host/events/:slug/sign` ป้าย QR พร้อมพิมพ์
- `/privacy`, `/terms` นโยบายความเป็นส่วนตัว และเงื่อนไขการใช้บริการ (ร่าง)

ตัวอย่าง: `/e/demo-wedding`

## ยังไม่ได้ทำ

- ตั้ง LINE Login channel, บัญชี Omise และโปรเจกต์ Supabase จริง แล้ว deploy
- ตรวจสลิปจริง (ตอนนี้เชื่อยอดที่แขกกรอก)
- ให้ผู้รู้กฎหมายตรวจนโยบายและเงื่อนไข
- โดเมน
