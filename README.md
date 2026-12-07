# Campus Events

سامانه ثبت‌نام رویدادهای دانشگاه با Node.js، Express، MySQL، Redis Session، React و Bootstrap.

## پیش‌نیازها
- Node.js 20+
- MySQL 8+
- Redis 6+

## راه‌اندازی Backend
```bash
cd backend
cp .env.example .env
# مقادیر MySQL، Redis و SESSION_SECRET را در .env تنظیم کنید
npm install
# اجرای schema در MySQL:
mysql -u root -p < schema.sql
# ساخت حساب‌های آزمایشی (بعد از تنظیم .env):
npm run seed
npm run test:smoke
# پس از نصب وابستگی‌ها، برای تست‌های Jest نیز اجرا کنید:
npm test
npm run dev
```
Backend روی `http://localhost:4000` اجرا می‌شود.

## راه‌اندازی Frontend
در ترمینال دوم:
```bash
cd frontend
npm install
npm run dev
```
Frontend روی `http://localhost:5173` اجرا می‌شود.

## نکات مهم
- Redis برای Session Store است؛ MySQL منبع اصلی داده‌هاست.
- مرورگر Cookie را با درخواست‌های Axios و `withCredentials` ارسال می‌کند.
- در Production از HTTPS، `secure` cookie، دامنه‌های درست و تنظیم SameSite/CSRF متناسب با استقرار استفاده کنید.
- برای ایجاد Organizer و Admin، نقش را از طریق عملیات مدیریتی یا seed امن محیط توسعه تنظیم کنید؛ ثبت‌نام عمومی همیشه Student می‌سازد.
- قبل از انتشار، تست‌های Integration و رقابت هم‌زمان را روی MySQL و Redis واقعی اجرا کنید.

## APIهای اصلی
`/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`, `/api/events`, `/api/events/:id/register`, `/api/events/:id/participants`, `/api/my-events`, `/api/admin/users`.

## وضعیت توسعه
این نسخه یک پیاده‌سازی اولیه قابل توسعه است. داشبوردهای کامل Organizer/Admin، فرم ایجاد/ویرایش رویداد، تست‌های کامل تمام R1–R7، seed حساب‌های آزمایشی، تست Integration هم‌زمانی و استقرار Production هنوز باید تکمیل و بررسی شوند.

## حساب‌های آزمایشی محلی
پس از اجرای `npm run seed`:
- Student: `student@campus.test` / `Student123!`
- Organizer: `organizer@campus.test` / `Organizer123!`
- Admin: `admin@campus.test` / `Admin123!`

این رمزها فقط برای محیط محلی هستند؛ پیش از استقرار عمومی آن‌ها را تغییر دهید یا حساب‌های آزمایشی را حذف کنید.
