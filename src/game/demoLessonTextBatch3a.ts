// Batch 3a translations (bn, fa, ja, ko) for all 66 Demo lesson steps,
// Demo-only popup/HUD/Play-All UI strings, and Demo-only notice/toast/banner messages.

import type { ActiveDemoLessonId } from './demoLessonData';
import type { DemoLessonStepDict } from './demoLessonText';
import type { DemoNoticeEntry, DemoUiTextDict } from './demoLessonTextBatch1';

export type Batch3aLang = 'bn' | 'fa' | 'ja' | 'ko';

export const DEMO_UI_TEXT_BATCH3A: Record<Batch3aLang, DemoUiTextDict> = {
    bn: {
        penaltyTokenCount: '{n}টি ঘুঁটি',
        saveSavedTitle: 'ঘুঁটি বেঁচে গেছে!',
        saveSavedBody: '{victim} ফ্রি ঢালে নিরাপদ থাকল। {attacker} কোনো বোনাস পালা পাবে না!',
        gulPassedTitle: 'পাস করা হয়েছে',
        gulPassedBody: '{n} পালা পাস করে ৫২ ঘরেই থাকল। সময় শেষ হলেও অটো-পাস হয়!',
        coloredWinTitle: 'রঙিন পথে জয়!',
        coloredWinSub: '{n} • ৪টি ঘুঁটিই ৫১–৫৬ ঘরে',
        coloredWinBody: 'শুধু ডেমো প্রিভিউ — কোনো আসল জয়, র‍্যাঙ্ক বা স্কোর সেভ হবে না।',
        fourthWinTitle: '৪র্থ ঘুঁটি সম্পন্ন!',
        fourthWinSub: 'গুল বা পাস প্রশ্ন আসেনি',
        fourthWinBody: 'শেষ জয়ী ঘুঁটি সরাসরি শেষ হয় (শুধু ডেমো প্রিভিউ — সেভ হয় না)।',
        gulAutoPassTitle: 'সময় শেষ: অটো-পাস',
        gulAutoPassSub: 'টাইমার ০ সেকেন্ডে পৌঁছেছে',
        gulAutoPassBody: 'গুল বা পাস খোলা থাকায় সময় শেষ হওয়ায় {n} অটো-পাস করে ঘুঁটি বাঁচাল।',
        bonusTurnReady: '⭐ বোনাস পালা তৈরি',
        timerGreen: 'সবুজ',
        timerAmber: 'হলুদ',
        timerRed: 'লাল সতর্ক',
        noMoreWish: '✓ আর উইশ নেই',
        wishReady: '✨ উইশ তৈরি: {a}+{b}',
        wishWait: '✨ উইশ: {a}+{b} • অপেক্ষা {cd}',
        wishLabel: '🌠 উইশ: {a} + {b}',
        tierDethrone: 'পতন',
        tierHeat: 'চাপ',
        tierRace: 'দৌড়',
        playlistTitleCard: 'পাঠ {n} / {total}: {title}',
        playlistBadgePrefix: 'পাঠ {n}/{total}',
        playlistStepsSub: '{n} ধাপ',
        playlistSkipLesson: 'পাঠ ছাড়ুন',
    },
    fa: {
        penaltyTokenCount: '{n} مهره',
        saveSavedTitle: 'مهره نجات یافت!',
        saveSavedBody: '{victim} با سپر رایگان ایمن ماند. {attacker} نوبت اضافه نمی‌گیرد!',
        gulPassedTitle: 'پاس شد',
        gulPassedBody: '{n} نوبت را پاس داد و در خانه ۵۲ ماند. با پایان زمان هم پاس می‌شود!',
        coloredWinTitle: 'برد در مسیر رنگی!',
        coloredWinSub: '{n} • هر ۴ مهره در ۵۱–۵۶',
        coloredWinBody: 'فقط پیش‌نمایش دمو — بدون صفحه برد واقعی، رتبه‌بندی یا ذخیره آمار.',
        fourthWinTitle: 'مهره چهارم کامل شد!',
        fourthWinSub: 'پرسش گُل یا پاس رد شد',
        fourthWinBody: 'آخرین مهره برنده مستقیم کامل می‌شود (فقط پیش‌نمایش دمو).',
        gulAutoPassTitle: 'پایان زمان: پاس خودکار',
        gulAutoPassSub: 'زمان‌سنج به ۰ رسید',
        gulAutoPassBody: 'زمان هنگام باز بودن گُل یا پاس تمام شد و {n} خودکار پاس داد.',
        bonusTurnReady: '⭐ نوبت اضافه آماده',
        timerGreen: 'سبز',
        timerAmber: 'زرد',
        timerRed: 'قرمز چشمک‌زن',
        noMoreWish: '✓ آرزو تمام شد',
        wishReady: '✨ آرزو آماده: {a}+{b}',
        wishWait: '✨ آرزو: {a}+{b} • صبر {cd}',
        wishLabel: '🌠 آرزو: {a} + {b}',
        tierDethrone: 'توقف پیشتاز',
        tierHeat: 'فشار',
        tierRace: 'رقابت',
        playlistTitleCard: 'درس {n} از {total}: {title}',
        playlistBadgePrefix: 'درس {n}/{total}',
        playlistStepsSub: '{n} گام',
        playlistSkipLesson: 'رد کردن درس',
    },
    ja: {
        penaltyTokenCount: '{n} 個のコマ',
        saveSavedTitle: 'コマを守りました！',
        saveSavedBody: '{victim} は無料シールドで安全です。{attacker} にボーナスはありません！',
        gulPassedTitle: 'パスしました',
        gulPassedBody: '{n} はパスして52マスに留まりました。時間切れも自動パスです！',
        coloredWinTitle: 'ホームロード勝利！',
        coloredWinSub: '{n} • 4つ全て 51–56 マス',
        coloredWinBody: 'デモプレビューのみ。勝利画面・順位更新・記録保存はありません。',
        fourthWinTitle: '4つ目のコマがゴール！',
        fourthWinSub: 'ゴールかパスの確認を省略',
        fourthWinBody: '最後の勝利コマはそのままゴールします（デモ表示のみ）。',
        gulAutoPassTitle: '時間切れ：自動パス',
        gulAutoPassSub: 'タイマーが0秒になりました',
        gulAutoPassBody: '確認中に時間切れとなったため、{n} は自動パスで安全に留まりました。',
        bonusTurnReady: '⭐ ボーナス準備完了',
        timerGreen: '緑',
        timerAmber: '黄',
        timerRed: '赤点滅',
        noMoreWish: '✓ ウィッシュ終了',
        wishReady: '✨ ウィッシュ可: {a}+{b}',
        wishWait: '✨ ウィッシュ: {a}+{b} • 待ち {cd}',
        wishLabel: '🌠 ウィッシュ: {a} + {b}',
        tierDethrone: '首位阻止',
        tierHeat: '接戦',
        tierRace: 'レース',
        playlistTitleCard: 'レッスン {n} / {total}：{title}',
        playlistBadgePrefix: '課 {n}/{total}',
        playlistStepsSub: '{n} ステップ',
        playlistSkipLesson: 'スキップ',
    },
    ko: {
        penaltyTokenCount: '말 {n}개',
        saveSavedTitle: '말을 지켰습니다!',
        saveSavedBody: '{victim} 말이 무료 보호막으로 안전합니다. {attacker}는 보너스가 없습니다!',
        gulPassedTitle: '패스 완료',
        gulPassedBody: '{n}이(가) 패스해 52칸에 남았습니다. 시간 초과도 자동 패스됩니다!',
        coloredWinTitle: '색상 길 승리!',
        coloredWinSub: '{n} • 말 4개 모두 51–56',
        coloredWinBody: '데모 미리보기 전용입니다. 실제 승리 화면이나 기록 저장은 없습니다.',
        fourthWinTitle: '4번째 말 완주!',
        fourthWinSub: '골 또는 패스 확인 생략',
        fourthWinBody: '마지막 승리 말은 바로 완주합니다(데모 미리보기 전용).',
        gulAutoPassTitle: '시간 초과: 자동 패스',
        gulAutoPassSub: '타이머가 0초가 되었습니다',
        gulAutoPassBody: '골/패스 창에서 시간이 끝나 {n}이(가) 자동 패스해 말을 지켰습니다.',
        bonusTurnReady: '⭐ 보너스 턴 준비됨',
        timerGreen: '초록',
        timerAmber: '노랑',
        timerRed: '빨강 깜빡',
        noMoreWish: '✓ 소원 사용 완료',
        wishReady: '✨ 소원 준비: {a}+{b}',
        wishWait: '✨ 소원: {a}+{b} • 대기 {cd}',
        wishLabel: '🌠 소원: {a} + {b}',
        tierDethrone: '선두 저지',
        tierHeat: '추격',
        tierRace: '경쟁',
        playlistTitleCard: '레슨 {n} / {total}: {title}',
        playlistBadgePrefix: '레슨 {n}/{total}',
        playlistStepsSub: '{n}단계',
        playlistSkipLesson: '건너뛰기',
    },
};

export const DEMO_NOTICE_TEXT_BATCH3A: Record<Batch3aLang, Record<string, DemoNoticeEntry>> = {
    bn: {
        basics_capture_enemy: { captureNotice: '⚔️ লাল সবুজকে কেটেছে! +১ বোনাস পালা' },
        exit_need_six: { toastMessage: 'বেস থেকে ঘুঁটি বের করতে ৬ ফেলুন' },
        exit_unlimited_bonus: { toastMessage: 'ডাবল ৬! সীমাহীন বোনাস চাল' },
        cap_roll_five: { captureNotice: '⚠️ কাটার সুযোগ! আবশ্যক: ১' },
        cap_land_and_return: { captureNotice: '⚔️ লাল সবুজকে কেটেছে! +১ বোনাস চাল' },
        cap_bonus_roll: { toastMessage: 'কাটার ফলে বোনাস চাল চালু হয়েছে!' },
        poora_single_blocked: { toastMessage: 'দ্বিতীয় ছক্কা আটকে গেলে একক চাল নিষিদ্ধ' },
        poora_combined_sprint: { toastMessage: 'একত্রে চাল: ৪ + ২ = ৬ রঙিন পথে নামল!' },
        poora_spend_both: { toastMessage: 'দুটি ছক্কাই খরচ: ৩ দিয়ে ৫৫ + ২ দিয়ে কেন্দ্র!' },
        safe_shared_landing: { toastMessage: 'নিরাপদ তারা ঘর — দুটি ঘুঁটিই সুরক্ষিত!' },
        safe_hostile_start: { toastMessage: '৪টি রঙিন শুরু ঘর সবার জন্য নিরাপদ' },
        stack_one_token: { captureNotice: '⚔️ ১ বনাম ১: একা ঘুঁটি সাথে সাথে কাটা পড়ে!' },
        stack_two_pair_attack: { captureNotice: '⚔️ ২ বনাম ২! জোড়া ভাঙল (+১ বোনাস পালা)' },
        stack_three_odd_one_out: { captureNotice: '⚔️ ৩ ঘুঁটি: ১ আক্রমণকারী শুধু ৩য়টি কাটে!' },
        stack_four_safe_vs_three: { toastMessage: '৪ ঘুঁটি (২ জোড়া): ৩ জনও কাটতে পারবে না!' },
        stack_four_need_four: { captureNotice: '⚔️ ৪ বনাম ৪! পুরো ৪টিই বেসে ফিরল (+১ বোনাস)' },
        aband_split_move: { toastMessage: '১ সঙ্গী সরলে অন্যটি অরক্ষিত হয়ে পড়ে!' },
        aband_how_to_stay_safe: { toastMessage: 'দুটিকে একসাথে ১৫ থেকে সরানো হলো — নিরাপদ!' },
        quota_roll_obligations: { captureNotice: '⚠️ আবশ্যক কাটা বাকি: ২টি' },
        quota_two_captures_needed: { captureNotice: '⚠️ আবশ্যক কাটা বাকি: ২টি' },
        quota_skip_warning: { captureNotice: '⚠️ আবশ্যক কাটা বাকি: ২টি' },
        quota_double_capture_win: { captureNotice: '⚔️ ২/২ কাটা সম্পন্ন! +১ বোনাস পালা' },
        save_free_used: { toastMessage: '🛡️ বেঁচেছে! ১ / ২ ফ্রি ঢাল বাকি — সবুজের বোনাস নেই।' },
        save_no_bonus_turn: { toastMessage: 'সবুজ বাকি ১ খেলেছে — বোনাস পালা পায়নি!' },
        gul_pass_result: { toastMessage: '🛑 পাস! লাল ৫২ ঘরে থাকল (সময় শেষেও অটো-পাস)।' },
        gul_final_no_prompt_win: { toastMessage: '🏁 ৪র্থ ঘুঁটি শেষ — গুল প্রশ্ন নেই! (ডেমো)' },
        wish_pill_locked: { toastMessage: '✓ আর উইশ নেই — ম্যাচের ১ বার ব্যবহৃত (ডেমো)।' },
        rivalry_dethrone_tier: {
            rivalryBanner: {
                title: 'লক্ষ্য স্থির • লাল (৮৮%)',
                message: 'লাল ৮৮%-এ! জেতার আগে লিডারকে থামান!',
            },
        },
        rivalry_leader_hit: {
            rivalryBanner: {
                title: 'লিডার পতিত • সবুজ কাটল লালকে',
                message: 'সবুজ লিডারকে বেসে ফেরত পাঠিয়েছে!',
            },
        },
        rivalry_grudge_payback: {
            rivalryBanner: {
                title: 'প্রতিশোধ! • লাল বনাম সবুজ',
                message: 'লাল পাল্টা কেটে প্রতিশোধ নিয়েছে!',
            },
        },
    },
    fa: {
        basics_capture_enemy: { captureNotice: '⚔️ قرمز سبز را زد! +۱ نوبت اضافه' },
        exit_need_six: { toastMessage: 'برای خروج مهره از پایگاه ۶ بیاورید' },
        exit_unlimited_bonus: { toastMessage: 'جفت ۶! تاس جایزه بدون محدودیت' },
        cap_roll_five: { captureNotice: '⚠️ امکان زدن هست! الزامی: ۱' },
        cap_land_and_return: { captureNotice: '⚔️ قرمز سبز را زد! +۱ تاس اضافه' },
        cap_bonus_roll: { toastMessage: 'تاس اضافه با زدن حریف باز شد!' },
        poora_single_blocked: { toastMessage: 'نزدیک مرکز، اگر تاس دوم بسوزد حرکت تکی مجاز نیست' },
        poora_combined_sprint: { toastMessage: 'حرکت ترکیبی: ۴ + ۲ = ۶ وارد مسیر رنگی شد!' },
        poora_spend_both: { toastMessage: 'هر دو تاس مصرف شد: ۳ به ۵۵ + ۲ به مرکز!' },
        safe_shared_landing: { toastMessage: 'ستاره امن مشترک — هر دو مهره ایمن ماندند!' },
        safe_hostile_start: { toastMessage: 'هر ۴ خانه شروع برای همه بازیکنان امن است' },
        stack_one_token: { captureNotice: '⚔️ ۱ به ۱: مهره تنها بلافاصله زده می‌شود!' },
        stack_two_pair_attack: { captureNotice: '⚔️ ۲ به ۲! جفت شکسته شد (+۱ نوبت اضافه)' },
        stack_three_odd_one_out: { captureNotice: '⚔️ دسته ۳تایی: ۱ مهاجم فقط مهره سوم را می‌زند!' },
        stack_four_safe_vs_three: { toastMessage: 'دسته ۴تایی (۲ جفت): ۳ مهاجم هم نمی‌زنند!' },
        stack_four_need_four: { captureNotice: '⚔️ ۴ به ۴! کل ۴ مهره به پایگاه برگشت (+۱ اضافه)' },
        aband_split_move: { toastMessage: 'جدا شدن یک هم‌تیمی، دیگری را بی‌دفاع می‌کند!' },
        aband_how_to_stay_safe: { toastMessage: 'هر دو با هم از خانه ۱۵ رفتند — هر دو ایمنند!' },
        quota_roll_obligations: { captureNotice: '⚠️ زدن اجباری در دسترس: ۲' },
        quota_two_captures_needed: { captureNotice: '⚠️ زدن اجباری در دسترس: ۲' },
        quota_skip_warning: { captureNotice: '⚠️ زدن اجباری در دسترس: ۲' },
        quota_double_capture_win: { captureNotice: '⚔️ ۲/۲ زدن کامل شد! +۱ نوبت اضافه' },
        save_free_used: { toastMessage: '🛡️ نجات یافت! ۱ / ۲ سپر باقی — نوبت اضافه برای سبز نیست.' },
        save_no_bonus_turn: { toastMessage: 'سبز عدد ۱ را بازی کرد — نوبت اضافه نگرفت!' },
        gul_pass_result: { toastMessage: '🛑 پاس شد! قرمز روی ۵۲ ماند (پایان زمان هم پاس می‌دهد).' },
        gul_final_no_prompt_win: { toastMessage: '🏁 مهره چهارم تمام شد — بدون گُل! (دمو)' },
        wish_pill_locked: { toastMessage: '✓ آرزو تمام شد — سهمیه ۱ بار استفاده شده (دمو).' },
        rivalry_dethrone_tier: {
            rivalryBanner: {
                title: 'هدف قفل شد • قرمز (۸۸٪)',
                message: 'قرمز در ۸۸٪ است! پیش از برد جلویش را بگیرید!',
            },
        },
        rivalry_leader_hit: {
            rivalryBanner: {
                title: 'پیشتاز متوقف شد • سبز به قرمز زد',
                message: 'سبز پیشتاز را به پایگاه برگرداند!',
            },
        },
        rivalry_grudge_payback: {
            rivalryBanner: {
                title: 'انتقام! • قرمز در برابر سبز',
                message: 'قرمز با زدن تلافی‌جویانه انتقام گرفت!',
            },
        },
    },
    ja: {
        basics_capture_enemy: { captureNotice: '⚔️ 赤が緑を捕獲！+1 ボーナス' },
        exit_need_six: { toastMessage: '6を出してベースからコマを出しましょう' },
        exit_unlimited_bonus: { toastMessage: 'ゾロ目6！ボーナス振り（回数制限なし）' },
        cap_roll_five: { captureNotice: '⚠️ 捕獲できます！必須: 1' },
        cap_land_and_return: { captureNotice: '⚔️ 赤が緑を捕獲！+1 振り直し' },
        cap_bonus_roll: { toastMessage: '捕獲でボーナス振りが解放！' },
        poora_single_blocked: { toastMessage: 'もう一方の目が使えなくなる単独移動は不可' },
        poora_combined_sprint: { toastMessage: '合計移動：4 + 2 = 6 でホームロードへ！' },
        poora_spend_both: { toastMessage: '両サイコロ使用：3で55 + 2でセンター！' },
        safe_shared_landing: { toastMessage: 'スター安全マス — 両コマとも安全です！' },
        safe_hostile_start: { toastMessage: '4つのスタートマスは全員に安全です' },
        stack_one_token: { captureNotice: '⚔️ 1対1：単独コマはすぐ捕獲されます！' },
        stack_two_pair_attack: { captureNotice: '⚔️ 2対2！ペアを突破（+1 ボーナス）' },
        stack_three_odd_one_out: { captureNotice: '⚔️ 3個重ね：1個は余った3個目だけ捕獲！' },
        stack_four_safe_vs_three: { toastMessage: '4個重ね（2ペア）：3個でも捕獲不可！' },
        stack_four_need_four: { captureNotice: '⚔️ 4対4！全4個をベースへ（+1 ボーナス）' },
        aband_split_move: { toastMessage: '1個だけ離れると残りが無防備になります！' },
        aband_how_to_stay_safe: { toastMessage: '2個一緒に15から移動 — 両方安全！' },
        quota_roll_obligations: { captureNotice: '⚠️ 必須の捕獲が2つあります' },
        quota_two_captures_needed: { captureNotice: '⚠️ 必須の捕獲が2つあります' },
        quota_skip_warning: { captureNotice: '⚠️ 必須の捕獲が2つあります' },
        quota_double_capture_win: { captureNotice: '⚔️ 2/2 捕獲達成！+1 ボーナス' },
        save_free_used: { toastMessage: '🛡️ 保護完了！残り 1 / 2 — 緑にボーナスなし。' },
        save_no_bonus_turn: { toastMessage: '緑は残りの1を消化 — ボーナスなし！' },
        gul_pass_result: { toastMessage: '🛑 パス！赤は52に留まります（時間切れも同様）。' },
        gul_final_no_prompt_win: { toastMessage: '🏁 4個目ゴール — 確認なし！（デモ）' },
        wish_pill_locked: { toastMessage: '✓ ウィッシュ終了 — 1試合1回を使用済み。' },
        rivalry_dethrone_tier: {
            rivalryBanner: {
                title: 'ターゲット補足 • 赤 (88%)',
                message: '赤が88%です！勝つ前に止めましょう！',
            },
        },
        rivalry_leader_hit: {
            rivalryBanner: {
                title: '首位撃墜 • 緑が赤を捕獲',
                message: '緑が首位をベースに送り返しました！',
            },
        },
        rivalry_grudge_payback: {
            rivalryBanner: {
                title: 'リベンジ達成！ • 赤 VS 緑',
                message: '赤が捕獲し返してリベンジ成功！',
            },
        },
    },
    ko: {
        basics_capture_enemy: { captureNotice: '⚔️ 빨강이 초록을 잡음! +1 보너스 턴' },
        exit_need_six: { toastMessage: '6이 나와야 기지에서 말을 꺼냅니다' },
        exit_unlimited_bonus: { toastMessage: '더블 6! 무제한 보너스 굴리기' },
        cap_roll_five: { captureNotice: '⚠️ 잡기 가능! 필수: 1' },
        cap_land_and_return: { captureNotice: '⚔️ 빨강이 초록을 잡음! +1 보너스' },
        cap_bonus_roll: { toastMessage: '잡기로 보너스 굴리기가 열렸습니다!' },
        poora_single_blocked: { toastMessage: '다른 주사위를 못 쓰게 되는 단일 이동은 불가' },
        poora_combined_sprint: { toastMessage: '합산 이동: 4 + 2 = 6으로 홈 길 진입!' },
        poora_spend_both: { toastMessage: '모두 사용: 3으로 55 + 2로 센터 홈!' },
        safe_shared_landing: { toastMessage: '별 안전 칸 — 두 말 모두 보호됩니다!' },
        safe_hostile_start: { toastMessage: '4개의 시작 칸은 모두에게 안전합니다' },
        stack_one_token: { captureNotice: '⚔️ 1 대 1: 혼자 있는 말은 바로 잡힙니다!' },
        stack_two_pair_attack: { captureNotice: '⚔️ 2 대 2! 페어 돌파 (+1 보너스)' },
        stack_three_odd_one_out: { captureNotice: '⚔️ 3개 스택: 1개는 남는 3번째만 잡습니다!' },
        stack_four_safe_vs_three: { toastMessage: '4개 스택(2페어): 3개도 못 잡습니다!' },
        stack_four_need_four: { captureNotice: '⚔️ 4 대 4! 전체 4개 기지 복귀 (+1 보너스)' },
        aband_split_move: { toastMessage: '한 말만 떠나면 남은 말이 노출됩니다!' },
        aband_how_to_stay_safe: { toastMessage: '둘이 함께 15에서 이동 — 모두 안전!' },
        quota_roll_obligations: { captureNotice: '⚠️ 필수 잡기 가능: 2개' },
        quota_two_captures_needed: { captureNotice: '⚠️ 필수 잡기 가능: 2개' },
        quota_skip_warning: { captureNotice: '⚠️ 필수 잡기 가능: 2개' },
        quota_double_capture_win: { captureNotice: '⚔️ 2/2 잡기 완료! +1 보너스 턴' },
        save_free_used: { toastMessage: '🛡️ 보호됨! 1 / 2 남음 — 초록 보너스 없음.' },
        save_no_bonus_turn: { toastMessage: '초록이 남은 1 사용 — 보너스 없음!' },
        gul_pass_result: { toastMessage: '🛑 패스! 빨강 52 유지(시간 초과도 패스).' },
        gul_final_no_prompt_win: { toastMessage: '🏁 4번째 완주 — 골 확인 없음!(데모)' },
        wish_pill_locked: { toastMessage: '✓ 소원 사용 완료 — 경기당 1회 소진.' },
        rivalry_dethrone_tier: {
            rivalryBanner: {
                title: '목표 포착 • 빨강 (88%)',
                message: '빨강이 88%입니다! 이기기 전에 막으세요!',
            },
        },
        rivalry_leader_hit: {
            rivalryBanner: {
                title: '선두 저지 • 초록이 빨강을 잡음',
                message: '초록이 선두를 기지로 돌려보냈습니다!',
            },
        },
        rivalry_grudge_payback: {
            rivalryBanner: {
                title: '복수 성공! • 빨강 VS 초록',
                message: '빨강이 되잡아 복수에 성공했습니다!',
            },
        },
    },
};

export const DEMO_LESSON_TEXT_BATCH3A: Record<Batch3aLang, Partial<Record<ActiveDemoLessonId, DemoLessonStepDict>>> = {
    bn: {
        howto_basics: {
            basics_base_yard: {
                title: 'আপনার বেস',
                text: 'প্রত্যেকের ৪টি ঘুঁটি বেসে থাকে। ঘুঁটি বের করতে ৬ ফেলুন।',
            },
            basics_roll_six: {
                title: 'দুটি ছক্কা ফেলুন',
                text: 'আপনার পালায় দুটি ছক্কা ফেলুন। লাল ৬ ও ৩ পেয়ে ঘুঁটি খুলল।',
            },
            basics_exit_base: {
                title: 'শুরু ঘরে আসুন',
                text: '৬ দিয়ে ঘুঁটি রঙিন শুরু ঘরে আনুন — এটি নিরাপদ ঘর।',
            },
            basics_capture_enemy: {
                title: 'কাটা ও বোনাস পালা',
                text: '৩ দিয়ে সবুজকে কাটুন: সে বেসে ফিরবে, আপনি +১ বোনাস পাবেন!',
            },
            basics_safe_star: {
                title: 'নিরাপদ তারা ঘর',
                text: 'তারা ঘর সব ঘুঁটিকে রক্ষা করে। এখানে কেউ কাটতে পারবে না।',
            },
            basics_home_stretch: {
                title: 'রঙিন হোম পথ',
                text: 'বাইরের পথ ঘুরে নিজের রঙিন পথে ঢুকুন — এটি সম্পূর্ণ নিরাপদ।',
            },
            basics_center_home: {
                title: 'কেন্দ্র ও জয়',
                text: 'জিততে ৪টি ঘুঁটি রঙিন পথে বা কেন্দ্রে (৫৬) পৌঁছে দিন!',
            },
        },
        rule_exit_double6: {
            exit_need_six: {
                title: 'বের হতে ৬ চাই',
                text: '৪ ও ২ এসেছে, কোনো ৬ নেই। ৬ ছাড়া বেস থেকে ঘুঁটি বের হয় না।',
            },
            exit_single_six: {
                title: 'একটি ৬-এ ১ ঘুঁটি',
                text: 'একটি ৬ ঘুঁটিকে শুরু ঘরে আনে, পরে ৩ চলে। বোনাস চাল নেই।',
            },
            exit_roll_double6: {
                title: 'ডাবল ৬!',
                text: 'ডাবল ৬-এ একসাথে ২টি ঘুঁটি বের হয় ও বোনাস পালা নিশ্চিত।',
            },
            exit_deploy_two: {
                title: 'দুটি ঘুঁটি বের করুন',
                text: 'দুটি ৬ একসাথে লালের আরও দুটি ঘুঁটি শুরু ঘরে নিয়ে আসে।',
            },
            exit_unlimited_bonus: {
                title: 'সীমাহীন ডাবল ৬',
                text: 'প্রতি ডাবল ৬-এ বোনাস চাল মেলে — টানা ৩ বারের সীমা নেই!',
            },
        },
        rule_capture_bonus: {
            cap_safe_vs_open: {
                title: 'তারা বনাম খোলা ঘর',
                text: 'হলুদ তারা ঘরে (৮) নিরাপদ, আর সবুজ ৯ ঘরে খোলা রয়েছে।',
            },
            cap_roll_five: {
                title: 'আবশ্যক কাটার চাল',
                text: 'লাল ৫ ও ২ ফেলল। সবুজ ৫ ঘর সামনে খোলা — কাটা আবশ্যক!',
            },
            cap_land_and_return: {
                title: 'কাটা ও বেসে ফেরত',
                text: '৫ দিয়ে সবুজকে কেটে বেসে পাঠিয়ে লাল বোনাস পালা পেল।',
            },
            cap_bonus_roll: {
                title: 'বাকি চাল ও বোনাস',
                text: 'বাকি ২ খরচ করার পর লাল সাথে সাথে বোনাস ছক্কা ফেলবে!',
            },
        },
        rule_poora_total: {
            poora_roll_4_2: {
                title: 'পুরো যোগফল নিয়ম',
                text: 'কেন্দ্র থেকে ৭ ঘর দূরে ৪ ও ২ এসেছে। পারলে দুটিই খেলতে হবে।',
            },
            poora_single_blocked: {
                title: 'ছক্কা আটকে রাখা নিষেধ',
                text: 'শুধু ৪ (৫৩-তে) ২ আটকায়; শুধু ২ (৫১-তে) ৪ আটকায়!',
            },
            poora_combined_sprint: {
                title: 'মোট যোগফল (4 + 2 = 6)',
                text: 'ডাবল ট্যাপে ৬ ঘর গিয়ে ৫৫-তে পৌঁছে দুটি ছক্কাই ব্যবহার করুন।',
            },
            poora_pair_order: {
                title: 'দুটি ঘুঁটি ও ক্রম',
                text: 'ঘুঁটি ৫২ ও ৫৪ ঘরে, ছক্কা ৩ ও ২। শুধু এক ক্রমে দুটি খরচ হয়।',
            },
            poora_spend_both: {
                title: 'দুটি ছক্কাই খেলুন',
                text: '১ম ঘুঁটি ৩ দিয়ে ৫৫ ও ২য় ঘুঁটি ২ দিয়ে কেন্দ্রে (৫৬) যাবে!',
            },
        },
        rule_safe_squares: {
            safe_start_squares: {
                title: 'রঙিন শুরু ঘর',
                text: 'সবার রঙিন শুরু ঘরই নিরাপদ — সেখানে কোনো ঘুঁটি কাটা যায় না।',
            },
            safe_star_squares: {
                title: 'নিরাপদ তারা ঘর (★)',
                text: 'পথের ৪টি তারা ঘর বন্ধু ও শত্রু উভয়ের ঘুঁটি রক্ষা করে।',
            },
            safe_shared_landing: {
                title: 'কাটা ছাড়াই একসাথে',
                text: 'লাল ৪ ঘর গিয়ে সবুজের সাথে তারা ঘরে থাকে — কোনো কাটা নেই।',
            },
            safe_hostile_start: {
                title: 'প্রতিপক্ষের শুরু নিরাপদ',
                text: 'লাল সবুজের শুরু ঘরে নামল! প্রতিটি শুরু ঘর সবাইকে বাঁচায়।',
            },
            safe_home_stretch: {
                title: 'রঙিন হোম পথ',
                text: 'নিজের রঙিন পথে (৫১–৫৬) শত্রু ঢুকতে পারে না — ১০০% নিরাপদ।',
            },
        },
        rule_pairs_stacks: {
            stack_one_token: {
                title: '১ ঘুঁটি: খোলা লক্ষ্য',
                text: 'একা ঘুঁটির ঢাল নেই। ১ শত্রু ঘুঁটিই তাকে কেটে বেসে পাঠায়।',
            },
            stack_two_pair_shield: {
                title: '২ ঘুঁটি: নিরাপদ জোড়া',
                text: '২টি একই ঘুঁটি জোড়া গড়ে। ১ শত্রু (১ বনাম ২) তা ভাঙতে পারে না।',
            },
            stack_two_pair_attack: {
                title: '২ বনাম ২: জোড়া ভাঙা',
                text: 'লালের ১মটি অপেক্ষায়, ২য়টি এলো — ২ বনাম ২ দুটিকেই কাটে!',
            },
            stack_three_odd_one_out: {
                title: '৩ ঘুঁটি: শুধু ৩য়টি খোলা',
                text: '২টি জোড়া হয়ে নিরাপদ থাকে, ১ শত্রু শুধু ৩য় ঘুঁটি কাটে!',
            },
            stack_four_safe_vs_three: {
                title: '৪ ঘুঁটি: দ্বিগুণ ঢাল',
                text: '২টি পূর্ণ জোড়া। ৩ শত্রু (৩ বনাম ৪) মিলেও কাউকে কাটতে পারে না।',
            },
            stack_four_need_four: {
                title: '৪ বনাম ৪: পূর্ণ কাটা',
                text: '৪র্থ শত্রু এলে দুটি জোড়াই ভাঙে — সব ৪টি বেসে ফিরে যায়!',
            },
        },
        rule_abandoned_pair: {
            aband_contested_pair: {
                title: 'শত্রুর নিচে জোড়া',
                text: '১৫ ঘরে সবুজের পাশে লালের জোড়া। একসাথে থাকলে নিরাপদ।',
            },
            aband_split_move: {
                title: 'সঙ্গীকে একা ছাড়া',
                text: '৪ ও ২ দিয়ে ১টি সরালে অন্যটি সবুজের নিচে ঢাল হারায়।',
            },
            aband_turn_end_forfeit: {
                title: 'পালা শেষে বেসে ফেরত',
                text: 'শত্রুর নিচে একা পড়ে থাকা ঘুঁটি পালা শেষে বেসে ফেরে।',
            },
            aband_how_to_stay_safe: {
                title: 'কীভাবে নিরাপদ থাকবেন',
                text: 'দুটিকে একসাথে সরান (যেমন ৪ ও ৪) বা আগে শত্রুকে কাটুন।',
            },
        },
        rule_capture_quota_penalty: {
            quota_roll_obligations: {
                title: 'আবশ্যক কাটার কোটা',
                text: 'প্রতিটি বৈধ কাটা কোটায় যোগ হয়। লালের ৫ ও ২-এ ২টি কাটা আছে!',
            },
            quota_two_captures_needed: {
                title: 'সব সুযোগ ধরা থাকে',
                text: '৫ ও ২ দুটিই সবুজকে ধরছে। যেকোনোটি ছাড়লে জরিমানা হবে।',
            },
            quota_skip_warning: {
                title: 'কাটা মিস সতর্কতা',
                text: 'এড়ালে সতর্কতা আসে: ফিরে কাটুন বা ঝুঁকি নিয়ে চালিয়ে যান।',
            },
            quota_continue_miss: {
                title: 'কোটা উপেক্ষা করা',
                text: 'চালিয়ে যান চাপলে বাদ দেওয়া চাল আগে শেষ হবে।',
            },
            quota_penalty_popup: {
                title: 'জরিমানায় বেসে ফেরত',
                text: 'পালা শেষে নিয়ম ভাঙা প্রতিটি ঘুঁটি সরাসরি বেসে ফিরে যায়!',
            },
            quota_double_capture_win: {
                title: 'কেটে বোনাস নিন',
                text: 'সব কাটা সম্পন্ন করলে জরিমানা নেই ও বোনাস পালা মেলে!',
            },
        },
        rule_save_your_token: {
            save_incoming_attack: {
                title: 'লালের ওপর আক্রমণ',
                text: 'সবুজ ৩ ও ১ ফেলেছে। লোকাল/AI খেলায় ঘুঁটি বাঁচাতে পারবেন!',
            },
            save_popup_frozen: {
                title: 'ঘুঁটি বাঁচান (১২ সে.)',
                text: '২ / ২ ঢাল ও ১২ সে. (স্থির) দেখায়। ফ্রি বাঁচান ট্যাপ করুন।',
            },
            save_free_used: {
                title: 'ফ্রি ঢালে বেঁচেছে!',
                text: '১ / ২ ঢাল বাকি। কাটা আটকে গেছে, সবুজের বোনাস নেই!',
            },
            save_no_bonus_turn: {
                title: 'আক্রমণকারীর বোনাস নেই',
                text: 'সবুজ বাকি ১ খেলে পালা দেয়। লাল ৪২ ঘরে নিরাপদ থাকল।',
            },
        },
        rule_gul_or_pass: {
            gul_lone_runner: {
                title: 'একমাত্র সক্রিয় ঘুঁটি',
                text: 'লালের ১টি ঘুঁটি ৫২ ঘরে, ৩টি বেসে। ৩ ও ১-এ ৫৬ পৌঁছায়।',
            },
            gul_prompt_open: {
                title: 'গুল নাকি পাস?',
                text: 'কেন্দ্রে ঢোকার আগে বেছে নিন: গুল (+১ পালা) বা পাস।',
            },
            gul_pass_result: {
                title: 'পাস ও অটো-পাস',
                text: 'পাসে লাল ৫২ ঘরেই থাকে। সময় শেষ হলেও অটো-পাস হয়!',
            },
            gul_final_token_seed: {
                title: '৪র্থ ও শেষ ঘুঁটি',
                text: '৩টি কেন্দ্রে আছে, ১টি ৫২ ঘরে (৩ ও ১) — জয়ের ঘুঁটি!',
            },
            gul_final_no_prompt_win: {
                title: 'শেষে প্রশ্ন আসে না',
                text: '৪র্থ ঘুঁটি গুল বা পাস ছাড়াই জেতে! (শুধু ডেমো প্রিভিউ)',
            },
        },
        rule_lucky7_and_wish: {
            lucky7_eligible: {
                title: 'লাকি সেভেন কখন চলে',
                text: 'খোলা পথে ঘুঁটি না থেকে বেসে থাকলে ৭ যোগফল ৬+৬ হয়!',
            },
            lucky7_convert_popup: {
                title: '4 + 3 হলো 6 + 6!',
                text: 'লাল ৪ ও ৩ (যোগ ৭) ফেলল। ছক্কা সাথে সাথে ডাবল ৬ হয়ে গেল!',
            },
            wish_pill_cooldown: {
                title: 'উইশ: ৪ চালের অপেক্ষা',
                text: '৬+৬ বাদে যেকোনো জোড়া বাছুন। বদলালে ৪ চাল অপেক্ষা লাগে।',
            },
            wish_pill_ready: {
                title: 'উইশ তৈরি (১ বার)',
                text: '৪ চাল পর খোলে — এখানে শুধু প্রিভিউ, কোনো বিজ্ঞাপন নেই।',
            },
            wish_pill_locked: {
                title: 'লকড: আর উইশ নেই',
                text: 'ম্যাচে একবার ব্যবহারের পর পরের খেলা পর্যন্ত লক থাকে।',
            },
        },
        rule_colored_path_win: {
            colwin_almost_there: {
                title: 'রঙিন পথে জয়ের লক্ষ্য',
                text: 'সবাইকে ৫৬ লাগবে না — ৪টি ঘুঁটি ৫১–৫৬ এলেই জয়!',
            },
            colwin_enter_colored_path: {
                title: '৪র্থ ঘুঁটি পথে ঢুকল',
                text: 'লাল ২+৩ দিয়ে ৪৯ থেকে ৫৪-তে গেল: ৫৪, ৫২, ৫৬, ৫৬!',
            },
            colwin_instant_demo_win: {
                title: 'তাৎক্ষণিক ডেমো উৎসব',
                text: '৪টিই ৫১+ ঘরে, লাল জিতেছে! স্কোর বা র‍্যাঙ্ক বদলায় না।',
            },
        },
        rule_rivalry: {
            rivalry_heat_tier: {
                title: 'লিডার চাপ (৫৮%+)',
                text: '৫৮%+ (বা ৩৫%+ ও ১৫%+ লিড) হলে চাপ বাড়ে ও সবাই তাড়া করে!',
            },
            rivalry_dethrone_tier: {
                title: 'লিডার পতন (৭৮%+)',
                text: '৭৮%+ (বা ৫৫%+ ও ২২%+ লিড) হলে লক্ষ্য স্থির ব্যানার আসে!',
            },
            rivalry_leader_hit: {
                title: 'লিডারে আঘাত',
                text: 'সবুজ লালকে কাটলে লিডার পতিত ব্যানার চালু হয়!',
            },
            rivalry_grudge_payback: {
                title: 'পাল্টা প্রতিশোধ',
                text: 'কাটা পড়া খেলোয়াড় ক্ষোভ রাখে। পাল্টা কাটলে প্রতিশোধ আসে!',
            },
        },
        rule_turn_timer: {
            timer_colors_calm: {
                title: 'টাইমার রিং: সবুজ',
                text: 'টাইমার (৬০/৯০/১২০ সে.) চালু থাকলে বেশি সময় সবুজ থাকে।',
            },
            timer_warning_critical: {
                title: 'হলুদ ও লাল সতর্কতা',
                text: '২৫ সে. নিচে হলুদ; ১০ সে. নিচে লাল জ্বলে। ডেমোতে থামে না।',
            },
            timer_gul_autopass: {
                title: 'সময় শেষে অটো-পাস',
                text: 'গুল বা পাস খোলা থাকায় সময় শেষ হলে আপনাআপনি পাস হয়।',
            },
        },
    },
    fa: {
        howto_basics: {
            basics_base_yard: {
                title: 'پایگاه شما',
                text: 'هر بازیکن ۴ مهره در پایگاه دارد. برای خروج ۶ بیاورید.',
            },
            basics_roll_six: {
                title: 'انداختن دو تاس',
                text: 'در نوبتتان هر دو تاس را بیندازید. قرمز ۶ و ۳ آورد و آزاد شد.',
            },
            basics_exit_base: {
                title: 'ورود به خانه شروع',
                text: 'با ۶ مهره را به خانه شروع رنگی ببرید — این خانه امن است.',
            },
            basics_capture_enemy: {
                title: 'زدن و نوبت اضافه',
                text: 'با ۳ سبز را بزنید تا به پایگاه برگردد و +۱ نوبت بگیرید!',
            },
            basics_safe_star: {
                title: 'خانه‌های ستاره امن',
                text: 'ستاره‌ها از همه مهره‌ها محافظت می‌کنند و زده نمی‌شوید.',
            },
            basics_home_stretch: {
                title: 'مسیر رنگی پایانی',
                text: 'پس از دور کامل وارد مسیر رنگی شوید — کاملاً ایمن از رقبا.',
            },
            basics_center_home: {
                title: 'مرکز و پیروزی',
                text: 'هر ۴ مهره را به مسیر رنگی یا مرکز (۵۶) برسانید تا ببرید!',
            },
        },
        rule_exit_double6: {
            exit_need_six: {
                title: 'نیاز به ۶ برای خروج',
                text: '۶ نیامد (۴ و ۲). بدون حداقل یک ۶ مهره‌ای خارج نمی‌شود.',
            },
            exit_single_six: {
                title: 'تک ۶ فقط یک مهره',
                text: 'یک ۶ مهره را به شروع می‌آورد و ۳ مصرف می‌شود؛ بی‌جایزه.',
            },
            exit_roll_double6: {
                title: 'جفت ۶ آوردید!',
                text: 'جفت ۶ هم‌زمان دو مهره را آزاد می‌کند و نوبت اضافه می‌دهد.',
            },
            exit_deploy_two: {
                title: 'ورود دو مهره هم‌زمان',
                text: 'هر دو ۶ دو مهره قرمز دیگر را با هم به خانه شروع می‌برند.',
            },
            exit_unlimited_bonus: {
                title: 'جفت ۶ نامحدود',
                text: 'هر جفت ۶ دوباره تاس جایزه می‌دهد — بدون محدودیت سه بار!',
            },
        },
        rule_capture_bonus: {
            cap_safe_vs_open: {
                title: 'ستاره امن و خانه باز',
                text: 'زرد روی ستاره (۸) امن است، اما سبز در خانه ۹ بی‌دفاع است.',
            },
            cap_roll_five: {
                title: 'زدن اجباری',
                text: 'قرمز ۵ و ۲ آورد. سبز ۵ خانه جلوتر و باز است؛ زدن الزامی است!',
            },
            cap_land_and_return: {
                title: 'زدن و بازگشت به پایگاه',
                text: 'قرمز با ۵ سبز را به پایگاه می‌فرستد و نوبت اضافه می‌گیرد.',
            },
            cap_bonus_roll: {
                title: 'مصرف تاس دوم و جایزه',
                text: 'پس از بازی عدد ۲، قرمز فوراً تاس اضافه خود را می‌اندازد!',
            },
        },
        rule_poora_total: {
            poora_roll_4_2: {
                title: 'قانون استفاده کامل از تاس',
                text: 'قرمز ۷ خانه تا مرکز دارد و ۴ و ۲ آورد. باید هر دو بازی شوند.',
            },
            poora_single_blocked: {
                title: 'سوختن تاس دوم ممنوع',
                text: 'تک ۴ (روی ۵۳) عدد ۲ را می‌سوزاند؛ تک ۲ عدد ۴ را!',
            },
            poora_combined_sprint: {
                title: 'مجموع دو تاس (4 + 2 = 6)',
                text: 'با دوبار ضربه هر ۶ خانه تا ۵۵ بروید و هر دو تاس مصرف شوند.',
            },
            poora_pair_order: {
                title: 'دو مهره و ترتیب درست',
                text: 'مهره‌ها در ۵۲ و ۵۴ با ۳ و ۲. فقط یک ترتیب هر دو را خرج می‌کند.',
            },
            poora_spend_both: {
                title: 'مصرف هر دو تاس با هم',
                text: 'مهره ۱ با ۳ به ۵۵ و مهره ۲ با ۲ به مرکز (۵۶) می‌رود!',
            },
        },
        rule_safe_squares: {
            safe_start_squares: {
                title: 'خانه‌های شروع رنگی',
                text: 'خانه شروع هر بازیکن امن است و هیچ مهره‌ای زده نمی‌شود.',
            },
            safe_star_squares: {
                title: 'ستاره‌های امن (★)',
                text: '۴ ستاره مسیر از همه مهره‌های دوست و دشمن محافظت می‌کنند.',
            },
            safe_shared_landing: {
                title: 'هم‌خانگی بدون زدن',
                text: 'قرمز ۴ خانه روی ستاره کنار سبز می‌رود. هر دو امن می‌مانند.',
            },
            safe_hostile_start: {
                title: 'شروع حریف هم امن است',
                text: 'قرمز روی شروع سبز می‌نشیند! همه شروع‌ها ایمن هستند.',
            },
            safe_home_stretch: {
                title: 'مسیر رنگی پایانی',
                text: 'در مسیر رنگی خود (۵۱–۵۶) رقیب وارد نمی‌شود — ۱۰۰٪ امن.',
            },
        },
        rule_pairs_stacks: {
            stack_one_token: {
                title: '۱ مهره: هدف بی‌دفاع',
                text: 'مهره تنها سپر ندارد و با ۱ مهره دشمن زده و برگردانده می‌شود.',
            },
            stack_two_pair_shield: {
                title: '۲ مهره: جفت محافظت‌شده',
                text: '۲ مهره هم‌رنگ جفت می‌سازند؛ ۱ مهاجم نمی‌تواند آن را بزند.',
            },
            stack_two_pair_attack: {
                title: '۲ به ۲: شکستن جفت',
                text: 'مهره اول منتظر می‌ماند و دومی می‌رسد — هر دو سبز زده می‌شوند!',
            },
            stack_three_odd_one_out: {
                title: '۳ مهره: سومی بی‌دفاع',
                text: '۲ مهره جفت می‌مانند و ۱ مهاجم فقط مهره سوم را می‌زند!',
            },
            stack_four_safe_vs_three: {
                title: '۴ مهره: دو جفت سپر',
                text: 'حتی ۳ مهاجم (۳ به ۴) نمی‌توانند از دسته ۴تایی مهره‌ای بزنند.',
            },
            stack_four_need_four: {
                title: '۴ به ۴: زدن کامل دسته',
                text: 'چهارمین مهاجم هر دو جفت را می‌شکند و هر ۴ به پایگاه می‌روند!',
            },
        },
        rule_abandoned_pair: {
            aband_contested_pair: {
                title: 'جفت زیر پای حریف',
                text: 'قرمز روی خانه ۱۵ کنار سبز جفت دارد. با هم ایمن می‌مانند.',
            },
            aband_split_move: {
                title: 'تنها گذاشتن هم‌تیمی',
                text: 'قرمز یکی را با ۴ و ۲ می‌برد؛ دومی سپر جفتش را از دست می‌دهد.',
            },
            aband_turn_end_forfeit: {
                title: 'بازگشت خودکار مهره تنها',
                text: 'پایان نوبت، مهره رهاشده زیر دشمن بی‌جایزه به پایگاه برمی‌گردد.',
            },
            aband_how_to_stay_safe: {
                title: 'چگونه ایمن بمانید',
                text: 'هر دو را با هم ببرید (مثل ۴ و ۴) یا اول دشمن را بزنید.',
            },
        },
        rule_capture_quota_penalty: {
            quota_roll_obligations: {
                title: 'سهمیه زدن اجباری',
                text: 'هر زدن مجاز حساب می‌شود. قرمز با ۵ و ۲ دو فرصت زدن دارد!',
            },
            quota_two_captures_needed: {
                title: 'ثبت همه فرصت‌ها',
                text: 'هر دو مهره (۵ و ۲) سبز را تهدید می‌کنند؛ رد کردن جریمه دارد.',
            },
            quota_skip_warning: {
                title: 'هشدار زدن جاافتاده',
                text: 'رد شدن هشدار می‌دهد: بازگشت برای زدن یا ادامه با ریسک.',
            },
            quota_continue_miss: {
                title: 'نادیده گرفتن سهمیه',
                text: 'اگر ادامه را بزنید، حرکت جاافتاده پیش از جریمه انجام می‌شود.',
            },
            quota_penalty_popup: {
                title: 'جریمه بازگشت به پایگاه',
                text: 'پایان نوبت، هر مهره متخلف چشمک می‌زند و به پایگاه برمی‌گردد!',
            },
            quota_double_capture_win: {
                title: 'بزنید و جایزه بگیرید',
                text: 'با انجام همه زدن‌ها جریمه‌ای نیست و نوبت اضافه می‌گیرید!',
            },
        },
        rule_save_your_token: {
            save_incoming_attack: {
                title: 'حمله نزدیک به قرمز',
                text: 'سبز ۳ و ۱ آورد. در بازی محلی/هوش مصنوعی سپر نجات فعال است!',
            },
            save_popup_frozen: {
                title: 'نجات مهره (۱۲ ثانیه)',
                text: 'نشان ۲ / ۲ سپر و ۱۲ ثانیه ثابت است. نجات رایگان را بزنید.',
            },
            save_free_used: {
                title: 'با سپر رایگان نجات یافت!',
                text: '۱ / ۲ سپر باقی است. زدن متوقف شد و سبز جایزه نمی‌گیرد!',
            },
            save_no_bonus_turn: {
                title: 'بدون نوبت اضافه',
                text: 'سبز عدد ۱ را تمام می‌کند و نوبت می‌گذرد. قرمز در ۴۲ امن ماند.',
            },
        },
        rule_gul_or_pass: {
            gul_lone_runner: {
                title: 'تنها مهره فعال',
                text: 'قرمز ۱ مهره در ۵۲ و ۳ در پایگاه دارد. با ۳ و ۱ به ۵۶ می‌رسد.',
            },
            gul_prompt_open: {
                title: 'گُل یا پاس؟',
                text: 'پیش از مرکز انتخاب کنید: گُل (+۱ نوبت) یا پاس روی مسیر.',
            },
            gul_pass_result: {
                title: 'نتیجه پاس و پاس خودکار',
                text: 'پاس قرمز را روی ۵۲ می‌گذارد. پایان زمان هم خودکار پاس می‌دهد!',
            },
            gul_final_token_seed: {
                title: 'مهره چهارم و پایانی',
                text: '۳ مهره در مرکزند و ۱ روی ۵۲ با ۳ و ۱ — آخرین مهره پیروزی!',
            },
            gul_final_no_prompt_win: {
                title: 'آخری بدون پرسش می‌برد',
                text: 'مهره چهارم بدون گُل یا پاس کامل می‌شود! (فقط پیش‌نمایش دمو)',
            },
        },
        rule_lucky7_and_wish: {
            lucky7_eligible: {
                title: 'شرط هفتِ شانس',
                text: 'بدون مهره در مسیر باز و با مهره در پایگاه، جمع ۷ می‌شود ۶+۶!',
            },
            lucky7_convert_popup: {
                title: '4 + 3 تبدیل به 6 + 6!',
                text: 'قرمز ۴ و ۳ (جمع ۷) آورد و تاس‌ها خودکار جفت ۶ شدند!',
            },
            wish_pill_cooldown: {
                title: 'آرزو: ۴ تاس انتظار',
                text: 'هر جفت به‌جز ۶+۶ را برگزینید؛ تغییر آن ۴ تاس انتظار دارد.',
            },
            wish_pill_ready: {
                title: 'آرزو آماده (۱ بار)',
                text: 'پس از ۴ تاس باز می‌شود — اینجا فقط نمایش بدون تبلیغ است.',
            },
            wish_pill_locked: {
                title: 'قفل شد: آرزو تمام',
                text: 'پس از استفاده در این دست، تا بازی بعدی قفل می‌ماند.',
            },
        },
        rule_colored_path_win: {
            colwin_almost_there: {
                title: 'هدف برد در مسیر رنگی',
                text: 'لازم نیست همه روی ۵۶ باشند؛ ۴ مهره روی ۵۱–۵۶ کافی است!',
            },
            colwin_enter_colored_path: {
                title: 'ورود مهره چهارم',
                text: 'قرمز با ۲+۳ از ۴۹ به ۵۴ می‌رود: هر ۴ روی ۵۴، ۵۲، ۵۶، ۵۶!',
            },
            colwin_instant_demo_win: {
                title: 'جشن پیش‌نمایش دمو',
                text: 'هر ۴ مهره بالای ۵۱ رفتند و قرمز برد! آماری ذخیره نمی‌شود.',
            },
        },
        rule_rivalry: {
            rivalry_heat_tier: {
                title: 'فشار رقابت (۵۸٪+)',
                text: 'در ۵۸٪+ (یا ۳۵٪+ با ۱۵٪ برتری)، رقبا فشار را بالا می‌برند!',
            },
            rivalry_dethrone_tier: {
                title: 'توقف پیشتاز (۷۸٪+)',
                text: 'در ۷۸٪+ (یا ۵۵٪+ با ۲۲٪)، اعلان هدف قفل شد همه را خبر می‌دهد!',
            },
            rivalry_leader_hit: {
                title: 'ضربه به پیشتاز',
                text: 'سبز مهره قرمز را می‌زند و اعلان پیشتاز متوقف شد می‌آید!',
            },
            rivalry_grudge_payback: {
                title: 'تلافی و انتقام',
                text: 'بازیکن زده‌شده کینه نگه می‌دارد؛ زدن متقابل اعلان انتقام دارد!',
            },
        },
        rule_turn_timer: {
            timer_colors_calm: {
                title: 'حلقه زمان: سبز',
                text: 'با زمان‌سنج (۶۰/۹۰/۱۲۰ ثانیه)، وقت کافی سبز است (بی‌قفل).',
            },
            timer_warning_critical: {
                title: 'زرد و قرمز چشمک‌زن',
                text: 'زیر ۲۵ ثانیه زرد و زیر ۱۰ قرمز می‌شود؛ در دمو قطع نمی‌شود.',
            },
            timer_gul_autopass: {
                title: 'پاس خودکار در گُل',
                text: 'اگر زمان هنگام گُل یا پاس تمام شود، بازی خودکار پاس می‌دهد.',
            },
        },
    },
    ja: {
        howto_basics: {
            basics_base_yard: {
                title: '自分のベース',
                text: '各自4個のコマで開始します。6を出すと外に出せます。',
            },
            basics_roll_six: {
                title: 'サイコロ2個を振る',
                text: '自分の番で2個振ります。赤は6と3が出て出撃可能です。',
            },
            basics_exit_base: {
                title: 'スタートへ出す',
                text: '6を使って色の付いたスタート（安全マス）に出ます。',
            },
            basics_capture_enemy: {
                title: '捕獲とボーナス',
                text: '3で緑を踏むとベースへ戻り、+1ボーナスを獲得します！',
            },
            basics_safe_star: {
                title: 'スター安全マス',
                text: 'スター上のコマは守られ、相手に捕獲されません。',
            },
            basics_home_stretch: {
                title: 'ホームロード',
                text: '外周を回ると自分の色の道へ入ります。ここは安全です。',
            },
            basics_center_home: {
                title: 'センターと勝利',
                text: '4個すべてを色の道かセンター(56)に入れれば勝利です！',
            },
        },
        rule_exit_double6: {
            exit_need_six: {
                title: '出るには6が必要',
                text: '4と2で6がありません。6がないとベースから出られません。',
            },
            exit_single_six: {
                title: '6が1つで1個出撃',
                text: '6で1個出し、次に3を進みます。追加の振りはありません。',
            },
            exit_roll_double6: {
                title: 'ゾロ目6！',
                text: 'ゾロ目6は2個まとめて出せ、ボーナスも確定します。',
            },
            exit_deploy_two: {
                title: '2個まとめて出撃',
                text: '両方の6で赤のコマ2個をスタートへ一緒に出します。',
            },
            exit_unlimited_bonus: {
                title: '無制限のゾロ目6',
                text: 'ゾロ目6は毎回ボーナス付与。3回連続の制限はありません！',
            },
        },
        rule_capture_bonus: {
            cap_safe_vs_open: {
                title: 'スターと通常マス',
                text: '黄はスター(8)で安全ですが、緑は9マスで無防備です。',
            },
            cap_roll_five: {
                title: '必須の捕獲',
                text: '赤は5と2。緑は5マス先の通常マスのため捕獲必須です！',
            },
            cap_land_and_return: {
                title: '捕獲して送還',
                text: '5で緑をベースに返し、赤がボーナスを得ます。',
            },
            cap_bonus_roll: {
                title: '残りとボーナス振り',
                text: '残りの2を進めたあと、すぐボーナス振りが始まります！',
            },
        },
        rule_poora_total: {
            poora_roll_4_2: {
                title: '全目使用ルール',
                text: 'センターまで残り7で4と2。可能なら両方使う必要があります。',
            },
            poora_single_blocked: {
                title: '片方が詰まる手は不可',
                text: '4だけ(53)は2が詰まり、2だけ(51)は4が詰まります！',
            },
            poora_combined_sprint: {
                title: '合計移動 (4 + 2 = 6)',
                text: 'ダブルタップで6マス進み55へ。両方きれいに消化します。',
            },
            poora_pair_order: {
                title: '2コマと正しい順番',
                text: '52と54にコマがあり3と2。1つの順番だけ両方使えます。',
            },
            poora_spend_both: {
                title: '2個とも使い切る',
                text: '1個目が3で55、2個目が2でセンター(56)に入ります！',
            },
        },
        rule_safe_squares: {
            safe_start_squares: {
                title: '色のスタートマス',
                text: '各プレイヤーのスタートは安全で、誰のコマも捕獲不可です。',
            },
            safe_star_squares: {
                title: 'スター安全マス (★)',
                text: '4つのスターは味方も相手もすべてのコマを守ります。',
            },
            safe_shared_landing: {
                title: '捕獲なしで同居',
                text: '赤が4進んで緑と同じスターへ。安全に共有できます。',
            },
            safe_hostile_start: {
                title: '相手のスタートも安全',
                text: '赤が緑のスタートに着地。どのスタートも全員安全です。',
            },
            safe_home_stretch: {
                title: '色のホームロード',
                text: '自分の色の道(51–56)には相手が入れず100%安全です。',
            },
        },
        rule_pairs_stacks: {
            stack_one_token: {
                title: '1個：無防備なコマ',
                text: '単独コマに盾はなく、1個の相手で捕獲されます。',
            },
            stack_two_pair_shield: {
                title: '2個：安全なペア',
                text: '同じ2個でペア成立。1個(1対2)では突破できません。',
            },
            stack_two_pair_attack: {
                title: '2対2：ペア突破',
                text: '1個目が待ち、2個目が到着して緑2個を同時捕獲します！',
            },
            stack_three_odd_one_out: {
                title: '3個：3個目だけ露出',
                text: '2個はペアで守られ、1個は余った3個目だけ捕獲します！',
            },
            stack_four_safe_vs_three: {
                title: '4個：ダブル盾',
                text: '2組のペアなので、3個(3対4)でも捕獲されません。',
            },
            stack_four_need_four: {
                title: '4対4：全個捕獲',
                text: '4個目の攻撃で両ペアを突破し、全4個をベースへ戻します！',
            },
        },
        rule_abandoned_pair: {
            aband_contested_pair: {
                title: '敵と並ぶペア',
                text: '赤は15で緑とペア維持中。2個そろえば安全です。',
            },
            aband_split_move: {
                title: '相方を置いて移動',
                text: '4と2で1個だけ離れると、残りは盾を失います。',
            },
            aband_turn_end_forfeit: {
                title: '放置コマの自動返却',
                text: 'ターン終了時、敵の下に残った単独コマはベースへ戻ります。',
            },
            aband_how_to_stay_safe: {
                title: '安全に保つ方法',
                text: '4と4のように2個同時に動かすか、先に相手を捕獲します。',
            },
        },
        rule_capture_quota_penalty: {
            quota_roll_obligations: {
                title: '捕獲ノルマのルール',
                text: '可能な捕獲は義務になります。赤は5と2で2回必要です！',
            },
            quota_two_captures_needed: {
                title: '全候補をカウント',
                text: '5と2の両方が緑を狙えます。逃すとペナルティです。',
            },
            quota_skip_warning: {
                title: '捕獲忘れの警告',
                text: '通り過ぎると警告が出ます。戻るか危険を承知で進みます。',
            },
            quota_continue_miss: {
                title: 'ノルマを無視',
                text: '続行して終えると、飛ばした移動が先に完了します。',
            },
            quota_penalty_popup: {
                title: 'ペナルティで送還',
                text: 'ターン終了時、対象のコマが光ってベースへ戻されます！',
            },
            quota_double_capture_win: {
                title: '達成でボーナス獲得',
                text: 'すべて捕獲すれば罰則なしでボーナスを獲得できます！',
            },
        },
        rule_save_your_token: {
            save_incoming_attack: {
                title: '赤に捕獲の危機',
                text: '緑が3と1で接近。ローカル/AI戦なら盾で守れます！',
            },
            save_popup_frozen: {
                title: 'コマを守ろう (12秒)',
                text: '2 / 2 バッジと12秒表示（停止中）。無料保護を押します。',
            },
            save_free_used: {
                title: '無料シールド成功！',
                text: '残り1 / 2。捕獲を防ぎ、緑にボーナスは入りません！',
            },
            save_no_bonus_turn: {
                title: '攻撃側にボーナスなし',
                text: '緑は残りの1で終了。赤は42マスで無事に残ります。',
            },
        },
        rule_gul_or_pass: {
            gul_lone_runner: {
                title: '唯一の現役コマ',
                text: '赤は52に1個、ベースに3個。3と1でセンター(56)へ届きます。',
            },
            gul_prompt_open: {
                title: 'ゴールかパスか？',
                text: '入る前に選択：ゴール(+1ターン)か安全にパスします。',
            },
            gul_pass_result: {
                title: 'パスと自動パス',
                text: 'パスで52に留まり両目を消費。時間切れも自動パスです！',
            },
            gul_final_token_seed: {
                title: '4個目の勝利コマ',
                text: 'すでに3個がセンター、残り1個が52で3と1が出ました！',
            },
            gul_final_no_prompt_win: {
                title: '最後は確認なし',
                text: '4個目は確認なしでそのまま勝利！（デモ表示のみ）',
            },
        },
        rule_lucky7_and_wish: {
            lucky7_eligible: {
                title: 'ラッキーセブンの条件',
                text: '通常道にコマがなくベースに1個以上なら、合計7が6+6に！',
            },
            lucky7_convert_popup: {
                title: '4 + 3 が 6 + 6 に！',
                text: '赤が4と3(合計7)を出し、ゾロ目6へ自動変換されます！',
            },
            wish_pill_cooldown: {
                title: 'ウィッシュ：4回待ち',
                text: '6+6以外の組を選択。変更すると4回分の待ちが始まります。',
            },
            wish_pill_ready: {
                title: 'ウィッシュ準備完了',
                text: '4回後に使用できます（デモでは広告や課金なし）。',
            },
            wish_pill_locked: {
                title: '使用済みロック',
                text: '1試合で1回使うと次の試合までロックされます。',
            },
        },
        rule_colored_path_win: {
            colwin_almost_there: {
                title: 'ホームロード勝利',
                text: '全部56は不要。4個すべて51–56へ入ればすぐ勝利です！',
            },
            colwin_enter_colored_path: {
                title: '4個目が道に進入',
                text: '赤が2+3で49から54へ。全員 54, 52, 56, 56 に揃いました！',
            },
            colwin_instant_demo_win: {
                title: 'デモ勝利表示',
                text: '全4個が51以上で赤の勝利！記録や順位は変わりません。',
            },
        },
        rule_rivalry: {
            rivalry_heat_tier: {
                title: '首位との接戦 (58%+)',
                text: '58%+(または35%+で15%差)で周囲が本気で追い上げます！',
            },
            rivalry_dethrone_tier: {
                title: '首位阻止 (78%+)',
                text: '78%+(または55%+で22%差)でターゲット補足が表示されます！',
            },
            rivalry_leader_hit: {
                title: '首位撃墜バナー',
                text: '緑が赤を捕獲すると首位撃墜バナーが出ます！',
            },
            rivalry_grudge_payback: {
                title: 'リベンジ達成バナー',
                text: '捕獲されると因縁が残り、やり返すとリベンジ達成です！',
            },
        },
        rule_turn_timer: {
            timer_colors_calm: {
                title: 'タイマー：緑（余裕）',
                text: 'タイマー(60/90/120秒)が十分あると緑です（デモは停止なし）。',
            },
            timer_warning_critical: {
                title: '黄と赤点滅',
                text: '25秒未満で黄、10秒未満で赤点滅。デモでは終了しません。',
            },
            timer_gul_autopass: {
                title: '確認中の自動パス',
                text: 'ゴールかパスの確認中に時間切れなら自動でパスします。',
            },
        },
    },
    ko: {
        howto_basics: {
            basics_base_yard: {
                title: '내 기지',
                text: '각 플레이어는 기지에 말 4개로 시작합니다. 6이 나오면 출발합니다.',
            },
            basics_roll_six: {
                title: '주사위 두 개 굴리기',
                text: '차례에 두 개를 굴립니다. 빨강이 6과 3이 나와 출발이 열렸습니다.',
            },
            basics_exit_base: {
                title: '시작 칸으로 출발',
                text: '6으로 말을 자기 색 시작 칸(안전 칸)에 꺼냅니다.',
            },
            basics_capture_enemy: {
                title: '잡기와 보너스 턴',
                text: '3으로 초록을 잡으면 기지로 돌려보내고 +1 보너스 턴을 얻습니다!',
            },
            basics_safe_star: {
                title: '별 안전 칸',
                text: '별 칸 위의 말은 보호되어 상대가 잡을 수 없습니다.',
            },
            basics_home_stretch: {
                title: '색상 홈 길',
                text: '외곽을 돈 뒤 자기 색 길로 들어갑니다. 상대는 들어올 수 없습니다.',
            },
            basics_center_home: {
                title: '센터 홈과 승리',
                text: '말 4개 모두 색상 길이나 센터(56)에 도착하면 승리합니다!',
            },
        },
        rule_exit_double6: {
            exit_need_six: {
                title: '출발에는 6이 필요',
                text: '4와 2로 6이 없습니다. 기지 말은 최소 한 개의 6이 있어야 나갑니다.',
            },
            exit_single_six: {
                title: '6 하나는 말 한 개',
                text: '6 하나로 1개를 꺼내고 3을 씁니다. 보너스 굴리기는 없습니다.',
            },
            exit_roll_double6: {
                title: '더블 6!',
                text: '더블 6은 말 두 개를 한 번에 꺼내고 보너스 턴을 보장합니다.',
            },
            exit_deploy_two: {
                title: '말 두 개 꺼내기',
                text: '두 개의 6으로 빨강 말 두 개를 시작 칸에 함께 놓습니다.',
            },
            exit_unlimited_bonus: {
                title: '무제한 더블 6',
                text: '더블 6마다 보너스 굴리기를 줍니다. 3회 연속 제한이 없습니다!',
            },
        },
        rule_capture_bonus: {
            cap_safe_vs_open: {
                title: '별 칸 vs 일반 칸',
                text: '노랑은 별(8)에서 안전하고, 초록은 9칸에 노출되어 있습니다.',
            },
            cap_roll_five: {
                title: '필수 잡기 굴리기',
                text: '빨강이 5와 2입니다. 5칸 앞 일반 칸의 초록을 꼭 잡아야 합니다!',
            },
            cap_land_and_return: {
                title: '잡고 기지로 복귀',
                text: '5로 초록을 잡아 기지로 보내고 보너스 턴을 얻습니다.',
            },
            cap_bonus_roll: {
                title: '남은 눈과 보너스',
                text: '남은 2를 쓴 뒤 바로 보너스 굴리기를 진행합니다!',
            },
        },
        rule_poora_total: {
            poora_roll_4_2: {
                title: '주사위 모두 쓰기 규칙',
                text: '센터까지 7칸 남고 4와 2입니다. 가능하면 둘 다 써야 합니다.',
            },
            poora_single_blocked: {
                title: '남은 눈 막기 금지',
                text: '4만 가면(53) 2가 남고, 2만 가면(51) 4가 못 쓰게 됩니다!',
            },
            poora_combined_sprint: {
                title: '합산 이동 (4 + 2 = 6)',
                text: '두 번 탭해 6칸을 55로 이동해 두 주사위를 깔끔히 씁니다.',
            },
            poora_pair_order: {
                title: '두 말과 올바른 순서',
                text: '52와 54에 말이 있고 3과 2입니다. 한 순서만 둘 다 씁니다.',
            },
            poora_spend_both: {
                title: '두 주사위 함께 사용',
                text: '1번 말은 3으로 55, 2번 말은 2로 센터(56)에 들어갑니다!',
            },
        },
        rule_safe_squares: {
            safe_start_squares: {
                title: '색상 시작 칸',
                text: '모든 시작 칸은 안전 칸이라 어떤 말도 잡히지 않습니다.',
            },
            safe_star_squares: {
                title: '별 안전 칸 (★)',
                text: '트랙의 별 4칸은 아군과 상대 말을 모두 보호합니다.',
            },
            safe_shared_landing: {
                title: '잡지 않고 함께 대기',
                text: '빨강이 4칸 가 초록과 별 칸에 섭니다. 모두 안전합니다.',
            },
            safe_hostile_start: {
                title: '상대 시작 칸도 안전',
                text: '빨강이 초록 시작 칸에 도착했습니다. 모든 색을 보호합니다.',
            },
            safe_home_stretch: {
                title: '색상 홈 길',
                text: '자기 색 홈 길(51–56)은 상대가 못 들어와 100% 안전합니다.',
            },
        },
        rule_pairs_stacks: {
            stack_one_token: {
                title: '1개: 노출된 목표',
                text: '혼자 있는 말은 방패가 없어 상대 1개에 바로 잡힙니다.',
            },
            stack_two_pair_shield: {
                title: '2개: 보호 페어',
                text: '같은 말 2개는 페어입니다. 1개(1 대 2)로는 못 잡습니다.',
            },
            stack_two_pair_attack: {
                title: '2 대 2: 페어 돌파',
                text: '첫 말이 기다리고 둘째가 와서 초록 2개를 모두 잡습니다!',
            },
            stack_three_odd_one_out: {
                title: '3개: 3번째만 노출',
                text: '2개는 페어로 남고, 공격 말 1개는 3번째만 잡습니다!',
            },
            stack_four_safe_vs_three: {
                title: '4개: 이중 페어 방패',
                text: '페어 2쌍이라 3개(3 대 4)가 와도 하나도 못 잡습니다.',
            },
            stack_four_need_four: {
                title: '4 대 4: 전체 잡기',
                text: '4번째 공격 말이 오면 4개 모두 기지로 돌려보냅니다!',
            },
        },
        rule_abandoned_pair: {
            aband_contested_pair: {
                title: '상대 아래 페어',
                text: '빨강이 15칸에서 초록과 함께 페어입니다. 둘이면 안전합니다.',
            },
            aband_split_move: {
                title: '짝을 혼자 남기기',
                text: '4와 2로 하나를 빼면 남은 말이 방패를 잃습니다.',
            },
            aband_turn_end_forfeit: {
                title: '턴 종료 자동 복귀',
                text: '상대 아래 혼자 남은 말은 보너스 없이 기지로 돌아갑니다.',
            },
            aband_how_to_stay_safe: {
                title: '안전하게 유지하기',
                text: '4와 4처럼 함께 이동하거나 먼저 상대를 잡으세요.',
            },
        },
        rule_capture_quota_penalty: {
            quota_roll_obligations: {
                title: '필수 잡기 할당량',
                text: '가능한 잡기는 할당량에 들어갑니다. 빨강은 5와 2로 2개입니다!',
            },
            quota_two_captures_needed: {
                title: '모든 후보 추적',
                text: '5와 2 모두 초록을 노립니다. 놓치면 페널티 위험이 있습니다.',
            },
            quota_skip_warning: {
                title: '잡기 누락 경고',
                text: '넘기면 경고창이 뜹니다. 돌아가 잡거나 감수하고 진행합니다.',
            },
            quota_continue_miss: {
                title: '할당량 무시',
                text: '계속하기를 누르면 넘긴 이동이 먼저 완료됩니다.',
            },
            quota_penalty_popup: {
                title: '페널티 기지 복귀',
                text: '턴 종료 시 위반한 말들이 깜빡이며 기지로 돌아갑니다!',
            },
            quota_double_capture_win: {
                title: '잡고 보너스 획득',
                text: '모든 필수 잡기를 마치면 페널티 없이 보너스 턴을 얻습니다!',
            },
        },
        rule_save_your_token: {
            save_incoming_attack: {
                title: '빨강 말 위험',
                text: '초록이 3과 1입니다. 로컬/AI 게임에서는 방패로 지킬 수 있습니다!',
            },
            save_popup_frozen: {
                title: '말 보호하기 (12초)',
                text: '2 / 2 배지와 12초가 표시됩니다(정지). 무료 보호를 누르세요.',
            },
            save_free_used: {
                title: '무료 방패로 보호!',
                text: '1 / 2 남음. 잡기가 막히고 초록은 보너스가 없습니다!',
            },
            save_no_bonus_turn: {
                title: '공격자 보너스 없음',
                text: '초록이 남은 1을 쓰고 넘깁니다. 빨강은 42칸에 안전합니다.',
            },
        },
        rule_gul_or_pass: {
            gul_lone_runner: {
                title: '유일한 활동 말',
                text: '52칸에 1개, 기지에 3개입니다. 3과 1이면 센터(56)에 닿습니다.',
            },
            gul_prompt_open: {
                title: '골 또는 패스?',
                text: '들어가기 전에 선택: 골(+1 턴) 또는 안전하게 패스합니다.',
            },
            gul_pass_result: {
                title: '패스와 자동 패스',
                text: '패스하면 52에 남고 주사위가 끝납니다. 시간 초과도 패스입니다!',
            },
            gul_final_token_seed: {
                title: '4번째 승리 말',
                text: '3개가 센터에 있고 1개가 52칸(3과 1)에 있습니다!',
            },
            gul_final_no_prompt_win: {
                title: '마지막은 확인 생략',
                text: '4번째 말은 확인 없이 바로 승리합니다!(데모 미리보기)',
            },
        },
        rule_lucky7_and_wish: {
            lucky7_eligible: {
                title: '럭키 세븐 조건',
                text: '일반 길에 말이 없고 기지에 1개 이상이면 합 7이 6+6이 됩니다!',
            },
            lucky7_convert_popup: {
                title: '4 + 3이 6 + 6으로!',
                text: '빨강이 4와 3(합 7)이 나와 즉시 더블 6으로 바뀝니다!',
            },
            wish_pill_cooldown: {
                title: '소원: 4회 대기',
                text: '6+6 외 원하는 눈을 고르세요. 변경 시 4회 대기합니다.',
            },
            wish_pill_ready: {
                title: '소원 준비 (1회)',
                text: '4회 후 열립니다(데모에서는 광고나 저장 변경 없음).',
            },
            wish_pill_locked: {
                title: '잠김: 소원 소진',
                text: '한 경기에서 1회 쓰면 다음 경기까지 잠깁니다.',
            },
        },
        rule_colored_path_win: {
            colwin_almost_there: {
                title: '색상 길 승리 목표',
                text: '모두 56일 필요 없습니다. 4개 모두 51–56이면 바로 승리!',
            },
            colwin_enter_colored_path: {
                title: '4번째 말 진입',
                text: '빨강이 2+3으로 49에서 54로! 모두 54, 52, 56, 56입니다!',
            },
            colwin_instant_demo_win: {
                title: '즉시 데모 축하',
                text: '4개 모두 51+ 도달로 승리! 기록이나 순위는 바뀌지 않습니다.',
            },
        },
        rule_rivalry: {
            rivalry_heat_tier: {
                title: '선두 추격 (58%+)',
                text: '58%+(또는 35%+ 15% 차)에서 상대들이 바짝 추격합니다!',
            },
            rivalry_dethrone_tier: {
                title: '선두 저지 (78%+)',
                text: '78%+(또는 55%+ 22% 차)에서 목표 포착 배너가 뜹니다!',
            },
            rivalry_leader_hit: {
                title: '선두 저지 배너',
                text: '초록이 빨강을 잡으면 선두 저지 배너가 뜹니다!',
            },
            rivalry_grudge_payback: {
                title: '복수 성공 배너',
                text: '잡힌 상대에게 원한이 생기며 되잡으면 복수 성공입니다!',
            },
        },
        rule_turn_timer: {
            timer_colors_calm: {
                title: '타이머 링: 초록',
                text: '타이머(60/90/120초)가 넉넉하면 초록입니다(데모는 미종료).',
            },
            timer_warning_critical: {
                title: '노랑과 빨강 깜빡임',
                text: '25초 아래 노랑, 10초 아래 빨강 깜빡임입니다.',
            },
            timer_gul_autopass: {
                title: '시간 초과 자동 패스',
                text: '골/패스 창에서 시간이 끝나면 자동으로 패스합니다.',
            },
        },
    },
};
