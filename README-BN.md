# রাতের আলো — Admin Panel + Node.js Backend

## Admin Panel
সাইটের ঠিকানা: `/`
অ্যাডমিন: `/admin.html`
স্বাস্থ্য পরীক্ষা: `/health`

## লোকাল চালানো
1. Node.js 20+ ইনস্টল করুন।
2. প্রজেক্ট ফোল্ডারে `npm install` চালান।
3. `.env.example` কপি করে `.env` বানান।
4. `.env`-এ `ADMIN_PASSWORD` কমপক্ষে ১২ অক্ষরের এবং `JWT_SECRET` কমপক্ষে ৩২ অক্ষরের গোপন মান দিন।
5. `npm start` চালান।
6. `http://localhost:3000/admin.html` খুলে লগইন করুন।

## Render-এ অনলাইনে চালানো
এই পুরো ZIP GitHub repository-তে upload করুন, তারপর Render-এ New Web Service দিয়ে repository connect করুন।
- Runtime: Node
- Build command: `npm install`
- Start command: `npm start`
- Environment Variables: `ADMIN_PASSWORD`, `JWT_SECRET`
- Node version: 20 বা নতুন
Deploy শেষে Render আপনাকে একটি `onrender.com` লিংক দেবে। Admin Panel হবে সেই লিংকের শেষে `/admin.html`।

## খুব গুরুত্বপূর্ণ ফ্রি-হোস্টিং সীমাবদ্ধতা
Render-এর ফ্রি সার্ভিসে local disk স্থায়ী নয় এবং সার্ভিস idle হলে sleep করতে পারে। তাই শুধু এই ZIP দিয়ে production-এ ভিডিও ফাইল স্থায়ীভাবে রাখা যাবে না। Render free web service-এর সঙ্গে persistent disk সাধারণত free tier-এ পাওয়া যায় না। আপলোড করা ভিডিও স্থায়ী রাখতে আলাদা object storage (যেমন Supabase Storage/R2) এবং ভিডিও metadata-এর জন্য managed database লাগবে। প্রথমে পরীক্ষা করার জন্য এই starter ব্যবহার করুন; গুরুত্বপূর্ণ ভিডিও আপলোডের আগে স্থায়ী storage যুক্ত করুন।

## নিরাপত্তা
- `.env` বা পাসওয়ার্ড GitHub-এ প্রকাশ করবেন না।
- Admin password কাউকে দেবেন না।
- কেবল নিজের বা ব্যবহারের অনুমতি থাকা নিরাপদ ভিডিও প্রকাশ করুন।
- এটি starter project; বড় public service-এর আগে persistent storage, database, backups, moderation, HTTPS এবং monitoring যোগ করুন।
