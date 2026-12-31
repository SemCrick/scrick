# State Machine

## ম্যাচ
setup → toss → innings1-live ⇄ innings-break → innings2-live → done
done → super-over (টাই হলে, ঐচ্ছিক) → done
যেকোনো live অবস্থা থেকে: paused (বৃষ্টি/বিরতি) → আগের অবস্থায় ফেরত

## প্রতিটি বল
ইভেন্ট লগে append → ইঞ্জিন পুরো অবস্থা derive করে → UI + ওভারলে + সিঙ্ক
Undo/Edit = ইভেন্ট বদলে আবার derive; আলাদা করে টোটাল হাতে বদলানো যাবে না (desync-এর মূল কারণ)

## সিঙ্ক রোল
host-scorer (লেখার অধিকার) / camera (শুধু পড়ে + ওভারলে) / viewer (শুধু পড়ে)
স্কোরার অফলাইন হলে ইভেন্ট কিউতে জমে; অনলাইন হলে ক্রম অনুযায়ী পাঠায়। ক্যামেরা ফোন কখনো স্কোর বদলাতে পারে না।

## ক্যামেরা
off → preview → broadcast-view (কন্ট্রোল লুকানো) ; recording ও replay broadcast-এর ভিতরের সাব-স্টেট
