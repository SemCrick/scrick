# Stack

- Frontend: Vite + TypeScript, হালকা মডিউলার কোড (এক ফাইলের জট নয়), Canvas ওভারলে
- স্কোরিং ইঞ্জিন: pure TypeScript, UI থেকে আলাদা, unit test-সহ
- লোকাল স্টোরেজ: IndexedDB (localStorage-এর কোটা সমস্যা এড়াতে), ছবি কমপ্রেস করে
- সিঙ্ক ব্যাকএন্ড (প্রস্তাব, Boss-এর অনুমোদন লাগবে): নিজের Supabase — Realtime broadcast + Postgres-এ ইভেন্ট লগ + Storage-এ ছবি/লোগো; রুম টোকেন হ্যাশ করে রাখা, RLS চালু। বিকল্প Firebase, কিন্তু SemCrick-এর স্ট্যাকের সাথে Supabase মেলে।
- হোস্টিং: স্ট্যাটিক HTTPS (Cloudflare Pages / Vercel) — ক্যামেরার জন্য HTTPS বাধ্যতামূলক
- লাইভ: প্রথমে Ogh/Prism স্ক্রিন-ক্যাপচার পথ (ব্রাউজার থেকে সরাসরি RTMP হয় না); পরে SemCrick Android অ্যাপের RTMPS পথে মার্জের সুযোগ
- পাবলিক ডিপ্লয়ের আগে Boss-এর অনুমোদন + নাম/লিংক ঠিক করা বাধ্যতামূলক; OG ব্যানার 1200×630 লাইভ যাচাইসহ
