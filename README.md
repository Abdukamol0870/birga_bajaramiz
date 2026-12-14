# Birga Bajaramiz (Uniteam Pro)

Talabalar loyiha uchun jamoa topadigan va ishni birga boshqaradigan platforma.

## Imkoniyatlar
- Talabalar katalogi, qidiruv, ko‘nikma bo‘yicha filtr, rezyume (chop etish / PDF)
- Loyihalar, Kanban doskasi, vazifa va kichik vazifalar
- Ko‘nikmalarga mos loyihalarni ko‘rsatish
- Yakunlangan loyihada jamoadoshlarni baholash
- Qorong‘i mavzu, JSON eksport va import

"Takliflar" bo‘limi hozircha bo‘sh sahifa.

## Ishga tushirish
`index.html` faylini brauzerda oching. Internet kerak (Tailwind CSS va Google Fonts tarmoqdan yuklanadi).

Yoki server orqali (Node.js 18+ kerak):

    npm start

So'ng brauzerda http://localhost:3000 ni oching.

## Serverga joylash (Render)
- **Static Site** sifatida: Build Command bo'sh, Publish Directory `.`
- **Web Service** sifatida: Build Command `yarn`, Start Command `yarn start`

## Tuzilma
    index.html
    assets/css/style.css
    assets/js/script.js
    assets/images/logo.png
    README.md

## Ma’lumotlar
Ma’lumotlar faqat shu brauzerda (localStorage) saqlanadi. Zaxira uchun menyudagi "Eksport qilish" tugmasidan foydalaning.
