# RLU 70 Dashboard

Dashboard ตัวชี้วัด 7 รายการจาก `ตัวชี้วัด RLU 70 .txt` ใช้ React + Vite + TypeScript, Node.js API และ MySQL/MariaDB

## เตรียมระบบ

- Node.js 20+ และ MySQL 8+ หรือ MariaDB 10.2+
- `npm install`
- คัดลอก `api/environments/api.env.example` เป็น `api/environments/api.env` แล้วระบุฐานข้อมูลจริง (ควรใช้บัญชีอ่านอย่างเดียว)
- `npm run dev:api` และ `npm run dev` ในคนละ terminal
- เปิด `http://localhost:5173/rlu-dashboard/`

`src/environments/.env.development` และ `.env.production` ใช้สำหรับค่า public ของ Vite; Vite ตั้ง `envDir` ให้โหลดไฟล์จากตำแหน่งนี้แล้ว `api/environments/api.env` ใช้เฉพาะ Node.js API และถูก Git ignore ห้ามเก็บรหัสผ่านฐานข้อมูลในไฟล์ฝั่ง Vite

## วันที่และการคำนวณ

- เลือกวันที่เริ่มต้นและสิ้นสุดแบบรวมทั้งสองวัน สูงสุด 366 วัน ค่าเริ่มต้นเป็น 1 ตุลาคมของปีงบประมาณปัจจุบันถึงวันนี้
- สูตรและเงื่อนไข cohort/TMLT/ผลตรวจที่ยืนยัน/การตรวจซ้ำย้อนหลัง 90 วันยึดตาม SQL ต้นฉบับ
- สำหรับ KPI 1–3 ตัวส่วนรวมเป็น cohort ทั้งหมด ตัวเศษรวมเป็นผู้ที่ตรวจอย่างน้อยครั้งหนึ่งในช่วงที่เลือก ตัวส่วนรายเดือนหักผู้ที่ตรวจในเดือนก่อนหน้าภายในช่วงที่เลือก
- สำหรับ KPI 4–7 ตัวส่วนรวมเป็นผู้ที่ตรวจอย่างน้อยครั้งหนึ่งในช่วงที่เลือก ตัวเศษรวมเป็นผู้ที่ตรวจซ้ำภายใน 90 วันอย่างน้อยหนึ่งครั้ง เดือนใช้ผู้ป่วยไม่ซ้ำในเดือนนั้น
- การตรวจย้อนหลัง 90 วันอาจอยู่นอกช่วงที่เลือกได้ และยอดรวมไม่ได้เท่าผลบวกของยอดรายเดือน
- เป้าหมาย KPI 1–3 ≥70%; KPI 4–7 ≤5%; ตัวส่วน 0 แสดง `—` ไม่ถือว่าผ่านเกณฑ์

## API และ production

`GET /rlu-dashboard/api/health` ตรวจว่า API ทำงาน และ `GET /rlu-dashboard/api/kpis?start=YYYY-MM-DD&end=YYYY-MM-DD` คืนข้อมูลรายเดือนและยอดรวม

`npm run build` สร้าง frontend ที่ `dist/` และ API ที่ `api/dist/`; `npm run start:api` รัน API หลัง build

API อ่านค่าฐานข้อมูลจาก `api/environments/api.env` และเคยทดสอบ query กับข้อมูลจริงสำหรับวันที่ 1 ธ.ค. 2026 ได้ผลครบ 7 ตัวชี้วัด

### เตรียม Linux server

1. บนเครื่องพัฒนา รัน `npm ci` และ `npm run build`
2. บนเซิร์ฟเวอร์ สร้างโฟลเดอร์ด้วย `sudo mkdir -p /var/www/apps/rlu-dashboard` แล้วคัดลอก `dist/`, `api/dist/`, `package.json`, `package-lock.json` และไฟล์ `api/environments/api.env` ที่มีค่าจริงไปไว้โดยรักษาโครงสร้างเดิม อย่าเผยแพร่ `api.env` ในโฟลเดอร์ `dist/` หรือใน Git จากนั้นตั้งเจ้าของด้วย `sudo chown -R his_main:his_main /var/www/apps/rlu-dashboard` และจำกัดสิทธิ์ไฟล์ฐานข้อมูลด้วย `sudo chmod 600 /var/www/apps/rlu-dashboard/api/environments/api.env`
3. ติดตั้ง dependencies สำหรับ API ใน `/var/www/apps/rlu-dashboard` ด้วย `npm ci --omit=dev` โดยใช้บัญชี `his_main`
4. เลือกวิธีเริ่ม API อย่างใดอย่างหนึ่ง: ปรับ `deploy/rlu-dashboard-api.service.example` เพื่อใช้ systemd (แนะนำ เพราะเริ่มใหม่เมื่อโปรเซสหยุด) หรือใช้ `deploy/rlu-dashboard-api.cron.example` ใน crontab ของบัญชี API เพื่อเริ่มหลังบูต ห้ามเปิดทั้งสองวิธีพร้อมกันเพราะจะชนพอร์ต `3001`
5. นำเนื้อหา `nginx/rlu-dashboard.conf.example` ใส่ใน `server {}` ที่ให้บริการ `192.168.170.101` แล้วตรวจด้วย `sudo nginx -t` ก่อน reload
6. ตรวจ `http://127.0.0.1:3001/rlu-dashboard/api/health`, `http://192.168.170.101/rlu-dashboard/api/health` และหน้า `http://192.168.170.101/rlu-dashboard/` จากเครื่องที่ได้รับอนุญาต

`VITE_HEALTH_ID_REDIRECT_URI` เป็นเพียงค่าที่กำหนดไว้; โค้ดปัจจุบันยังไม่มีการเข้าสู่ระบบ Health ID หรือการตรวจสิทธิ์ API ต้องกำหนดนโยบายการเข้าถึงก่อนเปิด dashboard ให้ผู้ใช้บนเครือข่าย

หากใช้ cron ให้สร้างโฟลเดอร์ log เช่น `sudo install -d -o his_main -g his_main /var/log/rlu-dashboard` แล้วเปิด `sudo crontab -u his_main -e` เพื่อใส่บรรทัด `@reboot` จากไฟล์ตัวอย่าง ตรวจ path ของ Node ด้วย `command -v node` ก่อนใช้จริง Cron แบบนี้ทำงานตอนบูตเท่านั้น หาก API หยุดระหว่างวันต้องเริ่มใหม่ด้วยตนเองหรือเปลี่ยนไปใช้ systemd
