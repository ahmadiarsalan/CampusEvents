# Campus Events

سامانه ثبت‌نام رویدادهای دانشگاه با Node.js، Express، MySQL، Redis Session، React و Bootstrap.

## پیش‌نیازها
- Node.js 20+
- MySQL 8+
- Redis 6+

## راه‌اندازی در Windows PowerShell
1. فایل تنظیمات را بسازید و مقادیر MySQL، Redis و `SESSION_SECRET` را وارد کنید:
   ```powershell
   Copy-Item backend\.env.example backend\.env
   ```
   مقدار `SESSION_SECRET` باید حداقل ۳۲ نویسه باشد.
2. وابستگی‌ها را نصب کنید:
   ```powershell
   Set-Location backend
   npm install
   Set-Location ..\frontend
   npm install
   Set-Location ..
   ```
3. پایگاه داده و جداول را بسازید (MySQL CLI باید در PATH باشد):
   ```powershell
   Get-Content backend\schema.sql | mysql -u root -p
   ```
4. حساب‌های محلی را بسازید:
   ```powershell
   Set-Location backend
   npm run seed
   ```
5. از ریشه مخزن، Backend و Frontend را در دو ترمینال جداگانه اجرا کنید:
   ```powershell
   Set-Location backend
   npm run dev
   ```
   ```powershell
   Set-Location frontend
   npm run dev
   ```

Backend در `http://localhost:4000` و Frontend در `http://localhost:5173` در دسترس است. Redis باید پیش از اجرای Backend فعال باشد.

## امکانات پیاده‌سازی‌شده
- ثبت‌نام دانشجو، ورود و خروج با نشست‌های Redis و کوکی HttpOnly
- نقش‌های Student، Organizer و Admin با کنترل دسترسی سمت سرور
- نمایش رویدادهای منتشرشده، ایجاد رویداد توسط برگزارکننده و فهرست رویدادهای من
- ثبت‌نام با ظرفیت، صف انتظار FIFO، ارتقای خودکار نفر بعدی و جلوگیری از ثبت‌نام تکراری
- جلوگیری از ثبت‌نام/لغو پس از شروع رویداد و کاهش ظرفیت زیر تعداد ثبت‌نام‌های تأییدشده
- حذف رویداد لغوشده از فهرست عمومی و نگه‌داشتن آن در «رویدادهای من»
- تست‌های خودکار قواعد اصلی، دسترسی API و نقش‌ها

## تست‌ها
```powershell
Set-Location backend
npm test
Set-Location ..\frontend
npm run build
```
تست‌های تراکنش و رقابت هم‌زمان باید پیش از انتشار با MySQL واقعی اجرا شوند؛ این محیط محلی بدون پیکربندی MySQL/Redis آن‌ها را اجرا نمی‌کند.

## حساب‌های آزمایشی محلی
پس از اجرای seed:
- Student: `student@campus.test` / `Student123!`
- Organizer: `organizer@campus.test` / `Organizer123!`
- Admin: `admin@campus.test` / `Admin123!`

این اطلاعات فقط برای محیط توسعه هستند؛ در استقرار عمومی از آن‌ها استفاده نکنید و نقش‌های مدیریتی را با فرایند امن تنظیم کنید.

## APIهای اصلی
`POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `GET /api/events`, `POST /api/events`, `POST|DELETE /api/events/:id/register`, `GET /api/events/:id/participants`, `GET /api/my-events`, `GET /api/admin/users`.
