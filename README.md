# Bookly — online bron qilish
Barber, salon va ustalar uchun bron platformasi. Backend: Node.js (>=18), qoʻshimcha paketlarsiz. Frontend: `public/` (vanilla JS SPA).
## Ishga tushirish
    node server.js          # http://localhost:3000
Muhit oʻzgaruvchilari: `PORT` (3000), `TZ_OFFSET` (5 = Toshkent).
## Sahifalar
- `/` — landing, roʻyxatdan oʻtish / kirish
- `/app` — biznes paneli (bronlar, xizmatlar, sozlamalar)
- `/b/<havola>` — mijozlar uchun ochiq bron sahifasi
## API
POST /api/register, /api/login · GET /api/me · PUT /api/business · POST/DELETE /api/services · PATCH /api/bookings/:id
Ochiq: GET /api/public/:slug, /slots?date&sid, POST /api/public/:slug/book
## Keyingi qadamlar
SQLite/PostgreSQL, SMS/Telegram eslatma, Payme/Click obuna, rate limiting, HTTPS (reverse proxy).
