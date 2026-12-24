// Strategy lesson captions and menu metadata for bn, fa, ja, ko, ta, te, vi (4-Way only).
// Strict Persian (fa) rule: ONLY Persian Kaf (ک) and Yeh (ی), NEVER Arabic ك or ي.

import type { DemoStrategySeedId } from './demoLessonData';
import type { DemoLessonStepDict } from './demoLessonText';
import type { DemoStrategyMetaText } from './demoStrategyTextEn';

export type StrategyBatch3Lang = 'bn' | 'fa' | 'ja' | 'ko' | 'ta' | 'te' | 'vi';

export const DEMO_STRATEGY_TEXT_BATCH3: Record<
    StrategyBatch3Lang,
    Record<DemoStrategySeedId, DemoLessonStepDict>
> = {
    bn: {
        strat_safe_opening: {
            strat_safe_starts_stars: { title: 'নিরাপদ ঘরে থাকুন', text: 'স্টার্ট ও স্টার ঘর সব ঘুঁটিকে কাটা থেকে বাঁচায়। ঝুঁকিপূর্ণ চাল সেখানেই শেষ করুন।' },
            strat_safe_home_path: { title: 'রঙিন পথের আশ্রয়', text: 'নিজের রঙিন পথে (51–56) কোনো প্রতিপক্ষ আপনাকে কাটতে পারবে না।' },
            strat_open_deploy_fast: { title: '6 পড়লে দ্রুত বেরোন', text: 'শুরুর প্রতিটি 6 দিয়ে ঘুঁটি বের করুন। বেশি ঘুঁটি মানেই ভালো বিকল্প।' },
            strat_open_spread_vs_stack: { title: 'ছড়িয়ে দিন বা জোড়া গড়ুন', text: 'শিকারের জন্য ঘুঁটি ছড়ান, নইলে এক ঘরে নিরাপদ জোড়া ঢাল তৈরি করুন।' },
        },
        strat_two_dice_poora: {
            strat_dice_split_move: { title: 'দুটি ছক্কা বুঝে ভাগ করুন', text: 'দুটি ঘুঁটিতে ছক্কা ভাগ করে একটিকে এগোন ও অন্যটিকে ঝুঁকি থেকে সরান।' },
            strat_dice_double_tap_sprint: { title: 'ডাবল-ট্যাপ স্প্রিন্ট', text: 'ডাবল-ট্যাপে দুটি ছক্কা যোগ করে বিপদ পার হন বা স্টারে নামুন।' },
            strat_dice_poora_plan: { title: 'Poora-Total পরিকল্পনা', text: 'সম্ভব হলে Poora-Total দুটি ছক্কাই খেলতে বলে। আগে উভয় ক্রম দেখুন।' },
            strat_dice_poora_execute: { title: 'যোগফলে নিরাপদে ঢুকুন', text: 'মোট 4+2 দিয়ে ঘুঁটি কোনো ছক্কা নষ্ট না করে রঙিন পথে পৌঁছে যায়।' },
        },
        strat_captures_targets: {
            strat_cap_scan_first: { title: 'আগে কাটার সুযোগ দেখুন', text: 'নিরাপদ চালের আগে সব বাধ্যতামূলক ক্যাপচার দেখুন, নইলে জরিমানা হবে।' },
            strat_cap_pick_furthest: { title: 'সবচেয়ে এগিয়ে থাকা শত্রু কাটুন', text: 'একটি কাটা বাধ্যতামূলক হলে সবচেয়ে দূর এগিয়ে থাকা প্রতিপক্ষকে কাটুন।' },
            strat_cap_two_in_one: { title: 'এক চালে দুটি শিকার', text: 'দুটি আলাদা ক্যাপচার থাকলে ছক্কা সঠিক ভাগ করে দুটিই করতে হবে।' },
            strat_cap_local_shield: { title: 'লোকাল 2x ঢালের কথা ভাবুন', text: 'লোকাল / VS AI-তে প্রতিপক্ষ 2 বার Save Your Token দিয়ে কাটা আটকাতে পারে।' },
        },
        strat_defence_stacks: {
            strat_def_pair_shield: { title: 'জোড়া একক শত্রু ঠেকায়', text: 'এক ঘরে দুটি নিজের ঘুঁটি জোড়া ঢাল বানায়; একক শত্রু কাটতে পারে না।' },
            strat_def_avoid_three_stack: { title: '3-স্ট্যাক এড়িয়ে চলুন', text: '3 ঘুঁটিতে একটি অরক্ষিত থাকে; একক শত্রু সেটিকে বেসে পাঠাতে পারে।' },
            strat_def_four_stack_wall: { title: '4-স্ট্যাকের মজবুত দেয়াল', text: 'চার ঘুঁটি দুটি সুরক্ষিত জোড়া বানায়; তিন আক্রমণকারীও তা ভাঙতে পারে না।' },
            strat_def_contested_escape: { title: 'বিবাদের জোড়া ভাঙবেন না', text: 'শত্রু সাথে থাকলে দুটি ঘুঁটি একসাথে সরান, ভাঙলে একা ঘুঁটি হারাবে।' },
        },
        strat_leader_dethrone: {
            strat_lead_play_safe: { title: 'এগিয়ে? ঝুঁকি কমান', text: 'বড় ব্যবধানে থাকলে ঝুঁকি বাদ দিয়ে স্টার্ট, স্টার ও রঙিন পথে লুকান।' },
            strat_lead_heat_tier: { title: 'Heat লক্ষ্য করুন (58%+)', text: '58%+ (বা +15% লিডে 35%+) হলে Heat চালু হয় ও শত্রুরা আক্রমণ বাড়ায়।' },
            strat_lead_dethrone_tier: { title: 'Dethrone প্রস্তুতি (78%+)', text: '78%+ (বা +22% লিডে 55%+) হলে Dethrone শুরু হয় ও প্রতিটি প্রতিপক্ষ আলাদাভাবে আপনাকে তাড়া করে।' },
            strat_lead_strike_leader: { title: 'লিডারকে আঘাত করুন', text: 'পিছিয়ে থাকলে দূরের প্রতিপক্ষের আগে খোলা লিডারকে কাটুন। সবাই একা খেলে; কোনো দল নেই।' },
        },
        strat_penalty_purpose: {
            strat_pen_cost_check: { title: 'জরিমানার খরচ মাপুন', text: 'বাধ্যতামূলক কাটা বাদ দিলে ঘুঁটি বেসে ফেরে। সাধারণত কাটাই ভালো।' },
            strat_pen_warning_shield: { title: 'সতর্কবার্তা পড়ুন', text: 'শাস্তির আগে পপআপ সতর্ক করে। এগোনোর আগে সঠিক ছক্কা যাচাই করুন।' },
            strat_pen_when_forfeit: { title: 'বিরল কৌশলগত ত্যাগ', text: 'নতুন ঘুঁটি হারিয়ে ঘরের কাছের ঘুঁটি বাঁচলে তবেই জরিমানা মানুন।' },
        },
        strat_lucky7_wish: {
            strat_lucky7_setup: { title: 'Lucky 7 বাঁচিয়ে রাখুন', text: 'খোলা পথে ঘুঁটি না থাকলে ও বেসে 1+ থাকলে যোগফল 7 হয়ে যায় 6+6।' },
            strat_wish_plan_cooldown: { title: '4-রোল বিরতি আগে শুরু করুন', text: 'Lucky Wish বদলালে 4-রোল কুলডাউন চালু হয়। আগেই সংখ্যা ঠিক করুন।' },
            strat_wish_timing_ready: { title: 'বড় মুহূর্তে জমিয়ে রাখুন', text: 'ম্যাচে একবার Lucky Wish মেলে: বড় ক্যাপচার বা 56-তে রাখুন।' },
        },
        strat_endgame_gul: {
            strat_end_fourth_guard: { title: '4র্থ ঘুঁটি রক্ষা করুন', text: 'স্টার ঘর ও সঠিক ডাবল-ট্যাপ পরিকল্পনায় শেষ ঘুঁটি নিরাপদে নিন।' },
            strat_end_gul_vs_pass: { title: 'Gul or Pass পছন্দ', text: 'GUL একক ঘুঁটিকে 56-তে নিয়ে বোনাস দেয়; PASS পথে নিরাপদ রাখে।' },
            strat_end_win_skips_gul: { title: 'জয়ে পপআপ এড়িয়ে যায়', text: '4র্থ ঘুঁটি ঠিক 56-তে পৌঁছালে প্রশ্ন ছাড়াই সরাসরি জিতে যাবেন।' },
        },
        strat_timer_guide_t20: {
            strat_timer_pause_tip: { title: 'টাইমারের খেয়াল রাখুন', text: '60s/90s/120s ঘড়িতে আগে কাটা ও রক্ষা দেখুন যাতে অটো-PASS না হয়।' },
            strat_common_mistakes: { title: 'সাধারণ ভুল এড়ান', text: '3-স্ট্যাক, জোড়া ভাঙা, Poora-Total ও লিডারকে ভুলে যাবেন না।' },
            strat_quick_decision: { title: 'দ্রুত সিদ্ধান্ত তালিকা', text: '1) ক্যাপচার। 2) লিডার ও জোড়া। 3) Poora-Total। 4) ফিনিশ।' },
            strat_think_t20: { title: 'টেস্ট নয়, T20 ভাবুন', text: '4-Way (লাল→সবুজ→হলুদ→সায়ান, লক্ষ্য 56)-এ দ্রুত গতিই জেতার চাবি।' },
        },
    },

    fa: {
        strat_safe_opening: {
            strat_safe_starts_stars: { title: 'روی خانه‌های امن بایستید', text: 'خانه‌های شروع و ستاره همه مهره‌ها را از خوردن حفظ می‌کنند.' },
            strat_safe_home_path: { title: 'پناهگاه مسیر رنگی', text: 'در مسیر رنگی خود (51–56) هیچ رقیبی نمی‌تواند شما را بزند.' },
            strat_open_deploy_fast: { title: 'با 6 سریع خارج شوید', text: 'هر 6 اولیه را برای خروج مهره بزنید؛ مهره بیشتر یعنی گزینه بیشتر.' },
            strat_open_spread_vs_stack: { title: 'پخش کنید یا جفت بسازید', text: 'برای شکار مهره‌ها را پخش کنید یا با دو مهره سپر جفت امن بسازید.' },
        },
        strat_two_dice_poora: {
            strat_dice_split_move: { title: 'دو تاس را هوشمند تقسیم کنید', text: 'تاس‌ها را بین دو مهره تقسیم کنید تا یکی جلو برود و یکی امن شود.' },
            strat_dice_double_tap_sprint: { title: 'دویدن با دوبار لمس', text: 'برای جمع دو تاس دوبار لمس کنید تا از خطر بپرید یا روی ستاره بنشینید.' },
            strat_dice_poora_plan: { title: 'برنامه‌ریزی Poora-Total', text: 'Poora-Total مصرف هر دو تاس را می‌خواهد. قبل از حرکت ترتیب را بسنجید.' },
            strat_dice_poora_execute: { title: 'ورود امن با جمع دو تاس', text: 'جمع 4+2 این مهره را بدون هدر رفتن هیچ تاسی وارد مسیر رنگی می‌کند.' },
        },
        strat_captures_targets: {
            strat_cap_scan_first: { title: 'اول زدن‌ها را بررسی کنید', text: 'پیش از حرکت امن همه زدن‌های اجباری را ببینید تا جریمه نشوید.' },
            strat_cap_pick_furthest: { title: 'رقیب جلوتر را بزنید', text: 'اگر یک زدن اجباری است، جلوترین رقیب را بزنید تا پیشرفت بیشتری پاک شود.' },
            strat_cap_two_in_one: { title: 'دو زدن در یک نوبت', text: 'اگر دو زدن جدا ممکن باشد، باید با تقسیم درست هر دو را انجام دهید.' },
            strat_cap_local_shield: { title: 'سپر محلی 2x را در نظر بگیرید', text: 'در محلی / مقابل AI رقیب تا 2 بار با Save Your Token ضربه را می‌بندد.' },
        },
        strat_defence_stacks: {
            strat_def_pair_shield: { title: 'جفت مانع تک‌مهاجم می‌شود', text: 'دو مهره خودی سپر جفت می‌سازند و یک رقیب تنها نمی‌تواند آن را بزند.' },
            strat_def_avoid_three_stack: { title: 'از دسته 3 تایی بپرهیزید', text: 'در دسته 3 تایی یک مهره بی‌دفاع می‌ماند و یک رقیب آن را می‌زند.' },
            strat_def_four_stack_wall: { title: 'دیوار محکم 4 تایی', text: 'چهار مهره دو جفت امن می‌سازند؛ حتی سه مهاجم هم نمی‌توانند بشکنند.' },
            strat_def_contested_escape: { title: 'جفت درگیر را نشکنید', text: 'اگر رقیب روی جفت است، هر دو را با هم ببرید تا مهره تنها نسوزد.' },
        },
        strat_leader_dethrone: {
            strat_lead_play_safe: { title: 'پیشتازید؟ ریسک را کم کنید', text: 'با برتری زیاد ریسک نکنید و مهره‌ها را در ستاره و مسیر رنگی امن کنید.' },
            strat_lead_heat_tier: { title: 'مراقب Heat باشید (58%+)', text: 'در 58%+ (یا 35%+ با برتری 15%+) Heat فعال می‌شود و رقبا حمله می‌کنند.' },
            strat_lead_dethrone_tier: { title: 'آماده Dethrone شوید (78%+)', text: 'در 78%+ (یا 55%+ با برتری 22%+) هر رقیب به‌طور مستقل دنبال مهار شماست.' },
            strat_lead_strike_leader: { title: 'پیشتاز را هدف بگیرید', text: 'وقتی عقب هستید، پیش از رقبای دور، مهره باز پیشتاز را بزنید. همه انفرادی بازی می‌کنند؛ تیمی وجود ندارد.' },
        },
        strat_penalty_purpose: {
            strat_pen_cost_check: { title: 'هزینه جریمه را بسنجید', text: 'رد کردن زدن اجباری مهره را به خانه می‌فرستد؛ زدن معمولا بهتر است.' },
            strat_pen_warning_shield: { title: 'هشدار را دقیق بخوانید', text: 'پیش از جریمه هشدار باز می‌شود. تاس اجباری را دوباره بررسی کنید.' },
            strat_pen_when_forfeit: { title: 'فداکاری تاکتیکی نادر', text: 'فقط اگر از دست دادن مهره تازه مهره نزدیک خانه را نجات دهد جریمه را بپذیرید.' },
        },
        strat_lucky7_wish: {
            strat_lucky7_setup: { title: 'فرصت Lucky 7 را نگه دارید', text: 'بدون مهره در مسیر باز و با 1+ در خانه، جمع 7 خودکار 6+6 می‌شود.' },
            strat_wish_plan_cooldown: { title: 'انتظار 4 نوبتی را زود شروع کنید', text: 'تنظیم یا تغییر Lucky Wish انتظار 4 تاس دارد؛ زودتر انتخاب کنید.' },
            strat_wish_timing_ready: { title: 'برای لحظه حساس نگه دارید', text: 'در هر بازی یک Lucky Wish دارید؛ برای ضربه مهم یا خانه 56 بگذارید.' },
        },
        strat_endgame_gul: {
            strat_end_fourth_guard: { title: 'از مهره چهارم محافظت کنید', text: 'با ستاره‌ها و برنامه‌ریزی دقیق دوبار لمس، مهره آخر را امن برسانید.' },
            strat_end_gul_vs_pass: { title: 'انتخاب Gul or Pass', text: 'GUL تک‌مهره را با نوبت اضافه وارد 56 می‌کند؛ PASS آن را امن نگه می‌دارد.' },
            strat_end_win_skips_gul: { title: 'پیروزی مستقیم بدون پیام', text: 'وقتی مهره چهارم دقیق به 56 برسد پیام رد می‌شود و فورا می‌برید.' },
        },
        strat_timer_guide_t20: {
            strat_timer_pause_tip: { title: 'زمان‌سنج را مدیریت کنید', text: 'با 60s/90s/120s اول زدن و امنیت را ببینید تا پاس خودکار نشود.' },
            strat_common_mistakes: { title: 'اشتباهات رایج را کنار بگذارید', text: 'دسته 3 تایی، شکستن جفت درگیر، فراموشی Poora-Total و پیشتاز را ترک کنید.' },
            strat_quick_decision: { title: 'چک‌لیست تصمیم سریع', text: '1) زدن اجباری. 2) دفاع و جفت. 3) Poora-Total. 4) ورود به خانه.' },
            strat_think_t20: { title: 'T20 فکر کنید نه تست', text: 'در 4-Way (قرمز←سبز←زرد←فیروزه‌ای، هدف 56) سرعت بالا پیروزی می‌آورد.' },
        },
    },

    ja: {
        strat_safe_opening: {
            strat_safe_starts_stars: { title: '安全マスを活用', text: 'スタートと星マスは捕獲を防ぎます。危険時はそこに止まりましょう。' },
            strat_safe_home_path: { title: '色付きレーンの安全', text: '自分のレーン(51–56)は誰にも捕まらない最も安全な場所です。' },
            strat_open_deploy_fast: { title: '6が出たらすぐ出撃', text: '序盤の6はすぐ出撃へ。駒が多いほど選択肢と防御が増えます。' },
            strat_open_spread_vs_stack: { title: '散らすかペアを守るか', text: '攻撃なら分散、守りなら2駒を重ねてペアの盾を作りましょう。' },
        },
        strat_two_dice_poora: {
            strat_dice_split_move: { title: '2つのサイコロを分ける', text: '2駒に分けて片方を進め、もう片方を危険から逃がしましょう。' },
            strat_dice_double_tap_sprint: { title: 'ダブルタップで急進', text: 'ダブルタップで目を合計し、危険を一気に越え星へ着地します。' },
            strat_dice_poora_plan: { title: 'Poora-Total を計画', text: 'Poora-Total は可能なら両方の目を使用。先に順番を確認しましょう。' },
            strat_dice_poora_execute: { title: '合計で安全レーンへ', text: '4+2の合計で目を無駄にせず色付きレーンへ安全に入れます。' },
        },
        strat_captures_targets: {
            strat_cap_scan_first: { title: '先に捕獲を確認', text: '安全な手の前に必ず捕獲を確認。見逃すとペナルティになります。' },
            strat_cap_pick_furthest: { title: '最も進んだ相手を捕獲', text: '1回の捕獲が必須なら、一番進んでいる敵の駒を狙いましょう。' },
            strat_cap_two_in_one: { title: '1ターンで2連続捕獲', text: '別々の目で2体取れるなら両方必須。順番を正しく分けましょう。' },
            strat_cap_local_shield: { title: 'ローカル2x盾を警戒', text: 'ローカル/VS AIでは相手が2回 Save Your Token で防げます。' },
        },
        strat_defence_stacks: {
            strat_def_pair_shield: { title: 'ペアは単独攻撃を防ぐ', text: '味方2駒で盾になり、敵1駒の単独攻撃では捕獲されません。' },
            strat_def_avoid_three_stack: { title: '3駒スタックは避ける', text: '3駒だと1駒が無防備になり、敵1駒に基地へ戻されます。' },
            strat_def_four_stack_wall: { title: '4駒の鉄壁を守る', text: '4駒は2つのペアです。敵3駒でもまとめて突破できません。' },
            strat_def_contested_escape: { title: '競合ペアは崩さない', text: '敵と同マスなら両方一緒に移動。分けると孤立駒を失います。' },
        },
        strat_leader_dethrone: {
            strat_lead_play_safe: { title: '首位なら守りを重視', text: 'リード時は無謀な攻撃を避け、星やペア、レーンに守りましょう。' },
            strat_lead_heat_tier: { title: 'Heat を意識 (58%+)', text: '58%+(+15%差なら35%+)で Heat 発動。狙われやすくなります。' },
            strat_lead_dethrone_tier: { title: 'Dethrone に注意 (78%+)', text: '78%+(+22%差なら55%+)で発動し各ライバルが個別にあなたを狙います。' },
            strat_lead_strike_leader: { title: '首位を狙え', text: '追う立場なら遠い敵より露出した首位を先に狙います。全員ソロ戦で、チームはありません。' },
        },
        strat_penalty_purpose: {
            strat_pen_cost_check: { title: 'ペナルティの損得', text: '必須捕獲を飛ばすと違反駒が戻されます。通常は取る方が有利です。' },
            strat_pen_warning_shield: { title: '警告表示をよく読む', text: '罰則前に警告が出ます。どの目が必須か再確認しましょう。' },
            strat_pen_when_forfeit: { title: 'まれな戦略的放棄', text: '新しい駒の犠牲でゴール寸前の駒を守れる時だけ検討します。' },
        },
        strat_lucky7_wish: {
            strat_lucky7_setup: { title: 'Lucky 7 を狙う', text: '外周に駒がなく基地に1+体なら、合計7が6+6に変換されます。' },
            strat_wish_plan_cooldown: { title: '4回待機を早めに開始', text: 'Lucky Wish 設定・変更は4投の待機開始。早めに決めましょう。' },
            strat_wish_timing_ready: { title: 'ここぞの場面で使う', text: '1試合1回の Lucky Wish。重要な捕獲や56ゴールに残します。' },
        },
        strat_endgame_gul: {
            strat_end_fourth_guard: { title: '4体目を守り抜く', text: '星マスと正確なダブルタップで最後の駒を安全に運びます。' },
            strat_end_gul_vs_pass: { title: 'Gul or Pass の選択', text: 'GULは単独駒を56へ入れボーナス。PASSはレーンで安全維持。' },
            strat_end_win_skips_gul: { title: '勝利時は確認なし', text: '4体目がぴったり56に入ると確認を省いて即勝利になります。' },
        },
        strat_timer_guide_t20: {
            strat_timer_pause_tip: { title: '制限時間を管理', text: '60/90/120秒時は捕獲と守りを先に決め自動PASSを防ぎます。' },
            strat_common_mistakes: { title: 'よくあるミスを回避', text: '3駒化、競合ペア分割、Poora-Total や首位の見落としに注意。' },
            strat_quick_decision: { title: '素早い判断リスト', text: '1)捕獲 2)守りとペア 3)Poora-Total 4)ゴールへ急進。' },
            strat_think_t20: { title: 'Test でなく T20 思考', text: '4-Way(赤→緑→黄→青緑・ゴール56)は速さが勝利の鍵です。' },
        },
    },

    ko: {
        strat_safe_opening: {
            strat_safe_starts_stars: { title: '안전 칸에 멈추세요', text: '출발·별 칸은 잡힘을 막습니다. 위험하면 그곳에 멈추세요.' },
            strat_safe_home_path: { title: '색깔 길의 피난처', text: '자기 색깔 길(51–56)에서는 아무도 잡을 수 없습니다.' },
            strat_open_deploy_fast: { title: '6이 나오면 즉시 출발', text: '초반 6은 바로 출격하세요. 말이 많을수록 선택지가 늘어납니다.' },
            strat_open_spread_vs_stack: { title: '분산 또는 쌍 방패', text: '공격은 분산하고, 수비는 두 말을 겹쳐 쌍으로 보호하세요.' },
        },
        strat_two_dice_poora: {
            strat_dice_split_move: { title: '두 주사위를 현명하게 배분', text: '한 주사위는 전진에, 다른 하나는 위험 회피에 나눠 쓰세요.' },
            strat_dice_double_tap_sprint: { title: '더블탭 질주', text: '더블탭으로 주사위를 합쳐 위험을 넘고 별 칸에 안착하세요.' },
            strat_dice_poora_plan: { title: 'Poora-Total 계획하기', text: '가능하면 두 주사위를 모두 써야 합니다. 순서를 먼저 보세요.' },
            strat_dice_poora_execute: { title: '합계로 안전하게 진입', text: '4+2 합계로 주사위 낭비 없이 색깔 길에 들어갑니다.' },
        },
        strat_captures_targets: {
            strat_cap_scan_first: { title: '잡기부터 먼저 확인', text: '안전 이동 전 필수 잡기를 확인하세요. 놓치면 벌칙이 붙습니다.' },
            strat_cap_pick_furthest: { title: '가장 앞선 상대 공략', text: '한 번 잡기가 필수라면 가장 멀리 간 상대를 먼저 잡으세요.' },
            strat_cap_two_in_one: { title: '한 턴에 두 번 잡기', text: '두 개의 개별 잡기가 가능하면 모두 수행해야 합니다.' },
            strat_cap_local_shield: { title: '로컬 2x 방패 주의', text: '로컬/VS AI에서는 Save Your Token으로 2회 막을 수 있습니다.' },
        },
        strat_defence_stacks: {
            strat_def_pair_shield: { title: '쌍은 단일 공격 차단', text: '아군 2개가 방패를 이뤄 적 1개가 잡을 수 없습니다.' },
            strat_def_avoid_three_stack: { title: '3개 쌓기는 피하세요', text: '3개 중 1개가 무방비로 남아 적 1개가 되돌려 보냅니다.' },
            strat_def_four_stack_wall: { title: '4개 철벽 방어', text: '4개는 두 쌍 방패라 적 3개가 합쳐도 뚫지 못합니다.' },
            strat_def_contested_escape: { title: '경합 쌍은 쪼개지 마세요', text: '적이 같은 칸이면 둘 다 이동하세요. 쪼개면 남은 말을 잃습니다.' },
        },
        strat_leader_dethrone: {
            strat_lead_play_safe: { title: '선두라면 안전 우선', text: '크게 앞서면 무리하지 말고 별·쌍·색깔 길에 숨기세요.' },
            strat_lead_heat_tier: { title: 'Heat 경계 (58%+)', text: '58%+(+15% 차이 시 35%+)에서 Heat 발동, 집중 견제됩니다.' },
            strat_lead_dethrone_tier: { title: 'Dethrone 대비 (78%+)', text: '78%+(+22% 차이 시 55%+)에서 각 상대가 독립적으로 노립니다.' },
            strat_lead_strike_leader: { title: '선두를 공략하세요', text: '뒤처질 땐 먼 적보다 노출된 선두 말을 먼저 잡으세요. 모두 개인전이며 팀은 없습니다.' },
        },
        strat_penalty_purpose: {
            strat_pen_cost_check: { title: '벌칙 비용 계산', text: '필수 잡기를 넘기면 말이 기지로 갑니다. 보통 잡기가 유리합니다.' },
            strat_pen_warning_shield: { title: '경고 팝업을 확인', text: '벌칙 전 경고가 뜹니다. 어느 주사위가 필수인지 다시 보세요.' },
            strat_pen_when_forfeit: { title: '드문 전략적 포기', text: '새 말을 잃어 결승 직전 말을 지킬 때만 벌칙을 감수하세요.' },
        },
        strat_lucky7_wish: {
            strat_lucky7_setup: { title: 'Lucky 7 기회 유지', text: '바깥 트랙에 말이 없고 기지에 1+면 합 7이 6+6이 됩니다.' },
            strat_wish_plan_cooldown: { title: '4회 대기 미리 시작', text: 'Lucky Wish 설정·변경 시 4회 대기 발생. 미리 정하세요.' },
            strat_wish_timing_ready: { title: '결정적 순간에 사용', text: '경기당 1회! 중요한 잡기나 56 진입에 아껴 두세요.' },
        },
        strat_endgame_gul: {
            strat_end_fourth_guard: { title: '마지막 4번째 말 보호', text: '별 칸과 정확한 더블탭으로 마지막 말을 안전히 마무리하세요.' },
            strat_end_gul_vs_pass: { title: 'Gul or Pass 선택', text: 'GUL은 단독 말을 56에 넣어 보너스, PASS는 안전하게 유지합니다.' },
            strat_end_win_skips_gul: { title: '우승 시 팝업 생략', text: '4번째 말이 정확히 56에 닿으면 즉시 승리합니다.' },
        },
        strat_timer_guide_t20: {
            strat_timer_pause_tip: { title: '턴 시계를 지키세요', text: '60/90/120초 시계에선 잡기와 방어부터 골라 자동 PASS 방지.' },
            strat_common_mistakes: { title: '흔한 실수 피하기', text: '3개 쌓기, 경합 쌍 분할, Poora-Total 및 선두 방치를 조심.' },
            strat_quick_decision: { title: '빠른 판단 순서', text: '1)잡기 2)방어와 쌍 3)Poora-Total 4)질주·진입.' },
            strat_think_t20: { title: 'Test가 아닌 T20으로', text: '4-Way(빨→초→노→시안, 목표 56)는 빠른 템포가 승리 열쇠!' },
        },
    },

    ta: {
        strat_safe_opening: {
            strat_safe_starts_stars: { title: 'பாதுகாப்பு கட்டங்களைப் பயன்படுத்து', text: 'தொடக்கம், நட்சத்திர கட்டங்கள் காய்களைக் காக்கும். ஆபத்தான நகர்வை அங்கே முடி.' },
            strat_safe_home_path: { title: 'வண்ணப் பாதை பாதுகாப்பு', text: 'உன் வண்ணப் பாதையில் (51–56) எதிரி யாரும் உன்னை வெட்ட முடியாது.' },
            strat_open_deploy_fast: { title: '6 வந்தால் உடனே வெளியேறு', text: 'தொடக்க 6-களில் புதிய காயை எடு. அதிக காய்கள் தடுப்பும் போனஸும் தரும்.' },
            strat_open_spread_vs_stack: { title: 'பிரித்து வை அல்லது ஜோடி கட்டு', text: 'வேட்டைக்குப் பிரித்து வை; அல்லது ஜோடி கேடயமாகப் பாதுகாத்து வை.' },
        },
        strat_two_dice_poora: {
            strat_dice_split_move: { title: 'இரு பகடைகளையும் பிரித்திடு', text: 'ஒன்றால் முன்னேறு, மற்றொன்றால் ஆபத்தில் இருக்கும் காயைக் காப்பாற்று.' },
            strat_dice_double_tap_sprint: { title: 'இரட்டை தட்டு ஓட்டம்', text: 'இரட்டை தட்டி பகடைகளைக் கூட்டி ஆபத்தைத் தாண்டி நட்சத்திரத்தில் இறங்கு.' },
            strat_dice_poora_plan: { title: 'Poora-Total திட்டம்', text: 'முடிந்தால் இரு பகடைகளையும் ஆட Poora-Total கட்டாயம். வரிசையைச் சரிபார்.' },
            strat_dice_poora_execute: { title: 'கூட்டுத் தொகையில் பாதுகாப்பு', text: '4+2 கூட்டு எந்தப் பகடையும் வீணாகாமல் வண்ணப் பாதைக்குள் கொண்டு செல்லும்.' },
        },
        strat_captures_targets: {
            strat_cap_scan_first: { title: 'முதலில் வெட்டுவதை பார்', text: 'பாதுகாப்பு ஆட்டத்திற்கு முன் கட்டாய வெட்டுகளைப் பார்; தவறினால் அபராதம்.' },
            strat_cap_pick_furthest: { title: 'முன்னால் உள்ள எதிரியை வெட்டு', text: 'ஒரு வெட்டு கட்டாயமானால் அதிகம் முன்னேறிய எதிரியைத் தாக்கு.' },
            strat_cap_two_in_one: { title: 'ஒரு முறையில் இரு வெட்டு', text: 'இரு தனி வெட்டுகள் இருந்தால் பகடைகளைப் பிரித்து இரண்டையும் ஆட வேண்டும்.' },
            strat_cap_local_shield: { title: 'உள்ளூர் 2x கேடயம் கவனம்', text: 'உள்ளூர் / VS AI-யில் எதிரி 2 முறை Save Your Token மூலம் தடுக்கலாம்.' },
        },
        strat_defence_stacks: {
            strat_def_pair_shield: { title: 'ஜோடி தனி எதிரியைத் தடுக்கும்', text: 'இரு சொந்தக் காய்கள் ஜோடி கேடயம். தனி எதிரியால் வெட்ட முடியாது.' },
            strat_def_avoid_three_stack: { title: '3 அடுக்கைத் தவிர்த்திடு', text: '3 அடுக்கில் ஒரு காய் பாதுகாப்பின்றி இருக்கும்; தனி எதிரி வெட்டும்.' },
            strat_def_four_stack_wall: { title: '4 அடுக்கு உறுதியான சுவர்', text: 'நான்கு காய்கள் இரு ஜோடிகள். மூன்று எதிரிகள் சேர்ந்தும் உடைக்க முடியாது.' },
            strat_def_contested_escape: { title: 'எதிரி இருக்கும் ஜோடியைப் பிரிக்காதே', text: 'எதிரி மேல் இருந்தால் இரண்டையும் சேர்த்து நகர்த்து; பிரித்தால் ஒன்று போகும்.' },
        },
        strat_leader_dethrone: {
            strat_lead_play_safe: { title: 'முன்னணியா? அபாயம் குறை', text: 'பெரிய முன்னிலையில் ஆபத்து வேண்டாம்; நட்சத்திரம், ஜோடி, பாதையில் மறை.' },
            strat_lead_heat_tier: { title: 'Heat கவனம் (58%+)', text: '58%+ (அல்லது +15% முன்னிலை 35%+) Heat தொடங்கி எதிரிகள் குறிவைப்பர்.' },
            strat_lead_dethrone_tier: { title: 'Dethrone தயார் (78%+)', text: '78%+ (அல்லது +22% முன்னிலை 55%+) ஒவ்வொரு எதிரியும் தனித்தனியாக உன்னைத் துரத்துவர்.' },
            strat_lead_strike_leader: { title: 'முன்னணியைத் தாக்கு', text: 'பின்தங்கியிருந்தால் தூர எதிரியை விட திறந்த முன்னணியை வெட்டு. எல்லோரும் தனியாக ஆடுகிறார்கள்; அணிகள் இல்லை.' },
        },
        strat_penalty_purpose: {
            strat_pen_cost_check: { title: 'அபராத இழப்பை மதிப்பிடு', text: 'கட்டாய வெட்டைத் தவிர்த்தால் காய் அடித்தளத்திற்குத் திரும்பும்.' },
            strat_pen_warning_shield: { title: 'எச்சரிக்கையைப் படி', text: 'இழப்புக்கு முன் எச்சரிக்கை வரும். கட்டாயப் பகடையை மீண்டும் சரிபார்.' },
            strat_pen_when_forfeit: { title: 'அரிய உத்தித் தியாகம்', text: 'புதிய காயை விட்டு வீடு நெருங்கிய காயைக் காக்கும்போது மட்டும் ஏற்பது.' },
        },
        strat_lucky7_wish: {
            strat_lucky7_setup: { title: 'Lucky 7 வாய்ப்பைக் காத்திடு', text: 'திறந்த பாதையில் காயின்றி அடித்தளத்தில் 1+ இருந்தால் 7 என்பது 6+6 ஆகும்.' },
            strat_wish_plan_cooldown: { title: '4 உருட்டு காத்திருப்பை முன்கூட்டி தொடங்கு', text: 'Lucky Wish மாற்ற 4 உருட்டுகள் காத்திருப்பு. முன்கூட்டியே முடிவு செய்.' },
            strat_wish_timing_ready: { title: 'முக்கிய தருணத்தில் பயன்படுத்து', text: 'ஆட்டத்தில் ஒருமுறை Lucky Wish: முக்கிய வெட்டு அல்லது 56-க்கு வை.' },
        },
        strat_endgame_gul: {
            strat_end_fourth_guard: { title: '4வது காயைக் காத்திடு', text: 'நட்சத்திர கட்டம் மற்றும் சரியான இரட்டை தட்டு மூலம் பாதுகாப்பாக முடி.' },
            strat_end_gul_vs_pass: { title: 'Gul or Pass தேர்வு', text: 'GUL தனி காயை 56-ல் சேர்த்து போனஸ் தரும்; PASS பாதையில் காக்கும்.' },
            strat_end_win_skips_gul: { title: 'வெற்றியில் கேள்வி இல்லை', text: '4வது காய் துல்லியமாக 56 அடைந்தால் உடனே வெற்றி அறிவிக்கப்படும்.' },
        },
        strat_timer_guide_t20: {
            strat_timer_pause_tip: { title: 'நேரக் கடிகாரத்தை கவனி', text: '60s/90s/120s-ல் ஆட்டோ PASS தவிர்க்க முதலில் வெட்டு, பாதுகாப்பு பார்.' },
            strat_common_mistakes: { title: 'பொதுத் தவறுகளைத் தவிர்க்கவும்', text: '3 அடுக்கு, ஜோடி பிரிவு, Poora-Total, முன்னணி மறப்பைத் தவிர்க்கவும்.' },
            strat_quick_decision: { title: 'விரைவு முடிவுப் பட்டியல்', text: '1) வெட்டுகள். 2) பாதுகாப்பு & ஜோடி. 3) Poora-Total. 4) முடிவு ஓட்டம்.' },
            strat_think_t20: { title: 'Test அல்ல, T20 போல் ஆடு', text: '4-Way (சிவப்பு→பச்சை→மஞ்சள்→சியான், இலக்கு 56) வேக ஆட்டமே வெல்லும்.' },
        },
    },

    te: {
        strat_safe_opening: {
            strat_safe_starts_stars: { title: 'సురక్షిత గదులు వాడండి', text: 'ప్రారంభ, నక్షత్ర గదులు కాయలను రక్షిస్తాయి. ప్రమాద ఆటను అక్కడే ముగించండి.' },
            strat_safe_home_path: { title: 'రంగుల మార్గం భద్రత', text: 'మీ రంగుల మార్గంలో (51–56) ఏ ప్రత్యర్థీ మిమ్మల్ని కొట్టలేడు.' },
            strat_open_deploy_fast: { title: '6 రాగానే వెంటనే బయటకు', text: 'మొదటి 6లతో కొత్త కాయలు దించండి. ఎక్కువ కాయలు అడ్డు, బోనస్ ఇస్తాయి.' },
            strat_open_spread_vs_stack: { title: 'విస్తరించండి లేదా జత కట్టండి', text: 'వేట కోసం విస్తరించండి లేదా ఒకే గదిలో సురక్షిత జత రక్షణ కట్టండి.' },
        },
        strat_two_dice_poora: {
            strat_dice_split_move: { title: 'రెండు పాచికలు పంచండి', text: 'ఒకటి ముందుకు నడిపేందుకు, మరొకటి ప్రమాదం తప్పించేందుకు పంచండి.' },
            strat_dice_double_tap_sprint: { title: 'డబుల్-ట్యాప్ పరుగు', text: 'డబుల్-ట్యాప్‌తో పాచికలు కలిపి ప్రమాదం దాటి నక్షత్రంపై దిగండి.' },
            strat_dice_poora_plan: { title: 'Poora-Total ప్రణాళిక', text: 'సాధ్యమైతే రెండూ వాడాలని Poora-Total చెబుతుంది. ముందుగా క్రమం చూడండి.' },
            strat_dice_poora_execute: { title: 'మొత్తంతో భద్రంగా ప్రవేశం', text: '4+2 మొత్తం పాచిక వృథా కాకుండా రంగుల మార్గంలోకి తీసుకెళ్తుంది.' },
        },
        strat_captures_targets: {
            strat_cap_scan_first: { title: 'ముందు కొట్టే అవకాశాలు చూడండి', text: 'సురక్షిత ఆటకు ముందు తప్పనిసరి క్యాప్చర్లు చూడండి; లేకపోతే జరిమానా.' },
            strat_cap_pick_furthest: { title: 'ముందున్న ప్రత్యర్థిని కొట్టండి', text: 'ఒకటే క్యాప్చర్ తప్పనిసరైతే అత్యధిక దూరం వెళ్లిన ప్రత్యర్థిని కొట్టండి.' },
            strat_cap_two_in_one: { title: 'ఒకే వంతులో రెండు వేటలు', text: 'రెండు వేరు క్యాప్చర్లు ఉంటే పాచికలు సరిగ్గా పంచి రెండూ కొట్టాలి.' },
            strat_cap_local_shield: { title: 'లోకల్ 2x కవచం గమనించండి', text: 'లోకల్ / VS AI లో ప్రత్యర్థి 2 సార్లు Save Your Token తో ఆపవచ్చు.' },
        },
        strat_defence_stacks: {
            strat_def_pair_shield: { title: 'జత ఒక్కరిని ఆపుతుంది', text: 'రెండు సొంత కాయలు జత కవచం; ఒంటరి శత్రువు కొట్టలేడు.' },
            strat_def_avoid_three_stack: { title: '3-స్టాక్‌ను నివారించండి', text: '3-స్టాక్‌లో ఒక కాయ అసురక్షితం! ఒంటరి శత్రువు బేస్‌కు పంపగలడు.' },
            strat_def_four_stack_wall: { title: '4-స్టాక్ గట్టి గోడ', text: 'నాలుగు కాయలు రెండు జతలు. ముగ్గురు దాడి చేసినా కూల్చలేరు.' },
            strat_def_contested_escape: { title: 'పోటీ జతను విడదీయకండి', text: 'శత్రువు మీపై ఉంటే రెండూ కలిపి కదపండి; విడదీస్తే ఒంటరిది పోతుంది.' },
        },
        strat_leader_dethrone: {
            strat_lead_play_safe: { title: 'ముందంజలో ఉంటే భద్రం', text: 'పెద్ద ఆధిక్యంలో రిస్క్ మాని నక్షత్రం, జత, రంగుల మార్గంలో దాచండి.' },
            strat_lead_heat_tier: { title: 'Heat గమనించండి (58%+)', text: '58%+ (లేదా +15% ఆధిక్యంలో 35%+) వద్ద Heat మొదలై శత్రువులు తాకిడి చేస్తారు.' },
            strat_lead_dethrone_tier: { title: 'Dethrone సిద్ధం (78%+)', text: '78%+ (లేదా +22% ఆధిక్యంలో 55%+) వద్ద ప్రతి ప్రత్యర్థి స్వతంత్రంగా మిమ్మల్ని వెంటాడతాడు.' },
            strat_lead_strike_leader: { title: 'లీడర్‌ను తాకండి', text: 'వెనుకబడితే దూర శత్రువు కన్నా బయట ఉన్న లీడర్‌ను కొట్టండి. అందరూ ఒంటరిగా ఆడతారు; జట్లు లేవు.' },
        },
        strat_penalty_purpose: {
            strat_pen_cost_check: { title: 'జరిమానా నష్టం లెక్కించండి', text: 'తప్పనిసరి వేట వదిలితే కాయ బేస్‌కు పోతుంది. కొట్టడమే మెరుగు.' },
            strat_pen_warning_shield: { title: 'హెచ్చరిక పాపప్ చదవండి', text: 'నష్టానికి ముందు హెచ్చరిక వస్తుంది. సరైన పాచికను మళ్లీ చూడండి.' },
            strat_pen_when_forfeit: { title: 'అరుదైన వ్యూహాత్మక త్యాగం', text: 'కొత్త కాయ పోయినా ఇంటి దగ్గరి కాయ బతికితేనే జరిమానా ఒప్పుకోండి.' },
        },
        strat_lucky7_wish: {
            strat_lucky7_setup: { title: 'Lucky 7 అవకాశం కాపాడండి', text: 'తెరిచిన మార్గంలో కాయ లేక బేస్‌లో 1+ ఉంటే మొత్తం 7 వెంటనే 6+6 అవుతుంది.' },
            strat_wish_plan_cooldown: { title: '4-రోల్ కూల్‌డౌన్ ముందే మొదలుపెట్టండి', text: 'Lucky Wish మార్చితే 4-రోల్ ఆటంకం వస్తుంది. ముందే నిర్ణయించండి.' },
            strat_wish_timing_ready: { title: 'కీలక క్షణానికి దాచండి', text: 'ఆటలో ఒకే Lucky Wish: పెద్ద క్యాప్చర్ లేదా 56 కోసం వాడండి.' },
        },
        strat_endgame_gul: {
            strat_end_fourth_guard: { title: '4వ కాయను కాపాడండి', text: 'నక్షత్ర గదులు, సరైన డబుల్-ట్యాప్‌తో చివరి కాయను భద్రంగా చేర్చండి.' },
            strat_end_gul_vs_pass: { title: 'Gul or Pass ఎంపిక', text: 'GUL ఒంటరి కాయను 56కి చేర్చి బోనస్ ఇస్తుంది; PASS మార్గంలో దాస్తుంది.' },
            strat_end_win_skips_gul: { title: 'గెలుపులో పాపప్ రాదు', text: '4వ కాయ సరిగ్గా 56కి చేరితే వెంటనే మీకు విజయం లభిస్తుంది.' },
        },
        strat_timer_guide_t20: {
            strat_timer_pause_tip: { title: 'సమయాన్ని పాటించండి', text: '60s/90s/120s వద్ద ఆటో-PASS తప్పించేందుకు ముందు వేట, రక్షణ చూడండి.' },
            strat_common_mistakes: { title: 'సాధారణ తప్పులు మానండి', text: '3-స్టాక్, జత విడదీయడం, Poora-Total, లీడర్‌ను మరవకండి.' },
            strat_quick_decision: { title: 'వేగ నిర్ణయ జాబితా', text: '1) క్యాప్చర్లు. 2) రక్షణ & జతలు. 3) Poora-Total. 4) ముగింపు పరుగు.' },
            strat_think_t20: { title: 'Test కాదు, T20 లా ఆడండి', text: '4-Way (ఎరుపు→ఆకుపచ్చ→పసుపు→సియాన్, లక్ష్యం 56)లో వేగమే గెలుపు.' },
        },
    },

    vi: {
        strat_safe_opening: {
            strat_safe_starts_stars: { title: 'Dùng ô an toàn', text: 'Ô xuất phát và ngôi sao bảo vệ mọi quân. Hãy kết thúc nước lộ ở đó.' },
            strat_safe_home_path: { title: 'Nơi trú đường màu', text: 'Trong đường màu riêng (51–56), không đối thủ nào bắt được bạn.' },
            strat_open_deploy_fast: { title: 'Ra quân nhanh khi có 6', text: 'Tận dụng mọi số 6 đầu để ra quân. Nhiều quân giúp chặn và thêm lượt.' },
            strat_open_spread_vs_stack: { title: 'Tách ra hay lập Đôi', text: 'Tách quân để săn mồi, hoặc xếp đôi trên một ô làm khiên an toàn.' },
        },
        strat_two_dice_poora: {
            strat_dice_split_move: { title: 'Chia khéo hai xúc xắc', text: 'Chia cho hai quân: một quân tiến lên, một quân né khỏi nguy hiểm.' },
            strat_dice_double_tap_sprint: { title: 'Chạm đúp bứt tốc', text: 'Chạm đúp để cộng hai xúc xắc, vượt nguy hiểm hoặc đáp thẳng ngôi sao.' },
            strat_dice_poora_plan: { title: 'Lập kế hoạch Poora-Total', text: 'Poora-Total yêu cầu dùng cả hai xúc xắc nếu được. Xem trước hai thứ tự.' },
            strat_dice_poora_execute: { title: 'Vào ô an toàn bằng tổng', text: 'Tổng 4+2 đưa quân vào đường màu mà không bỏ phí xúc xắc nào.' },
        },
        strat_captures_targets: {
            strat_cap_scan_first: { title: 'Quét nước bắt trước', text: 'Trước khi đi an toàn hãy xem mọi nước bắt buộc để tránh bị phạt.' },
            strat_cap_pick_furthest: { title: 'Bắt đối thủ đi xa nhất', text: 'Nếu chỉ bắt buộc bắt 1 quân, chọn quân tiến xa nhất để xóa nhiều điểm.' },
            strat_cap_two_in_one: { title: 'Bắt đôi trong một lượt', text: 'Nếu có hai nước bắt riêng biệt, phải chia xúc xắc để bắt đủ cả hai.' },
            strat_cap_local_shield: { title: 'Lưu ý khiên cục bộ 2x', text: 'Ở Local / VS AI đối thủ có 2 lần Save Your Token để chặn bị bắt.' },
        },
        strat_defence_stacks: {
            strat_def_pair_shield: { title: 'Đôi chặn kẻ đánh lẻ', text: 'Hai quân cùng màu tạo khiên Đôi mà một quân địch không bắt được.' },
            strat_def_avoid_three_stack: { title: 'Tránh xếp chồng 3', text: 'Chồng 3 để lộ 1 quân lẻ; một đối thủ có thể đá quân đó về nhà.' },
            strat_def_four_stack_wall: { title: 'Bức tường 4 quân vững', text: 'Bốn quân tạo thành hai Đôi. Kể cả ba kẻ tấn công cũng không phá nổi.' },
            strat_def_contested_escape: { title: 'Đừng tách Đôi đang tranh chấp', text: 'Khi địch đứng chung, di chuyển cả hai cùng lúc để không mất quân lẻ.' },
        },
        strat_leader_dethrone: {
            strat_lead_play_safe: { title: 'Dẫn đầu? Giảm rủi ro', text: 'Khi bỏ xa, tránh mạo hiểm và giấu quân ở sao, Đôi hoặc đường màu.' },
            strat_lead_heat_tier: { title: 'Chú ý Heat (58%+)', text: 'Heat bật ở 58%+ (hoặc 35%+ hơn +15%). Đối thủ bắt đầu dồn bắt bạn.' },
            strat_lead_dethrone_tier: { title: 'Cảnh giác Dethrone (78%+)', text: 'Dethrone bật ở 78%+ (hoặc 55%+ hơn +22%). Mỗi đối thủ đều độc lập săn quân lộ của bạn.' },
            strat_lead_strike_leader: { title: 'Tấn công người dẫn đầu', text: 'Khi bị dẫn, nhắm quân lộ của người dẫn đầu trước kẻ xa. Ai cũng chơi đơn; không có đội.' },
        },
        strat_penalty_purpose: {
            strat_pen_cost_check: { title: 'Tính thiệt hại bị phạt', text: 'Bỏ lỡ nước bắt buộc sẽ trả quân về căn cứ. Thường nên bắt luôn.' },
            strat_pen_warning_shield: { title: 'Đọc kỹ cảnh báo', text: 'Hộp cảnh báo hiện trước khi mất quân. Kiểm tra lại xúc xắc bắt buộc.' },
            strat_pen_when_forfeit: { title: 'Hy sinh chiến thuật hiếm', text: 'Chỉ chấp nhận phạt khi mất quân mới giúp giữ quân sắp về đích.' },
        },
        strat_lucky7_wish: {
            strat_lucky7_setup: { title: 'Giữ cơ hội Lucky 7', text: 'Không có quân trên đường mở và 1+ ở nhà thì tổng 7 thành 6+6.' },
            strat_wish_plan_cooldown: { title: 'Bật hồi 4 lượt sớm', text: 'Đặt hoặc đổi Lucky Wish kích hoạt hồi 4 lượt. Hãy chọn từ sớm.' },
            strat_wish_timing_ready: { title: 'Để dành lúc quyết định', text: 'Mỗi trận một Lucky Wish: giữ cho pha bắt quan trọng hoặc ô đích 56.' },
        },
        strat_endgame_gul: {
            strat_end_fourth_guard: { title: 'Bảo vệ quân thứ 4', text: 'Dùng ô sao và chạm đúp chuẩn xác để đưa quân cuối về đích an toàn.' },
            strat_end_gul_vs_pass: { title: 'Chiến lược Gul or Pass', text: 'GUL đưa quân lẻ vào 56 (+lượt thưởng); PASS giữ an toàn trên đường.' },
            strat_end_win_skips_gul: { title: 'Thắng ngay không hỏi lại', text: 'Khi quân thứ 4 vào đúng ô 56, trò chơi bỏ qua hộp thoại và thắng ngay.' },
        },
        strat_timer_guide_t20: {
            strat_timer_pause_tip: { title: 'Tôn trọng đồng hồ lượt', text: 'Với 60s/90s/120s chọn bắt và phòng thủ trước để tránh tự bỏ qua.' },
            strat_common_mistakes: { title: 'Tránh lỗi thường gặp', text: 'Đừng xếp 3, tách Đôi tranh chấp, quên Poora-Total hay người dẫn đầu.' },
            strat_quick_decision: { title: 'Danh sách chọn nhanh', text: '1) Nước bắt. 2) Thủ & Đôi. 3) Poora-Total. 4) Chạy về đích.' },
            strat_think_t20: { title: 'Tư duy T20, không Test', text: 'Ở 4-Way (Đỏ→Xanh lá→Vàng→Xanh lơ, đích 56), nhịp nhanh quyết định thắng.' },
        },
    },
};

export const DEMO_STRATEGY_META_BATCH3: Record<
    StrategyBatch3Lang,
    Record<DemoStrategySeedId, DemoStrategyMetaText>
> = {
    bn: {
        strat_safe_opening: { title: 'নিরাপদ স্থান ও শুরু', desc: 'স্টার্ট, স্টার, রঙিন পথ, দ্রুত 6 ও জোড়া।' },
        strat_two_dice_poora: { title: 'দুটি ছক্কা ও Poora-Total', desc: 'ভাগ, ডাবল-ট্যাপ স্প্রিন্ট ও Poora-Total পরিকল্পনা।' },
        strat_captures_targets: { title: 'ক্যাপচার ও লক্ষ্য বাছাই', desc: 'বাধ্যতামূলক কাটা, এগিয়ে থাকা ও লোকাল 2x ঢাল।' },
        strat_defence_stacks: { title: 'রক্ষা: জোড়া ও স্ট্যাক', desc: 'জোড়া ও 4-স্ট্যাক; 3-স্ট্যাক ও ভাঙন এড়ান।' },
        strat_leader_dethrone: { title: 'লিডার, Heat ও Dethrone', desc: 'লিড বাঁচান ও Heat (58%+) / Dethrone থামান।' },
        strat_penalty_purpose: { title: 'মিসড ক্যাপচার জরিমানা', desc: 'খরচ মাপা, সতর্কবার্তা ও বিরল ত্যাগ।' },
        strat_lucky7_wish: { title: 'Lucky 7 ও Lucky Wish', desc: 'Lucky 7 ও 4-রোল বিরতির সঠিক সময়।' },
        strat_endgame_gul: { title: 'শেষ পর্ব ও Gul or Pass', desc: '4র্থ ঘুঁটি, Gul বনাম Pass ও 56-তে জয়।' },
        strat_timer_guide_t20: { title: 'টাইমার, তালিকা ও T20', desc: 'সময় সামলান, ভুল এড়ান ও T20 গতিতে খেলুন।' },
    },
    fa: {
        strat_safe_opening: { title: 'جاهای امن و شروع', desc: 'شروع، ستاره، مسیر رنگی، خروج سریع 6 و جفت.' },
        strat_two_dice_poora: { title: 'دو تاس و Poora-Total', desc: 'تقسیم، دوبار لمس و برنامه Poora-Total.' },
        strat_captures_targets: { title: 'زدن و انتخاب هدف', desc: 'زدن اجباری، رقیب جلوتر و سپر محلی 2x.' },
        strat_defence_stacks: { title: 'دفاع: جفت و دسته‌ها', desc: 'جفت و 4 تایی؛ دوری از 3 تایی و شکستن.' },
        strat_leader_dethrone: { title: 'پیشتاز، Heat و Dethrone', desc: 'حفظ برتری و مهار Heat (58%+) و Dethrone.' },
        strat_penalty_purpose: { title: 'جریمه نزدن اجباری', desc: 'برآورد هزینه، هشدار و فداکاری نادر.' },
        strat_lucky7_wish: { title: 'Lucky 7 و Lucky Wish', desc: 'Lucky 7 و زمان‌بندی انتظار 4 نوبتی.' },
        strat_endgame_gul: { title: 'پایان و Gul or Pass', desc: 'حفاظت مهره چهارم، Gul یا Pass و 56.' },
        strat_timer_guide_t20: { title: 'زمان‌سنج، چک‌لیست و T20', desc: 'مدیریت زمان، پرهیز از خطا و ریتم T20.' },
    },
    ja: {
        strat_safe_opening: { title: '安全マスと序盤', desc: 'スタート・星・レーン、早い6とペア戦略。' },
        strat_two_dice_poora: { title: '2サイコロと Poora-Total', desc: '分割・ダブルタップ・Poora-Total 計画。' },
        strat_captures_targets: { title: '捕獲と標的選び', desc: '必須捕獲・最先端狙い・ローカル2x盾。' },
        strat_defence_stacks: { title: '防御：ペアとスタック', desc: 'ペアと4駒壁、3駒や分割を回避。' },
        strat_leader_dethrone: { title: '首位・Heat・Dethrone', desc: 'リード維持と Heat(58%+) / Dethrone 対策。' },
        strat_penalty_purpose: { title: '見逃しペナルティ戦略', desc: '損得確認・警告・まれな戦略的放棄。' },
        strat_lucky7_wish: { title: 'Lucky 7 と Lucky Wish', desc: 'Lucky 7 と4投待機の最適な使い所。' },
        strat_endgame_gul: { title: '終盤と Gul or Pass', desc: '4体目保護・Gul/Pass 選択・56即勝。' },
        strat_timer_guide_t20: { title: '時計・手順・T20感覚', desc: '時間管理・ミス回避・T20の速い展開。' },
    },
    ko: {
        strat_safe_opening: { title: '안전 칸과 초반 전략', desc: '출발·별·색깔 길, 빠른 6 출격과 쌍.' },
        strat_two_dice_poora: { title: '두 주사위와 Poora-Total', desc: '배분·더블탭 질주·Poora-Total 계획.' },
        strat_captures_targets: { title: '잡기와 목표 선택', desc: '필수 잡기·선두 표적·로컬 2x 방패.' },
        strat_defence_stacks: { title: '수비: 쌍과 쌓기', desc: '쌍·4개 벽, 3개 쌓기 및 분할 회피.' },
        strat_leader_dethrone: { title: '선두·Heat·Dethrone', desc: '우세 유지와 Heat(58%+) / Dethrone 대응.' },
        strat_penalty_purpose: { title: '놓친 잡기 벌칙', desc: '비용 계산·경고 확인·드문 전략적 포기.' },
        strat_lucky7_wish: { title: 'Lucky 7 & Lucky Wish', desc: 'Lucky 7 과 4회 대기 타이밍.' },
        strat_endgame_gul: { title: '종반과 Gul or Pass', desc: '4번째 말 보호·Gul/Pass·56 즉시 승리.' },
        strat_timer_guide_t20: { title: '시계·체크리스트·T20', desc: '시간 관리·실수 방지·빠른 T20 템포.' },
    },
    ta: {
        strat_safe_opening: { title: 'பாதுகாப்பும் தொடக்கமும்', desc: 'தொடக்கம், நட்சத்திரம், பாதை, 6 மற்றும் ஜோடி.' },
        strat_two_dice_poora: { title: 'இரு பகடை & Poora-Total', desc: 'பிரிப்பு, இரட்டை தட்டு & Poora-Total திட்டம்.' },
        strat_captures_targets: { title: 'வெட்டு & இலக்கு தேர்வு', desc: 'கட்டாய வெட்டு, முன்னேறிய எதிரி & 2x கேடயம்.' },
        strat_defence_stacks: { title: 'பாதுகாப்பு: ஜோடி & அடுக்கு', desc: 'ஜோடி, 4 அடுக்கு; 3 அடுக்கும் பிரிப்பும் தவிர்.' },
        strat_leader_dethrone: { title: 'முன்னணி, Heat & Dethrone', desc: 'முன்னிலை காக்க, Heat (58%+) / Dethrone தடு.' },
        strat_penalty_purpose: { title: 'தவறிய வெட்டு அபராதம்', desc: 'இழப்பு, எச்சரிக்கை & அரிய தியாகம்.' },
        strat_lucky7_wish: { title: 'Lucky 7 & Lucky Wish', desc: 'Lucky 7 & 4 உருட்டு காத்திருப்பு நேரம்.' },
        strat_endgame_gul: { title: 'இறுதி ஆட்டம் & Gul or Pass', desc: '4வது காய், Gul vs Pass & 56 வெற்றி.' },
        strat_timer_guide_t20: { title: 'கடிகாரம், வழிகாட்டி & T20', desc: 'நேர நிர்வாகம், தவறு தவிர்ப்பு & T20 வேகம்.' },
    },
    te: {
        strat_safe_opening: { title: 'భద్రత & ప్రారంభం', desc: 'ప్రారంభం, నక్షత్రం, మార్గం, 6 & జత.' },
        strat_two_dice_poora: { title: 'రెండు పాచికలు & Poora-Total', desc: 'పంపకం, డబుల్-ట్యాప్ & Poora-Total ప్లాన్.' },
        strat_captures_targets: { title: 'వేట & లక్ష్య ఎంపిక', desc: 'తప్పనిసరి వేట, ముందున్న శత్రువు & 2x కవచం.' },
        strat_defence_stacks: { title: 'రక్షణ: జతలు & స్టాక్', desc: 'జతలు, 4-స్టాక్; 3-స్టాక్, విడదీయడం మానండి.' },
        strat_leader_dethrone: { title: 'లీడర్, Heat & Dethrone', desc: 'ఆధిక్యం కాపాడి Heat (58%+) / Dethrone ఆపండి.' },
        strat_penalty_purpose: { title: 'తప్పిన వేట జరిమానా', desc: 'ఖర్చు, హెచ్చరిక & అరుదైన త్యాగం.' },
        strat_lucky7_wish: { title: 'Lucky 7 & Lucky Wish', desc: 'Lucky 7 & 4-రోల్ కూల్‌డౌన్ సమయం.' },
        strat_endgame_gul: { title: 'ముగింపు & Gul or Pass', desc: '4వ కాయ, Gul vs Pass & 56 విజయం.' },
        strat_timer_guide_t20: { title: 'టైమర్, జాబితా & T20', desc: 'సమయం, తప్పుల నివారణ & వేగ T20 ఆట.' },
    },
    vi: {
        strat_safe_opening: { title: 'Ô an toàn & khai cuộc', desc: 'Xuất phát, sao, đường màu, ra 6 & Đôi.' },
        strat_two_dice_poora: { title: 'Hai xúc xắc & Poora-Total', desc: 'Chia, chạm đúp & kế hoạch Poora-Total.' },
        strat_captures_targets: { title: 'Bắt quân & chọn mục tiêu', desc: 'Bắt bắt buộc, xa nhất & khiên cục bộ 2x.' },
        strat_defence_stacks: { title: 'Phòng thủ: Đôi & chồng', desc: 'Đôi và tường 4; tránh 3 và tách Đôi.' },
        strat_leader_dethrone: { title: 'Dẫn đầu, Heat & Dethrone', desc: 'Giữ ưu thế & chặn Heat (58%+) / Dethrone.' },
        strat_penalty_purpose: { title: 'Phạt bỏ lỡ bắt quân', desc: 'Tính phí, cảnh báo & hy sinh hiếm.' },
        strat_lucky7_wish: { title: 'Lucky 7 & Lucky Wish', desc: 'Lucky 7 & canh thời điểm hồi 4 lượt.' },
        strat_endgame_gul: { title: 'Tàn cuộc & Gul or Pass', desc: 'Giữ quân 4, Gul vs Pass & đích 56.' },
        strat_timer_guide_t20: { title: 'Đồng hồ, mẹo & T20', desc: 'Quản lý giờ, tránh lỗi & nhịp nhanh T20.' },
    },
};
