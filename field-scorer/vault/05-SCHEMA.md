# Schema

## ইভেন্ট লগ (সত্যের উৎস)
match_id, seq, type (ball/wicket/extra/penalty/retire/innings-end/...), payload JSON, created_by (role), created_at
স্কোরকার্ড, টোটাল, ওভারলে — সব এই লগ থেকে derive; হাতে টোটাল বদলানোর পথ নেই।

## প্রিসেট প্যাক
tournament {name, logo, sponsor{...}}, teams[] {name, short, colors, logo}, players[] {pid, name, role, photo}
NPL প্যাক: ৩ টিম × ১৫ জন, ওয়েবসাইটের বর্তমান ছবি (প্রথম আপলোডের পুরনো ছবি নয়)।

## রুম
room_code (৮ সংখ্যা), token_hash, scorer_device, created_at, expires_at
কোড জানলেই লেখা যাবে না — লেখার জন্য স্কোরার টোকেন লাগবে; ক্যামেরা/ভিউয়ার read-only।
