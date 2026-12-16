# Отчёты ВК — Supabase + Vercel

Сайт адаптирован для телефона. Есть регистрация/вход по email и паролю, отдельные данные каждого аккаунта, профиль, ссылки по 10 категориям, автоматическая неделя ПН–ВС и копирование готового отчёта.

## 1. Настрой Supabase
1. В Supabase открой SQL Editor → New query.
2. Открой файл `supabase.sql`, скопируй весь текст и выполни кнопкой Run.
3. В Authentication → Providers проверь, что Email включён.
4. В Authentication → URL Configuration после публикации добавь адрес сайта в Site URL и Redirect URLs (например `https://твой-проект.vercel.app/**`).

## 2. Подключи проект
В корне проекта создай файл `.env` на основе `.env.example`:
- `VITE_SUPABASE_URL` — Project URL (в Supabase API settings).
- `VITE_SUPABASE_ANON_KEY` — Publishable key (начинается с `sb_publishable_`).

Не используй Secret key / service_role в браузере и не публикуй его.

## 3. Запуск на компьютере
Установи Node.js, затем в папке проекта:
```bash
npm install
npm run dev
```
Для сборки:
```bash
npm run build
```

## 4. Публикация на Vercel
1. Загрузи файлы проекта в GitHub-репозиторий.
2. На Vercel выбери Add New → Project и импортируй репозиторий.
3. В Environment Variables добавь:
   - `VITE_SUPABASE_URL` = твой Project URL
   - `VITE_SUPABASE_ANON_KEY` = твой Publishable key
4. Нажми Deploy. Framework Preset: Vite, Build Command: `npm run build`, Output Directory: `dist`.
5. После публикации добавь домен Vercel в Supabase Authentication → URL Configuration.

## Важно
Если при регистрации Supabase просит подтвердить email, открой письмо, подтверди адрес и затем войди. Для теста можно отключить подтверждение email в Authentication → Sign In / Providers → Email, но безопаснее оставить подтверждение включённым.
Бесплатные тарифы и их лимиты могут меняться.
