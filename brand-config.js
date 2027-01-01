/**
 * Scrick — Centralized Brand & Live Broadcast Configuration
 * আপনার ব্র্যান্ডের নাম, লোগো, ওয়াটারমার্ক এবং নিজস্ব Firebase Realtime Database URL এখানে বদলাতে পারবেন।
 */
(function (root) {
  'use strict';

  root.SCRICK_BRAND = {
    name: 'Scrick',
    shortName: 'Scrick',
    liveTag: 'SCRICK LIVE',
    tagline: 'লাইভ ক্রিকেট ও ফুটবল স্কোরিং ও টিভি ব্রডকাস্ট স্টুডিও',
    logo: './brand-mark.png',
    wordmark: './brand-logo.png',
    defaultTheme: 'scrick_pro',
    primaryPink: '#E11D48',
    primaryBlue: '#1E40AF',
    accentCyan: '#1D4ED8',
    bgDark: '#18181B',
    /**
     * আপনার নিজস্ব ফ্রি Firebase Realtime Database URL নিচে বসান।
     * তৈরি করতে: https://console.firebase.google.com -> Realtime Database (Singapore asia-southeast1)
     * অ্যাপের সেটিংস / লাইভ স্টুডিও প্যানেল থেকেও এই URL পরিবর্তন করা যাবে।
     */
    syncDb: '',
    defaultSponsor: ''
  };
})(typeof window !== 'undefined' ? window : globalThis);
