// Batch 3b translations (ta, te, vi) for all 66 Demo lesson steps,
// Demo-only popup/HUD/Play-All UI strings, and Demo-only notice/toast/banner messages.

import type { ActiveDemoLessonId } from './demoLessonData';
import type { DemoLessonStepDict } from './demoLessonText';
import type { DemoNoticeEntry, DemoUiTextDict } from './demoLessonTextBatch1';

export type Batch3bLang = 'ta' | 'te' | 'vi';

export const DEMO_UI_TEXT_BATCH3B: Record<Batch3bLang, DemoUiTextDict> = {
    ta: {
        penaltyTokenCount: '{n} காய்',
        saveSavedTitle: 'காய் காப்பாற்றப்பட்டது!',
        saveSavedBody: '{victim} இலவசக் கவசத்தில் பாதுகாப்பாக உள்ளது. {attacker}-க்கு போனஸ் இல்லை!',
        gulPassedTitle: 'பாஸ் செய்யப்பட்டது',
        gulPassedBody: '{n} பாஸ் செய்து 52-ல் இருந்தது. நேரம் முடிந்தாலும் தானாக பாஸ் ஆகும்!',
        coloredWinTitle: 'வண்ணப் பாதை வெற்றி!',
        coloredWinSub: '{n} • 4 காய்களும் 51–56 இல்',
        coloredWinBody: 'டெமோ முன்னோட்டம் மட்டும் — வெற்றித் திரை, தரவரிசை அல்லது சேமிப்பு இல்லை.',
        fourthWinTitle: '4வது காய் முடிந்தது!',
        fourthWinSub: 'குல்/பாஸ் கேள்வி தவிர்க்கப்பட்டது',
        fourthWinBody: 'கடைசி காய் நேரடியாக வெல்லும் (டெமோ முன்னோட்டம் மட்டும்).',
        gulAutoPassTitle: 'நேரம் முடிவு: தானாக பாஸ்',
        gulAutoPassSub: 'கடிகாரம் 0 வி. ஆனது',
        gulAutoPassBody: 'குல்/பாஸ் திறந்தபோது நேரம் முடிந்ததால் {n} தானாக பாஸ் செய்தது.',
        bonusTurnReady: '⭐ போனஸ் சுற்று தயார்',
        timerGreen: 'பச்சை',
        timerAmber: 'மஞ்சள்',
        timerRed: 'சிவப்பு',
        noMoreWish: '✓ விருப்பம் முடிந்தது',
        wishReady: '✨ விருப்பம் தயார்: {a}+{b}',
        wishWait: '✨ விருப்பம்: {a}+{b} • காத்திரு {cd}',
        wishLabel: '🌠 விருப்பம்: {a} + {b}',
        tierDethrone: 'வீழ்த்து',
        tierHeat: 'போட்டி',
        tierRace: 'பந்தயம்',
        playlistTitleCard: 'பாடம் {n} / {total}: {title}',
        playlistBadgePrefix: 'பாடம் {n}/{total}',
        playlistStepsSub: '{n} படிகள்',
        playlistSkipLesson: 'பாடத்தைத் தவிர்',
    },
    te: {
        penaltyTokenCount: '{n} కాయిన్(లు)',
        saveSavedTitle: 'కాయిన్ రక్షించబడింది!',
        saveSavedBody: '{victim} ఉచిత కవచంతో సురక్షితంగా ఉంది. {attacker}కు బోనస్ లేదు!',
        gulPassedTitle: 'పాస్ అయింది',
        gulPassedBody: '{n} పాస్ చేసి 52 వద్ద ఉంది. టైమ్ ముగిసినా ఆటో-పాస్ అవుతుంది!',
        coloredWinTitle: 'రంగు దారి విజయం!',
        coloredWinSub: '{n} • 4 కాయిన్లు 51–56 లో',
        coloredWinBody: 'ఇది డెమో ప్రివ్యూ మాత్రమే — అసలు విజయం, ర్యాంక్ లేదా సేవ్ లేదు.',
        fourthWinTitle: '4వ కాయిన్ పూర్తయింది!',
        fourthWinSub: 'గుల్/పాస్ ప్రశ్న దాటింది',
        fourthWinBody: 'చివరి కాయిన్ నేరుగా ముగుస్తుంది (డెమో ప్రివ్యూ మాత్రమే).',
        gulAutoPassTitle: 'సమయం ముగిసింది: ఆటో-పాస్',
        gulAutoPassSub: 'టైమర్ 0 సె.కి చేరింది',
        gulAutoPassBody: 'గుల్/పాస్ తెరిచినప్పుడు టైమ్ అయిపోయింది, {n} ఆటో-పాస్ చేసింది.',
        bonusTurnReady: '⭐ బోనస్ వంతు సిద్ధం',
        timerGreen: 'ఆకుపచ్చ',
        timerAmber: 'పసుపు',
        timerRed: 'ఎరుపు',
        noMoreWish: '✓ విష్ అయిపోయింది',
        wishReady: '✨ విష్ సిద్ధం: {a}+{b}',
        wishWait: '✨ విష్: {a}+{b} • వేచి {cd}',
        wishLabel: '🌠 విష్: {a} + {b}',
        tierDethrone: 'దించేయండి',
        tierHeat: 'పోటీ',
        tierRace: 'పరుగు',
        playlistTitleCard: 'పాఠం {n} / {total}: {title}',
        playlistBadgePrefix: 'పాఠం {n}/{total}',
        playlistStepsSub: '{n} దశలు',
        playlistSkipLesson: 'పాఠం దాటవేయి',
    },
    vi: {
        penaltyTokenCount: '{n} quân',
        saveSavedTitle: 'ĐÃ CỨU QUÂN!',
        saveSavedBody: '{victim} được bảo vệ miễn phí. {attacker} không có lượt thêm!',
        gulPassedTitle: 'ĐÃ BỎ QUA',
        gulPassedBody: '{n} bỏ qua và ở lại ô 52. Hết giờ cũng tự động bỏ qua!',
        coloredWinTitle: 'THẮNG ĐƯỜNG MÀU!',
        coloredWinSub: '{n} • Cả 4 quân ở 51–56',
        coloredWinBody: 'Chỉ xem trước demo — không hiện thắng thật, xếp hạng hay lưu dữ liệu.',
        fourthWinTitle: 'QUÂN THỨ 4 VỀ ĐÍCH!',
        fourthWinSub: 'Đã bỏ qua hỏi Vào đích / Bỏ qua',
        fourthWinBody: 'Quân thắng cuối cùng về đích ngay (chỉ xem trước demo).',
        gulAutoPassTitle: 'HẾT GIỜ: TỰ BỎ QUA',
        gulAutoPassSub: 'Đồng hồ về 0 giây',
        gulAutoPassBody: 'Hết giờ khi đang hỏi Vào đích hay Bỏ qua nên {n} tự bỏ qua.',
        bonusTurnReady: '⭐ Sẵn sàng lượt thêm',
        timerGreen: 'XANH LÁ',
        timerAmber: 'VÀNG',
        timerRed: 'ĐỎ NHÁY',
        noMoreWish: '✓ Hết lượt Ước',
        wishReady: '✨ Ước sẵn sàng: {a}+{b}',
        wishWait: '✨ Ước: {a}+{b} • Chờ {cd}',
        wishLabel: '🌠 Ước: {a} + {b}',
        tierDethrone: 'HẠ BỆ',
        tierHeat: 'GAY CẤN',
        tierRace: 'ĐUA',
        playlistTitleCard: 'Bài {n} / {total}: {title}',
        playlistBadgePrefix: 'Bài {n}/{total}',
        playlistStepsSub: '{n} bước',
        playlistSkipLesson: 'Bỏ qua bài',
    },
};

export const DEMO_NOTICE_TEXT_BATCH3B: Record<Batch3bLang, Record<string, DemoNoticeEntry>> = {
    ta: {
        basics_capture_enemy: { captureNotice: '⚔️ சிவப்பு பச்சையை வெட்டியது! +1 போனஸ்' },
        exit_need_six: { toastMessage: 'காயை வெளியே எடுக்க 6 போடவும்' },
        exit_unlimited_bonus: { toastMessage: 'இரட்டை 6! வரம்பற்ற போனஸ் உருட்டல்' },
        cap_roll_five: { captureNotice: '⚠️ வெட்டலாம்! கட்டாயம்: 1' },
        cap_land_and_return: { captureNotice: '⚔️ சிவப்பு பச்சையை வெட்டியது! +1 போனஸ்' },
        cap_bonus_roll: { toastMessage: 'வெட்டியதால் போனஸ் உருட்டல் திறந்தது!' },
        poora_single_blocked: { toastMessage: '2வது பகடை வீணாகும் ஒற்றை நகர்வு தடை' },
        poora_combined_sprint: { toastMessage: 'கூட்டு நகர்வு: 4 + 2 = 6 வண்ணப் பாதையில்!' },
        poora_spend_both: { toastMessage: 'இரண்டும் தீர்ந்தன: 3 -> 55 + 2 -> மையம்!' },
        safe_shared_landing: { toastMessage: 'பாதுகாப்பு நட்சத்திரம் — இரண்டும் பத்திரம்!' },
        safe_hostile_start: { toastMessage: '4 தொடக்கக் கட்டங்களும் பாதுகாப்பானவை' },
        stack_one_token: { captureNotice: '⚔️ 1 vs 1: தனி காய் உடனே வெட்டப்படும்!' },
        stack_two_pair_attack: { captureNotice: '⚔️ 2 vs 2! ஜோடி உடைந்தது (+1 போனஸ்)' },
        stack_three_odd_one_out: { captureNotice: '⚔️ 3 காய்: 1 எதிரி 3வது காயை மட்டுமே வெட்டும்!' },
        stack_four_safe_vs_three: { toastMessage: '4 காய் (2 ஜோடி): 3 எதிரியும் வெட்ட முடியாது!' },
        stack_four_need_four: { captureNotice: '⚔️ 4 vs 4! 4 காய்களும் அடித்தளத்திற்கு (+1 போனஸ்)' },
        aband_split_move: { toastMessage: '1 துணையை நகர்த்தினால் மற்றொன்று திறக்கும்!' },
        aband_how_to_stay_safe: { toastMessage: 'இரண்டும் 15-இல் இருந்து ஒன்றாக நகர்ந்தன!' },
        quota_roll_obligations: { captureNotice: '⚠️ கட்டாய வெட்டுகள்: 2' },
        quota_two_captures_needed: { captureNotice: '⚠️ கட்டாய வெட்டுகள்: 2' },
        quota_skip_warning: { captureNotice: '⚠️ கட்டாய வெட்டுகள்: 2' },
        quota_double_capture_win: { captureNotice: '⚔️ 2/2 வெட்டுகள் முடிந்தன! +1 போனஸ்' },
        save_free_used: { toastMessage: '🛡️ காப்பாற்றப்பட்டது! 1 / 2 கவசம் மீதி.' },
        save_no_bonus_turn: { toastMessage: 'பச்சை மீதி 1 ஆடியது — போனஸ் இல்லை!' },
        gul_pass_result: { toastMessage: '🛑 பாஸ்! சிவப்பு 52-ல் உள்ளது (நேரம் முடிந்தாலும் பாஸ்).' },
        gul_final_no_prompt_win: { toastMessage: '🏁 4வது காய் முடிந்தது — குல் கேள்வி இல்லை!' },
        wish_pill_locked: { toastMessage: '✓ விருப்பம் முடிந்தது — 1 முறை பயன்படுத்தப்பட்டது.' },
        rivalry_dethrone_tier: {
            rivalryBanner: {
                title: 'இலக்கு குறிக்கப்பட்டது • சிவப்பு (88%)',
                message: 'சிவப்பு 88%! வெல்வதற்கு முன் நிறுத்துங்கள்!',
            },
        },
        rivalry_leader_hit: {
            rivalryBanner: {
                title: 'முன்னணி வீழ்த்தப்பட்டது • பச்சை, சிவப்பை வெட்டியது',
                message: 'பச்சை முன்னணியை அடித்தளத்திற்கு அனுப்பியது!',
            },
        },
        rivalry_grudge_payback: {
            rivalryBanner: {
                title: 'பழிவாங்கல்! • சிவப்பு vs பச்சை',
                message: 'சிவப்பு பழிக்குப் பழியாக வெட்டியது!',
            },
        },
    },
    te: {
        basics_capture_enemy: { captureNotice: '⚔️ ఎరుపు ఆకుపచ్చను కొట్టింది! +1 బోనస్' },
        exit_need_six: { toastMessage: 'బేస్ నుండి బయటకు రావడానికి 6 వేయండి' },
        exit_unlimited_bonus: { toastMessage: 'డబుల్ 6! పరిమితి లేని బోనస్!' },
        cap_roll_five: { captureNotice: '⚠️ క్యాప్చర్ ఉంది! తప్పనిసరి: 1' },
        cap_land_and_return: { captureNotice: '⚔️ ఎరుపు ఆకుపచ్చను కొట్టింది! +1 బోనస్' },
        cap_bonus_roll: { toastMessage: 'క్యాప్చర్‌తో బోనస్ రోల్ తెరిచింది!' },
        poora_single_blocked: { toastMessage: '2వ పాచిక నిలిపే ఒంటరి కదలిక నిషేధం' },
        poora_combined_sprint: { toastMessage: 'మొత్తం: 4 + 2 = 6 రంగు దారిలోకి!' },
        poora_spend_both: { toastMessage: 'రెండూ వాడారు: 3->55 + 2->సెంటర్!' },
        safe_shared_landing: { toastMessage: 'సురక్షిత నక్షత్రం — రెండూ సురక్షితం!' },
        safe_hostile_start: { toastMessage: '4 ప్రారంభ గడులు అందరికీ సురక్షితం' },
        stack_one_token: { captureNotice: '⚔️ 1 vs 1: ఒంటరి కాయిన్ వెంటనే ఔట్!' },
        stack_two_pair_attack: { captureNotice: '⚔️ 2 vs 2! జోడీ విరిగింది (+1 బోనస్)' },
        stack_three_odd_one_out: { captureNotice: '⚔️ 3 కాయిన్లు: 1 దాడి 3వ దానినే కొడుతుంది!' },
        stack_four_safe_vs_three: { toastMessage: '4 కాయిన్లు (2 జోడీలు): 3 కూడా కొట్టలేవు!' },
        stack_four_need_four: { captureNotice: '⚔️ 4 vs 4! మొత్తం 4 బేస్‌కు (+1 బోనస్)' },
        aband_split_move: { toastMessage: '1 జతదారు వెళ్తే మరొకటి రక్షణ కోల్పోతుంది!' },
        aband_how_to_stay_safe: { toastMessage: 'రెండూ 15 నుండి కలిపి వెళ్లాయి — సురక్షితం!' },
        quota_roll_obligations: { captureNotice: '⚠️ తప్పనిసరి క్యాప్చర్లు: 2' },
        quota_two_captures_needed: { captureNotice: '⚠️ తప్పనిసరి క్యాప్చర్లు: 2' },
        quota_skip_warning: { captureNotice: '⚠️ తప్పనిసరి క్యాప్చర్లు: 2' },
        quota_double_capture_win: { captureNotice: '⚔️ 2/2 క్యాప్చర్లు పూర్తి! +1 బోనస్' },
        save_free_used: { toastMessage: '🛡️ రక్షించింది! 1 / 2 కవచం మిగిలింది.' },
        save_no_bonus_turn: { toastMessage: 'ఆకుపచ్చ మిగిలిన 1 ఆడింది — బోనస్ లేదు!' },
        gul_pass_result: { toastMessage: '🛑 పాస్! ఎరుపు 52 వద్ద ఉంది (టైమ్ ముగిసినా పాస్).' },
        gul_final_no_prompt_win: { toastMessage: '🏁 4వ కాయిన్ పూర్తి — గుల్ ప్రశ్న లేదు!' },
        wish_pill_locked: { toastMessage: '✓ విష్ అయిపోయింది — 1 సారి వాడారు (డెమో).' },
        rivalry_dethrone_tier: {
            rivalryBanner: {
                title: 'లక్ష్యం లాక్ అయింది • ఎరుపు (88%)',
                message: 'ఎరుపు 88%! గెలిచే ముందు ఆపండి!',
            },
        },
        rivalry_leader_hit: {
            rivalryBanner: {
                title: 'లీడర్ పడిపోయారు • ఆకుపచ్చ, ఎరుపును కొట్టారు',
                message: 'ఆకుపచ్చ లీడర్‌ను బేస్‌కు పంపారు!',
            },
        },
        rivalry_grudge_payback: {
            rivalryBanner: {
                title: 'ప్రతీకారం! • ఎరుపు VS ఆకుపచ్చ',
                message: 'ఎరుపు తిరిగి కొట్టి ప్రతీకారం తీర్చుకుంది!',
            },
        },
    },
    vi: {
        basics_capture_enemy: { captureNotice: '⚔️ Đỏ đã ăn Xanh lá! +1 lượt thêm' },
        exit_need_six: { toastMessage: 'Đổ ra 6 để xuất quân khỏi căn cứ' },
        exit_unlimited_bonus: { toastMessage: 'Đôi 6! Lượt đổ thêm không giới hạn' },
        cap_roll_five: { captureNotice: '⚠️ Có thể ăn quân! Bắt buộc: 1' },
        cap_land_and_return: { captureNotice: '⚔️ Đỏ đã ăn Xanh lá! +1 lượt thêm' },
        cap_bonus_roll: { toastMessage: 'Đã mở khóa lượt thêm nhờ ăn quân!' },
        poora_single_blocked: { toastMessage: 'Cấm đi 1 xúc xắc nếu làm kẹt xúc xắc còn lại' },
        poora_combined_sprint: { toastMessage: 'Đi tổng: 4 + 2 = 6 thẳng vào đường màu!' },
        poora_spend_both: { toastMessage: 'Hết cả hai: 3 lên 55 + 2 vào Đích!' },
        safe_shared_landing: { toastMessage: 'Ô sao an toàn chung — cả hai đều bảo vệ!' },
        safe_hostile_start: { toastMessage: 'Cả 4 ô Xuất phát đều an toàn cho mọi người' },
        stack_one_token: { captureNotice: '⚔️ 1 đấu 1: quân lẻ bị ăn ngay!' },
        stack_two_pair_attack: { captureNotice: '⚔️ 2 đấu 2! Phá cặp (+1 lượt thêm)' },
        stack_three_odd_one_out: { captureNotice: '⚔️ Chồng 3: 1 quân chỉ ăn quân thứ 3 lẻ!' },
        stack_four_safe_vs_three: { toastMessage: 'Chồng 4 (2 cặp): 3 quân cũng không ăn nổi!' },
        stack_four_need_four: { captureNotice: '⚔️ 4 đấu 4! Cả 4 về căn cứ (+1 thêm)' },
        aband_split_move: { toastMessage: 'Đi 1 quân sẽ bỏ quân kia mất khiên!' },
        aband_how_to_stay_safe: { toastMessage: 'Cả hai cùng rời ô 15 — đều an toàn!' },
        quota_roll_obligations: { captureNotice: '⚠️ Số lần ăn bắt buộc: 2' },
        quota_two_captures_needed: { captureNotice: '⚠️ Số lần ăn bắt buộc: 2' },
        quota_skip_warning: { captureNotice: '⚠️ Số lần ăn bắt buộc: 2' },
        quota_double_capture_win: { captureNotice: '⚔️ Hoàn thành 2/2 lượt ăn! +1 lượt thêm' },
        save_free_used: { toastMessage: '🛡️ Đã cứu! Còn 1 / 2 khiên — Xanh lá mất lượt thêm.' },
        save_no_bonus_turn: { toastMessage: 'Xanh lá đi nốt số 1 — không có lượt thêm!' },
        gul_pass_result: { toastMessage: '🛑 Đã bỏ qua! Đỏ ở lại ô 52 (hết giờ cũng bỏ).' },
        gul_final_no_prompt_win: { toastMessage: '🏁 Quân thứ 4 về đích — không hỏi Gul! (demo)' },
        wish_pill_locked: { toastMessage: '✓ Hết lượt Ước — đã dùng 1x trận này.' },
        rivalry_dethrone_tier: {
            rivalryBanner: {
                title: 'KHÓA MỤC TIÊU • ĐỎ (88%)',
                message: 'Đỏ đạt 88%! Ngăn người dẫn đầu trước khi thắng!',
            },
        },
        rivalry_leader_hit: {
            rivalryBanner: {
                title: 'HẠ BỆ DẪN ĐẦU • XANH LÁ ĂN ĐỎ',
                message: 'Xanh lá đã đưa người dẫn đầu về căn cứ!',
            },
        },
        rivalry_grudge_payback: {
            rivalryBanner: {
                title: 'TRẢ ĐŨA! • ĐỎ ĐẤU XANH LÁ',
                message: 'Đỏ đã ăn lại để trả đũa thành công!',
            },
        },
    },
};

export const DEMO_LESSON_TEXT_BATCH3B: Record<Batch3bLang, Partial<Record<ActiveDemoLessonId, DemoLessonStepDict>>> = {
    ta: {
        howto_basics: {
            basics_base_yard: {
                title: 'உங்கள் அடித்தளம்',
                text: 'ஒவ்வொருவருக்கும் 4 காய்கள் உள்ளன. வெளியேற 6 போடவும்.',
            },
            basics_roll_six: {
                title: 'இரு பகடை உருட்டுக',
                text: 'உங்கள் முறையில் உருட்டுங்கள். சிவப்பு 6, 3 போட்டு திறந்தது.',
            },
            basics_exit_base: {
                title: 'தொடக்கக் கட்டம்',
                text: '6 மூலம் வண்ணத் தொடக்கக் கட்டத்திற்கு வாருங்கள் — பாதுகாப்பானது.',
            },
            basics_capture_enemy: {
                title: 'வெட்டு & போனஸ் சுற்று',
                text: '3 மூலம் பச்சையை வெட்டினால் +1 போனஸ் சுற்று கிடைக்கும்!',
            },
            basics_safe_star: {
                title: 'நட்சத்திரப் பாதுகாப்பு',
                text: 'நட்சத்திரத்தில் உள்ள காய்களை யாரும் வெட்ட முடியாது.',
            },
            basics_home_stretch: {
                title: 'வண்ணப் பாதை',
                text: 'சுற்று முடிந்து வண்ணப் பாதையில் நுழைந்தால் முழுப் பாதுகாப்பு.',
            },
            basics_center_home: {
                title: 'மையம் & வெற்றி',
                text: '4 காய்களையும் வண்ணப் பாதை அல்லது மையத்தில் (56) சேருங்கள்!',
            },
        },
        rule_exit_double6: {
            exit_need_six: {
                title: 'வெளியேற 6 தேவை',
                text: '4, 2 விழுந்தது; 6 இல்லை. 6 இல்லாமல் காய் வெளியேறாது.',
            },
            exit_single_six: {
                title: 'ஒரு 6 -> ஒரு காய்',
                text: 'ஒரு 6 காயை தொடக்கத்திற்கு கொண்டுவரும்; போனஸ் இல்லை.',
            },
            exit_roll_double6: {
                title: 'இரட்டை 6!',
                text: 'இரட்டை 6 இல் 2 காய்களை எடுக்கலாம், போனஸ் சுற்றும் உண்டு.',
            },
            exit_deploy_two: {
                title: '2 காய்கள் வெளியே',
                text: 'இரு 6-களும் 2 சிவப்பு காய்களை தொடக்கத்திற்கு கொண்டுவரும்.',
            },
            exit_unlimited_bonus: {
                title: 'வரம்பற்ற இரட்டை 6',
                text: 'ஒவ்வொரு இரட்டை 6-க்கும் போனஸ் உண்டு; 3 முறை வரம்பு இல்லை!',
            },
        },
        rule_capture_bonus: {
            cap_safe_vs_open: {
                title: 'நட்சத்திரம் vs திறந்த கட்டம்',
                text: 'மஞ்சள் நட்சத்திரத்தில் (8) பாதுகாப்பு; பச்சை 9-ல் திறந்துள்ளது.',
            },
            cap_roll_five: {
                title: 'கட்டாய வெட்டு',
                text: 'சிவப்பு 5, 2 போட்டது. 5 கட்டத்தில் பச்சையை வெட்ட வேண்டும்!',
            },
            cap_land_and_return: {
                title: 'வெட்டித் திரும்ப அனுப்பு',
                text: '5 மூலம் பச்சையை வெட்டி அடித்தளத்திற்கு அனுப்பி போனஸ் பெறு.',
            },
            cap_bonus_roll: {
                title: 'மீதி எண் & போனஸ்',
                text: 'மீதி 2 ஆடியதும் சிவப்பு உடனே போனஸ் உருட்டலை எடுக்கும்!',
            },
        },
        rule_poora_total: {
            poora_roll_4_2: {
                title: 'முழு எண் விதி',
                text: 'மையத்திலிருந்து 7 கட்டம், 4 & 2 விழுந்தது. இரண்டையும் ஆடவும்.',
            },
            poora_single_blocked: {
                title: 'பகடையை வீணாக்காதீர்',
                text: '4 மட்டும் (53) 2-ஐ தடுக்கும்; 2 மட்டும் (51) 4-ஐ தடுக்கும்!',
            },
            poora_combined_sprint: {
                title: 'கூட்டு நகர்வு (4 + 2 = 6)',
                text: 'இருமுறை தட்டி 6 நகர்ந்து 55-க்குச் சென்று இரண்டையும் ஆடு.',
            },
            poora_pair_order: {
                title: 'இரு காய்களும் வரிசையும்',
                text: '52, 54 இல் காய்கள்; 3, 2 விழுந்தது. ஒரு வரிசையே சரியானது.',
            },
            poora_spend_both: {
                title: 'இரண்டையும் பயன்படுத்து',
                text: '1வது 3->55, 2வது 2->மையம் (56). எதுவும் வீணாகாது!',
            },
        },
        rule_safe_squares: {
            safe_start_squares: {
                title: 'வண்ணத் தொடக்கக் கட்டம்',
                text: 'ஒவ்வொரு தொடக்கக் கட்டமும் பாதுகாப்பு; வெட்ட முடியாது.',
            },
            safe_star_squares: {
                title: 'பாதுகாப்பு நட்சத்திரம் (★)',
                text: '4 நட்சத்திரக் கட்டங்களும் எல்லாக் காய்களையும் காக்கும்.',
            },
            safe_shared_landing: {
                title: 'வெட்டாமல் பகிர்வு',
                text: 'சிவப்பு 4 நகர்ந்து பச்சையுடன் நட்சத்திரத்தில் பத்திரமாக நிற்கும்.',
            },
            safe_hostile_start: {
                title: 'எதிரி தொடக்கமும் பாதுகாப்பு',
                text: 'சிவப்பு பச்சையின் தொடக்கத்தில்! எல்லாத் தொடக்கமும் காக்கும்.',
            },
            safe_home_stretch: {
                title: 'வண்ணப் பாதை',
                text: 'உங்கள் வண்ணப் பாதையில் (51–56) எதிரி நுழைய முடியாது.',
            },
        },
        rule_pairs_stacks: {
            stack_one_token: {
                title: '1 காய்: திறந்த இலக்கு',
                text: 'தனி காய்க்கு கவசம் இல்லை. 1 எதிரி உடனே வெட்டும்.',
            },
            stack_two_pair_shield: {
                title: '2 காய்: ஜோடிக் கவசம்',
                text: '2 ஒரே காய்கள் ஜோடியாகும். 1 எதிரி (1 vs 2) உடைக்க முடியாது.',
            },
            stack_two_pair_attack: {
                title: '2 vs 2: ஜோடி உடைப்பு',
                text: 'முதல் காய் நிற்க, 2வது வர — இரு பச்சைகளும் வெட்டப்படும்!',
            },
            stack_three_odd_one_out: {
                title: '3 காய்: 3வது மட்டுமே திறப்பு',
                text: '2 ஜோடியாகக் காக்க, 1 எதிரி 3வது காயை மட்டும் வெட்டும்!',
            },
            stack_four_safe_vs_three: {
                title: '4 காய்: இரட்டைக் கவசம்',
                text: '2 ஜோடிகள் உள்ளதால் 3 எதிரியும் (3 vs 4) வெட்ட முடியாது.',
            },
            stack_four_need_four: {
                title: '4 vs 4: முழு வெட்டு',
                text: '4வது எதிரி வந்தால் 4 காய்களும் அடித்தளத்திற்குப் போகும்!',
            },
        },
        rule_abandoned_pair: {
            aband_contested_pair: {
                title: 'எதிரி கீழ் ஜோடி',
                text: '15-ல் பச்சையுடன் சிவப்பு ஜோடி. சேர்ந்திருந்தால் பாதுகாப்பு.',
            },
            aband_split_move: {
                title: 'துணையைத் தனியே விடுதல்',
                text: '4, 2 மூலம் ஒன்றை நகர்த்தினால் மற்றது கவசம் இழக்கும்.',
            },
            aband_turn_end_forfeit: {
                title: 'சுற்று முடிவில் திரும்புதல்',
                text: 'எதிரி கீழ் தனித்த காய் போனஸ் இன்றி அடித்தளத்திற்குப் போகும்.',
            },
            aband_how_to_stay_safe: {
                title: 'பாதுகாப்பாக இருக்கும் வழி',
                text: 'இரண்டையும் ஒன்றாக நகர்த்து (4, 4) அல்லது முதலில் வெட்டு.',
            },
        },
        rule_capture_quota_penalty: {
            quota_roll_obligations: {
                title: 'கட்டாய வெட்டு அளவு',
                text: 'சட்டப்பூர்வ வெட்டுகள் கணக்காகும். 5, 2 இல் 2 வெட்டுகள்!',
            },
            quota_two_captures_needed: {
                title: 'எல்லா வாய்ப்பும் கணக்கு',
                text: '5 மற்றும் 2 இரண்டும் பச்சையைத் தாக்கும். தவிர்த்தால் அபராதம்.',
            },
            quota_skip_warning: {
                title: 'வெட்டத் தவறிய எச்சரிக்கை',
                text: 'தவிர்த்தால் எச்சரிக்கை: திரும்பி வெட்டு அல்லது தொடர்.',
            },
            quota_continue_miss: {
                title: 'அளவைப் புறக்கணித்தல்',
                text: 'தொடர் அழுத்தினால் தவிர்த்த நகர்வு முதலில் முடியும்.',
            },
            quota_penalty_popup: {
                title: 'அபராதம் அடித்தளத்திற்கு',
                text: 'சுற்று முடிவில் தவறிய காய்கள் அடித்தளத்திற்குத் திரும்பும்!',
            },
            quota_double_capture_win: {
                title: 'வெட்டி போனஸ் பெறு',
                text: 'அனைத்தையும் வெட்டினால் அபராதம் இல்லை, போனஸ் உண்டு!',
            },
        },
        rule_save_your_token: {
            save_incoming_attack: {
                title: 'சிவப்புக்கு ஆபத்து',
                text: 'பச்சை 3, 1 போட்டது. உள்ளூர்/AI ஆட்டத்தில் கவசம் காக்கும்!',
            },
            save_popup_frozen: {
                title: 'காயைக் காப்பாற்று (12 வி.)',
                text: '2 / 2 கவசம், 12 வி. நிறுத்தம். இலவசக் காப்பைத் தட்டு.',
            },
            save_free_used: {
                title: 'இலவசக் கவசம் காத்தது!',
                text: '1 / 2 கவசம் மீதி. வெட்டு தடுக்கப்பட்டது; போனஸ் இல்லை!',
            },
            save_no_bonus_turn: {
                title: 'எதிரிக்கு போனஸ் இல்லை',
                text: 'பச்சை மீதி 1 ஆடி முடித்தது. சிவப்பு 42-ல் பாதுகாப்பாக உள்ளது.',
            },
        },
        rule_gul_or_pass: {
            gul_lone_runner: {
                title: 'ஒரே இயங்கும் காய்',
                text: '52-ல் 1 காய், 3 அடித்தளத்தில். 3, 1 மூலம் 56 அடையும்.',
            },
            gul_prompt_open: {
                title: 'குல் அல்லது பாஸ்?',
                text: 'மையம் முன் தேர்வு: குல் (+1 சுற்று) அல்லது பாஸ்.',
            },
            gul_pass_result: {
                title: 'பாஸ் & தானாக பாஸ்',
                text: 'பாஸ் செய்தால் 52-ல் இருக்கும். நேரம் முடிந்தாலும் பாஸ் ஆகும்!',
            },
            gul_final_token_seed: {
                title: '4வது வெற்றி காய்',
                text: '3 காய்கள் மையத்தில், 1 மட்டும் 52-ல் (3, 1) உள்ளது!',
            },
            gul_final_no_prompt_win: {
                title: 'கடைசியில் கேள்வி இல்லை',
                text: '4வது காய் குல்/பாஸ் இன்றி வெல்லும்! (டெமோ முன்னோட்டம்)',
            },
        },
        rule_lucky7_and_wish: {
            lucky7_eligible: {
                title: 'லக்கி செவன் தகுதி',
                text: 'திறந்த பாதையில் காய் இன்றி அடித்தளத்தில் இருந்தால் 7 = 6+6!',
            },
            lucky7_convert_popup: {
                title: '4 + 3 ஆனது 6 + 6!',
                text: 'சிவப்பு 4, 3 (கூட்டு 7) போட்டது. உடனே இரட்டை 6 ஆகும்!',
            },
            wish_pill_cooldown: {
                title: 'விருப்பம்: 4 உருட்டல் காத்திருப்பு',
                text: '6+6 தவிர எதையும் தேர்வு செய். மாற்றினால் 4 உருட்டல் காப்பு.',
            },
            wish_pill_ready: {
                title: 'விருப்பம் தயார் (1x)',
                text: '4 உருட்டல் பின் திறக்கும் — டெமோவில் விளம்பரம் இல்லை.',
            },
            wish_pill_locked: {
                title: 'பூட்டப்பட்டது: முடிந்தது',
                text: 'ஆட்டத்தில் 1 முறை பயன்படுத்திய பின் அடுத்த ஆட்டம் வரை பூட்டும்.',
            },
        },
        rule_colored_path_win: {
            colwin_almost_there: {
                title: 'வண்ணப் பாதை வெற்றி',
                text: 'எல்லாம் 56 தேவையில்லை — 4 காயும் 51–56 வந்தாலே வெற்றி!',
            },
            colwin_enter_colored_path: {
                title: '4வது காய் நுழைந்தது',
                text: 'சிவப்பு 2+3 மூலம் 49->54 சென்றது: 54, 52, 56, 56!',
            },
            colwin_instant_demo_win: {
                title: 'டெமோ கொண்டாட்டம்',
                text: '4-ம் 51+ அடைந்து சிவப்பு வென்றது! தரவரிசை மாறாது.',
            },
        },
        rule_rivalry: {
            rivalry_heat_tier: {
                title: 'முன்னணி போட்டி (58%+)',
                text: '58%+ (அல்லது 35%+ & 15% முன்னணி) வந்தால் எதிரிகள் துரத்துவர்!',
            },
            rivalry_dethrone_tier: {
                title: 'வீழ்த்து (78%+)',
                text: '78%+ (அல்லது 55%+ & 22%) வந்தால் இலக்கு அறிவிப்பு வரும்!',
            },
            rivalry_leader_hit: {
                title: 'முன்னணி அடிபட்டது',
                text: 'பச்சை சிவப்பை வெட்டினால் முன்னணி வீழ்த்தப்பட்டது வரும்!',
            },
            rivalry_grudge_payback: {
                title: 'பழிவாங்கல் வெற்றி',
                text: 'வெட்டப்பட்டவர் திருப்பி வெட்டினால் பழிவாங்கல் அறிவிப்பு வரும்!',
            },
        },
        rule_turn_timer: {
            timer_colors_calm: {
                title: 'கடிகாரம்: பச்சை',
                text: 'நேரம் (60/90/120 வி.) போதிய அளவு இருந்தால் பச்சை நிறம்.',
            },
            timer_warning_critical: {
                title: 'மஞ்சள் & சிவப்பு ஒளிரல்',
                text: '25 வி. கீழ் மஞ்சள், 10 வி. கீழ் சிவப்பு. டெமோவில் நிற்காது.',
            },
            timer_gul_autopass: {
                title: 'குல் நேர முடிவில் பாஸ்',
                text: 'குல்/பாஸ் திறந்தபோது நேரம் முடிந்தால் தானாக பாஸ் ஆகும்.',
            },
        },
    },
    te: {
        howto_basics: {
            basics_base_yard: {
                title: 'మీ బేస్',
                text: 'ప్రతి ఒక్కరికీ 4 కాయిన్లు ఉంటాయి. బయటకు రావడానికి 6 వేయండి.',
            },
            basics_roll_six: {
                title: 'రెండు పాచికలు వేయండి',
                text: 'మీ వంతులో రెండూ వేయండి. ఎరుపు 6, 3 వేసి కాయిన్ తెరిచింది.',
            },
            basics_exit_base: {
                title: 'ప్రారంభ గడిలోకి',
                text: '6తో మీ రంగు ప్రారంభ గడికి రండి — అది సురక్షిత గడి.',
            },
            basics_capture_enemy: {
                title: 'క్యాప్చర్ & బోనస్',
                text: '3తో ఆకుపచ్చను కొట్టి బేస్‌కు పంపండి, +1 బోనస్ వస్తుంది!',
            },
            basics_safe_star: {
                title: 'నక్షత్ర సురక్షిత గడులు',
                text: 'నక్షత్ర గడిపై ఉన్న కాయిన్లను ఎవరూ కొట్టలేరు.',
            },
            basics_home_stretch: {
                title: 'రంగు హోమ్ దారి',
                text: 'చుట్టూ తిరిగి మీ రంగు దారిలోకి రండి — పూర్తిగా సురక్షితం.',
            },
            basics_center_home: {
                title: 'సెంటర్ & విజయం',
                text: '4 కాయిన్లు రంగు దారిలో లేదా సెంటర్ (56) చేరితే విజయం!',
            },
        },
        rule_exit_double6: {
            exit_need_six: {
                title: 'బయటకు రావడానికి 6 కావాలి',
                text: '4, 2 పడింది; 6 లేదు. 6 లేకుండా బేస్ కాయిన్ బయటకు రాదు.',
            },
            exit_single_six: {
                title: 'ఒక 6 -> ఒక కాయిన్',
                text: 'ఒక 6 కాయిన్‌ను బయటకు తెచ్చి 3 ఆడుతుంది. బోనస్ ఉండదు.',
            },
            exit_roll_double6: {
                title: 'డబుల్ 6!',
                text: 'డబుల్ 6తో 2 కాయిన్లు బయటకు వస్తాయి, బోనస్ ఖాయం.',
            },
            exit_deploy_two: {
                title: 'రెండు కాయిన్లు బయటకు',
                text: 'రెండు 6లు మరో 2 ఎరుపు కాయిన్లను ప్రారంభ గడికి తెస్తాయి.',
            },
            exit_unlimited_bonus: {
                title: 'పరిమితి లేని డబుల్ 6',
                text: 'ప్రతి డబుల్ 6కు బోనస్ వస్తుంది — 3 సార్ల పరిమితి లేదు!',
            },
        },
        rule_capture_bonus: {
            cap_safe_vs_open: {
                title: 'నక్షత్రం vs తెరిచిన గడి',
                text: 'పసుపు నక్షత్రంలో (8) భద్రం; ఆకుపచ్చ 9లో తెరిచి ఉంది.',
            },
            cap_roll_five: {
                title: 'తప్పనిసరి క్యాప్చర్',
                text: 'ఎరుపు 5, 2 వేసింది. 5 గడుల దూరంలో ఆకుపచ్చను కొట్టాలి!',
            },
            cap_land_and_return: {
                title: 'కొట్టి బేస్‌కు పంపండి',
                text: '5తో ఆకుపచ్చను కొట్టి బేస్‌కు పంపి బోనస్ పొందండి.',
            },
            cap_bonus_roll: {
                title: 'మిగిలిన సంఖ్య & బోనస్',
                text: 'మిగిలిన 2 ఆడాక వెంటనే బోనస్ రోల్ జరుగుతుంది!',
            },
        },
        rule_poora_total: {
            poora_roll_4_2: {
                title: 'పూర్తి మొత్తం నియమం',
                text: 'సెంటర్‌కు 7 దూరంలో 4, 2 పడింది. వీలైతే రెండూ ఆడాలి.',
            },
            poora_single_blocked: {
                title: 'పాచిక వృథా చేయొద్దు',
                text: '4 మాత్రమే (53) 2ను ఆపుతుంది; 2 మాత్రమే (51) 4ను ఆపుతుంది!',
            },
            poora_combined_sprint: {
                title: 'మొత్తం (4 + 2 = 6)',
                text: 'డబుల్ ట్యాప్ చేసి 6 గడులు 55కు వెళ్లి రెండూ వాడండి.',
            },
            poora_pair_order: {
                title: 'రెండు కాయిన్లు & క్రమం',
                text: '52, 54 వద్ద కాయిన్లు, 3, 2 పడింది. ఒకే క్రమం రెండూ వాడుతుంది.',
            },
            poora_spend_both: {
                title: 'రెండూ కలిపి వాడండి',
                text: '1వది 3->55, 2వది 2->సెంటర్ (56). ఏదీ వృథా కాదు!',
            },
        },
        rule_safe_squares: {
            safe_start_squares: {
                title: 'రంగు ప్రారంభ గడులు',
                text: 'ప్రతి ప్రారంభ గడి సురక్షితం; ఎవరినీ కొట్టలేరు.',
            },
            safe_star_squares: {
                title: 'నక్షత్ర సురక్షిత గడులు (★)',
                text: '4 నక్షత్ర గడులు మిత్రులైనా శత్రువులైనా కాపాడతాయి.',
            },
            safe_shared_landing: {
                title: 'కొట్టకుండా కలిసి ఉండటం',
                text: 'ఎరుపు 4 ఆడి ఆకుపచ్చతో నక్షత్రంలో సురక్షితంగా ఉంటుంది.',
            },
            safe_hostile_start: {
                title: 'ప్రత్యర్థి ప్రారంభమూ భద్రం',
                text: 'ఎరుపు ఆకుపచ్చ ప్రారంభంలో! అన్ని ప్రారంభాలూ కాపాడతాయి.',
            },
            safe_home_stretch: {
                title: 'రంగు హోమ్ దారి',
                text: 'మీ రంగు దారిలోకి (51–56) ప్రత్యర్థులు రాలేరు — 100% భద్రం.',
            },
        },
        rule_pairs_stacks: {
            stack_one_token: {
                title: '1 కాయిన్: బలహీన లక్ష్యం',
                text: 'ఒంటరి కాయిన్‌కు కవచం లేదు. 1 శత్రువు వెంటనే కొడుతుంది.',
            },
            stack_two_pair_shield: {
                title: '2 కాయిన్లు: జోడీ కవచం',
                text: '2 ఒకే కాయిన్లు జోడీ. 1 దాడి (1 vs 2) విరగ్గొట్టలేదు.',
            },
            stack_two_pair_attack: {
                title: '2 vs 2: జోడీ విరుపు',
                text: 'మొదటిది ఆగి, 2వది వస్తే రెండు ఆకుపచ్చలూ ఔట్!',
            },
            stack_three_odd_one_out: {
                title: '3 కాయిన్లు: 3వదే ఔట్',
                text: '2 జోడీగా భద్రం, 1 శత్రువు 3వ కాయిన్‌నే కొడుతుంది!',
            },
            stack_four_safe_vs_three: {
                title: '4 కాయిన్లు: డబుల్ కవచం',
                text: '2 జోడీలు ఉండటంతో 3 శత్రువులు (3 vs 4) కూడా కొట్టలేరు.',
            },
            stack_four_need_four: {
                title: '4 vs 4: పూర్తి క్యాప్చర్',
                text: '4వ దాడి వస్తే 4 కాయిన్లూ బేస్‌కు వెళ్తాయి!',
            },
        },
        rule_abandoned_pair: {
            aband_contested_pair: {
                title: 'శత్రువు కింద జోడీ',
                text: '15 వద్ద ఆకుపచ్చతో ఎరుపు జోడీ. కలిసుంటే సురక్షితం.',
            },
            aband_split_move: {
                title: 'జతదారుని ఒంటరి చేయడం',
                text: '4, 2తో ఒకటి వెళ్తే మిగిలినది కవచం కోల్పోతుంది.',
            },
            aband_turn_end_forfeit: {
                title: 'వంతు చివర బేస్‌కు',
                text: 'శత్రువు కింద ఒంటరి కాయిన్ బోనస్ లేకుండా బేస్‌కు వెళ్తుంది.',
            },
            aband_how_to_stay_safe: {
                title: 'భద్రంగా ఉండే మార్గం',
                text: 'రెండూ కలిపి జరపండి (4, 4) లేదా ముందు శత్రువును కొట్టండి.',
            },
        },
        rule_capture_quota_penalty: {
            quota_roll_obligations: {
                title: 'తప్పనిసరి క్యాప్చర్ కోటా',
                text: 'ప్రతి క్యాప్చర్ కోటాలో చేరుతుంది. 5, 2లో 2 ఉన్నాయి!',
            },
            quota_two_captures_needed: {
                title: 'అన్ని అవకాశాలు లెక్క',
                text: '5, 2 రెండూ ఆకుపచ్చను తాకుతాయి. వదిలితే పెనాల్టీ.',
            },
            quota_skip_warning: {
                title: 'క్యాప్చర్ మిస్ హెచ్చరిక',
                text: 'వదిలితే హెచ్చరిక: వెనక్కి వెళ్లి కొట్టండి లేదా కొనసాగండి.',
            },
            quota_continue_miss: {
                title: 'కోటా విస్మరించడం',
                text: 'కొనసాగించు నొక్కితే వదిలిన కదలిక ముందుగా పూర్తవుతుంది.',
            },
            quota_penalty_popup: {
                title: 'పెనాల్టీతో బేస్‌కు',
                text: 'వంతు చివర తప్పిన కాయిన్లు తిరిగి బేస్‌కు వెళ్తాయి!',
            },
            quota_double_capture_win: {
                title: 'కొట్టి బోనస్ పొందండి',
                text: 'అన్నీ కొడితే పెనాల్టీ లేకుండా బోనస్ వంతు వస్తుంది!',
            },
        },
        rule_save_your_token: {
            save_incoming_attack: {
                title: 'ఎరుపుకు ప్రమాదం',
                text: 'ఆకుపచ్చ 3, 1 వేసింది. లోకల్/AIలో కవచం కాపాడుతుంది!',
            },
            save_popup_frozen: {
                title: 'కాయిన్ కాపాడు (12 సె.)',
                text: '2 / 2 కవచం, 12 సె. (ఆగింది). ఉచిత రక్షణ నొక్కండి.',
            },
            save_free_used: {
                title: 'ఉచిత కవచం కాపాడింది!',
                text: '1 / 2 మిగిలింది. క్యాప్చర్ ఆగింది, బోనస్ లేదు!',
            },
            save_no_bonus_turn: {
                title: 'దాడికి బోనస్ లేదు',
                text: 'ఆకుపచ్చ మిగిలిన 1 ఆడి ముగించింది. ఎరుపు 42 వద్ద భద్రం.',
            },
        },
        rule_gul_or_pass: {
            gul_lone_runner: {
                title: 'ఒకే చురుకైన కాయిన్',
                text: '52 వద్ద 1 కాయిన్, 3 బేస్‌లో. 3, 1తో 56 చేరుతుంది.',
            },
            gul_prompt_open: {
                title: 'గుల్ లేదా పాస్?',
                text: 'సెంటర్ ముందు ఎంపిక: గుల్ (+1 వంతు) లేదా పాస్.',
            },
            gul_pass_result: {
                title: 'పాస్ & ఆటో-పాస్',
                text: 'పాస్ చేస్తే 52 వద్ద ఉంటుంది. టైమ్ ముగిసినా పాస్!',
            },
            gul_final_token_seed: {
                title: '4వ చివరి కాయిన్',
                text: '3 సెంటర్‌లో ఉన్నాయి, 1 మాత్రం 52లో (3, 1) ఉంది!',
            },
            gul_final_no_prompt_win: {
                title: 'చివరిదానికి ప్రశ్న లేదు',
                text: '4వ కాయిన్ గుల్/పాస్ లేకుండా గెలుస్తుంది! (డెమో)',
            },
        },
        rule_lucky7_and_wish: {
            lucky7_eligible: {
                title: 'లక్కీ సెవెన్ అర్హత',
                text: 'బయట కాయిన్లు లేకుండా బేస్‌లో ఉంటే మొత్తం 7 = 6+6!',
            },
            lucky7_convert_popup: {
                title: '4 + 3 అయింది 6 + 6!',
                text: 'ఎరుపు 4, 3 (మొత్తం 7) వేస్తే వెంటనే డబుల్ 6 అవుతుంది!',
            },
            wish_pill_cooldown: {
                title: 'విష్: 4 రోల్స్ వేచి',
                text: '6+6 తప్ప ఏ జతైనా ఎంచుకోండి. మారిస్తే 4 రోల్స్ వేచి.',
            },
            wish_pill_ready: {
                title: 'విష్ సిద్ధం (1x)',
                text: '4 రోల్స్ తర్వాత తెరుస్తుంది — డెమోలో ప్రకటనలు లేవు.',
            },
            wish_pill_locked: {
                title: 'లాక్: విష్ అయిపోయింది',
                text: 'మ్యాచ్‌లో 1 సారి వాడాక వచ్చే ఆట వరకు లాక్ అవుతుంది.',
            },
        },
        rule_colored_path_win: {
            colwin_almost_there: {
                title: 'రంగు దారి విజయం',
                text: 'అన్నీ 56 అక్కర్లేదు — 4 కాయిన్లు 51–56 వస్తేనే విజయం!',
            },
            colwin_enter_colored_path: {
                title: '4వ కాయిన్ దారిలోకి',
                text: 'ఎరుపు 2+3తో 49->54 చేరింది: 54, 52, 56, 56!',
            },
            colwin_instant_demo_win: {
                title: 'డెమో సంబరం',
                text: '4 కూడా 51+ చేరడంతో ఎరుపు గెలిచింది! ర్యాంక్ మారదు.',
            },
        },
        rule_rivalry: {
            rivalry_heat_tier: {
                title: 'లీడర్ పోటీ (58%+)',
                text: '58%+ (లేదా 35%+ & 15% ఆధిక్యం)లో ప్రత్యర్థులు తరిమిస్తారు!',
            },
            rivalry_dethrone_tier: {
                title: 'దించేయండి (78%+)',
                text: '78%+ (లేదా 55%+ & 22%)లో లక్ష్యం లాక్ వస్తుంది!',
            },
            rivalry_leader_hit: {
                title: 'లీడర్‌పై దెబ్బ',
                text: 'ఆకుపచ్చ ఎరుపును కొడితే లీడర్ పడిపోయారు వస్తుంది!',
            },
            rivalry_grudge_payback: {
                title: 'ప్రతీకార విజయం',
                text: 'ఓడినవారు తిరిగి కొడితే ప్రతీకారం బ్యానర్ వస్తుంది!',
            },
        },
        rule_turn_timer: {
            timer_colors_calm: {
                title: 'టైమర్: ఆకుపచ్చ',
                text: 'టైమర్ (60/90/120 సె.) తగినంత ఉన్నప్పుడు ఆకుపచ్చ.',
            },
            timer_warning_critical: {
                title: 'పసుపు & ఎరుపు మెరుపు',
                text: '25 సె. లోపు పసుపు, 10 సె. లోపు ఎరుపు. డెమోలో ఆగదు.',
            },
            timer_gul_autopass: {
                title: 'గుల్ టైమ్‌లో ఆటో-పాస్',
                text: 'గుల్/పాస్ తెరిచినప్పుడు టైమ్ అయిపోతే ఆటో పాస్ అవుతుంది.',
            },
        },
    },
    vi: {
        howto_basics: {
            basics_base_yard: {
                title: 'Căn cứ của bạn',
                text: 'Mỗi người bắt đầu với 4 quân ở căn cứ. Đổ 6 để xuất quân.',
            },
            basics_roll_six: {
                title: 'Đổ hai xúc xắc',
                text: 'Đổ cả hai xúc xắc mỗi lượt. Đỏ ra 6 và 3 để mở một quân.',
            },
            basics_exit_base: {
                title: 'Ra ô Xuất phát',
                text: 'Dùng 6 đưa quân lên ô Xuất phát có màu — đó là ô an toàn.',
            },
            basics_capture_enemy: {
                title: 'Ăn quân & lượt thêm',
                text: 'Dùng 3 ăn Xanh lá: về căn cứ và nhận +1 lượt thêm!',
            },
            basics_safe_star: {
                title: 'Ô sao an toàn',
                text: 'Ô sao bảo vệ mọi quân đứng trên đó khỏi bị ăn.',
            },
            basics_home_stretch: {
                title: 'Đường về đích có màu',
                text: 'Sau một vòng hãy vào đường màu của bạn — an toàn tuyệt đối.',
            },
            basics_center_home: {
                title: 'Đích trung tâm & thắng',
                text: 'Đưa cả 4 quân vào đường màu hoặc Đích (56) để chiến thắng!',
            },
        },
        rule_exit_double6: {
            exit_need_six: {
                title: 'Cần 6 để xuất quân',
                text: 'Không có 6 (4 và 2). Quân trong căn cứ cần ít nhất một số 6.',
            },
            exit_single_six: {
                title: 'Một số 6 ra một quân',
                text: 'Một số 6 đưa 1 quân ra Xuất phát rồi đi 3. Không có lượt thêm.',
            },
            exit_roll_double6: {
                title: 'Đổ được đôi 6!',
                text: 'Đôi 6 cho xuất hai quân cùng lúc và chắc chắn có lượt thêm.',
            },
            exit_deploy_two: {
                title: 'Xuất hai quân',
                text: 'Cả hai số 6 đưa thêm hai quân Đỏ cùng ra ô Xuất phát.',
            },
            exit_unlimited_bonus: {
                title: 'Đôi 6 không giới hạn',
                text: 'Mỗi lần đôi 6 đều có thêm lượt — không giới hạn 3 lần liên tiếp!',
            },
        },
        rule_capture_bonus: {
            cap_safe_vs_open: {
                title: 'Ô sao & ô mở',
                text: 'Vàng an toàn trên ô sao (8), còn Xanh lá đứng hở tại ô 9.',
            },
            cap_roll_five: {
                title: 'Bắt buộc ăn quân',
                text: 'Đỏ ra 5 và 2. Xanh lá cách 5 ô mở — bắt buộc phải ăn!',
            },
            cap_land_and_return: {
                title: 'Ăn & trả về căn cứ',
                text: 'Đỏ dùng 5 ăn Xanh lá, đưa về căn cứ và nhận lượt thêm.',
            },
            cap_bonus_roll: {
                title: 'Đi số dư & lượt thêm',
                text: 'Sau khi đi nốt số 2, Đỏ được đổ lượt thêm ngay lập tức!',
            },
        },
        rule_poora_total: {
            poora_roll_4_2: {
                title: 'Luật đi hết xúc xắc',
                text: 'Còn 7 ô tới Đích và ra 4, 2. Phải đi hết cả hai nếu có thể.',
            },
            poora_single_blocked: {
                title: 'Cấm làm kẹt xúc xắc',
                text: 'Chỉ đi 4 (lên 53) làm kẹt 2; chỉ đi 2 (lên 51) làm kẹt 4!',
            },
            poora_combined_sprint: {
                title: 'Đi tổng (4 + 2 = 6)',
                text: 'Chạm đúp để chạy 6 ô lên 55, dùng trọn cả hai xúc xắc.',
            },
            poora_pair_order: {
                title: 'Hai quân & thứ tự',
                text: 'Quân ở 52 và 54 với 3 và 2. Chỉ một thứ tự dùng hết cả hai.',
            },
            poora_spend_both: {
                title: 'Dùng cả hai cùng lúc',
                text: 'Quân 1 đi 3 lên 55, quân 2 đi 2 vào Đích (56). Không phí!',
            },
        },
        rule_safe_squares: {
            safe_start_squares: {
                title: 'Ô Xuất phát có màu',
                text: 'Mỗi ô Xuất phát đều an toàn — không quân nào bị ăn ở đó.',
            },
            safe_star_squares: {
                title: 'Ô sao an toàn (★)',
                text: '4 ô sao bảo vệ mọi quân dừng chân, cả ta lẫn địch.',
            },
            safe_shared_landing: {
                title: 'Đứng chung không ăn',
                text: 'Đỏ đi 4 vào ô sao cạnh Xanh lá. Cả hai cùng an toàn.',
            },
            safe_hostile_start: {
                title: 'Xuất phát địch vẫn an toàn',
                text: 'Đỏ đáp lên ô Xuất phát Xanh lá! Mọi ô đều bảo vệ mọi màu.',
            },
            safe_home_stretch: {
                title: 'Đường về đích có màu',
                text: 'Trong đường màu của mình (51–56), đối thủ không thể vào.',
            },
        },
        rule_pairs_stacks: {
            stack_one_token: {
                title: '1 quân: mục tiêu hở',
                text: 'Một quân lẻ không có khiên, 1 quân địch ăn ngay về căn cứ.',
            },
            stack_two_pair_shield: {
                title: '2 quân: cặp được bảo vệ',
                text: '2 quân cùng màu tạo cặp. 1 quân địch (1 đấu 2) không phá nổi.',
            },
            stack_two_pair_attack: {
                title: '2 đấu 2: phá cặp',
                text: 'Quân đầu đợi, quân hai tới — 2 đấu 2 ăn trọn cặp Xanh lá!',
            },
            stack_three_odd_one_out: {
                title: '3 quân: chỉ quân 3 hở',
                text: '2 quân giữ cặp an toàn, 1 quân địch chỉ ăn quân thứ 3!',
            },
            stack_four_safe_vs_three: {
                title: '4 quân: khiên kép',
                text: 'Tạo thành 2 cặp. Kể cả 3 quân địch (3 đấu 4) cũng không ăn nổi.',
            },
            stack_four_need_four: {
                title: '4 đấu 4: ăn cả chồng',
                text: 'Quân thứ 4 phá cả 2 cặp — đưa cả 4 quân địch về căn cứ!',
            },
        },
        rule_abandoned_pair: {
            aband_contested_pair: {
                title: 'Cặp dưới chân địch',
                text: 'Đỏ giữ cặp ở ô 15 cạnh Xanh lá. Đi cùng nhau thì an toàn.',
            },
            aband_split_move: {
                title: 'Bỏ lại một bạn đồng hành',
                text: 'Đỏ dùng 4 và 2 chạy một quân. Quân ở lại mất khiên bảo vệ.',
            },
            aband_turn_end_forfeit: {
                title: 'Tự về căn cứ cuối lượt',
                text: 'Cuối lượt, quân lẻ dưới địch tự về căn cứ (không lượt thêm).',
            },
            aband_how_to_stay_safe: {
                title: 'Cách giữ an toàn',
                text: 'Di chuyển cả hai cùng lúc (vd. 4 và 4) hoặc ăn địch trước.',
            },
        },
        rule_capture_quota_penalty: {
            quota_roll_obligations: {
                title: 'Chỉ tiêu ăn bắt buộc',
                text: 'Mỗi lượt ăn hợp lệ đều tính. Đỏ có 2 lượt ăn ở 5 và 2!',
            },
            quota_two_captures_needed: {
                title: 'Theo dõi mọi cơ hội',
                text: 'Cả 5 và 2 đều nhắm Xanh lá. Bỏ qua sẽ bị phạt.',
            },
            quota_skip_warning: {
                title: 'Cảnh báo bỏ lỡ ăn quân',
                text: 'Bỏ qua sẽ hiện cảnh báo: quay lại ăn hoặc tiếp tục chịu rủi ro.',
            },
            quota_continue_miss: {
                title: 'Bỏ qua chỉ tiêu',
                text: 'Nếu chọn Tiếp tục và hết lượt, nước bỏ qua sẽ xong trước.',
            },
            quota_penalty_popup: {
                title: 'Phạt về căn cứ',
                text: 'Cuối lượt, mọi quân vi phạm sẽ nháy sáng rồi về căn cứ!',
            },
            quota_double_capture_win: {
                title: 'Ăn đủ nhận lượt thêm',
                text: 'Hoàn thành mọi lượt ăn để không bị phạt và có lượt thêm!',
            },
        },
        rule_save_your_token: {
            save_incoming_attack: {
                title: 'Đỏ sắp bị ăn',
                text: 'Xanh lá ra 3 và 1. Ở chơi cục bộ/AI có thể dùng khiên cứu!',
            },
            save_popup_frozen: {
                title: 'Cứu quân (12 giây)',
                text: 'Hiện 2 / 2 khiên và 12 giây (đứng yên). Chạm cứu miễn phí.',
            },
            save_free_used: {
                title: 'Đã cứu bằng khiên miễn phí!',
                text: 'Còn 1 / 2 khiên. Chặn ăn quân, Xanh lá không có lượt thêm!',
            },
            save_no_bonus_turn: {
                title: 'Không có lượt thêm',
                text: 'Xanh lá đi nốt số 1 rồi nhường lượt. Đỏ an toàn tại ô 42.',
            },
        },
        rule_gul_or_pass: {
            gul_lone_runner: {
                title: 'Quân duy nhất đang chạy',
                text: 'Đỏ có 1 quân ở 52 và 3 ở căn cứ. Ra 3, 1 sẽ tới Đích (56).',
            },
            gul_prompt_open: {
                title: 'Vào đích hay Bỏ qua?',
                text: 'Trước Đích hãy chọn: Vào đích (+1 lượt) hay Bỏ qua ở lại.',
            },
            gul_pass_result: {
                title: 'Bỏ qua & tự bỏ qua',
                text: 'Bỏ qua giữ Đỏ ở 52 và hết xúc xắc. Hết giờ cũng tự bỏ qua!',
            },
            gul_final_token_seed: {
                title: 'Quân thắng thứ 4',
                text: '3 quân đã vào Đích, 1 ở 52 với 3 và 1 — nước quyết định!',
            },
            gul_final_no_prompt_win: {
                title: 'Quân cuối không hỏi',
                text: 'Quân thứ 4 thắng ngay, bỏ qua hỏi Gul! (chỉ xem trước demo)',
            },
        },
        rule_lucky7_and_wish: {
            lucky7_eligible: {
                title: 'Điều kiện Số 7 May Mắn',
                text: 'Không có quân trên đường mở & còn ở căn cứ: tổng 7 thành 6+6!',
            },
            lucky7_convert_popup: {
                title: '4 + 3 thành 6 + 6!',
                text: 'Đỏ ra 4 và 3 (tổng 7). Xúc xắc tự nâng lên Đôi 6 ngay!',
            },
            wish_pill_cooldown: {
                title: 'Ước: chờ 4 lượt đổ',
                text: 'Chọn mọi cặp trừ 6+6. Đổi cặp sẽ bắt đầu chờ 4 lượt.',
            },
            wish_pill_ready: {
                title: 'Ước sẵn sàng (1x)',
                text: 'Sau 4 lượt sẽ mở — ở đây chỉ xem trước, không quảng cáo.',
            },
            wish_pill_locked: {
                title: 'Đã khóa: hết lượt',
                text: 'Dùng xong 1 lần trong trận sẽ khóa đến ván kế tiếp.',
            },
        },
        rule_colored_path_win: {
            colwin_almost_there: {
                title: 'Thắng đường có màu',
                text: 'Không cần cả 4 ở 56 — cứ vào đủ 51–56 là thắng ngay!',
            },
            colwin_enter_colored_path: {
                title: 'Quân thứ 4 vào đường',
                text: 'Đỏ gộp 2+3 từ 49 lên 54. Cả 4 ở 54, 52, 56, 56!',
            },
            colwin_instant_demo_win: {
                title: 'Ăn mừng xem trước',
                text: 'Cả 4 vượt 51, Đỏ thắng! Không đổi xếp hạng hay dữ liệu.',
            },
        },
        rule_rivalry: {
            rivalry_heat_tier: {
                title: 'Áp lực dẫn đầu (58%+)',
                text: 'Từ 58%+ (hoặc 35%+ hơn 15%), đối thủ bám đuổi quyết liệt!',
            },
            rivalry_dethrone_tier: {
                title: 'Hạ bệ (78%+)',
                text: 'Từ 78%+ (hoặc 55%+ hơn 22%), KHÓA MỤC TIÊU kêu gọi chặn!',
            },
            rivalry_leader_hit: {
                title: 'Đánh trúng dẫn đầu',
                text: 'Xanh lá ăn Đỏ sẽ hiện thông báo HẠ BỆ DẪN ĐẦU!',
            },
            rivalry_grudge_payback: {
                title: 'Trả đũa thành công',
                text: 'Bên bị ăn giữ mối thù. Ăn lại sẽ hiện thông báo TRẢ ĐŨA!',
            },
        },
        rule_turn_timer: {
            timer_colors_calm: {
                title: 'Đồng hồ: xanh lá',
                text: 'Khi bật giờ (60/90/120 giây), nhiều giờ sẽ màu xanh lá.',
            },
            timer_warning_critical: {
                title: 'Vàng & đỏ nhấp nháy',
                text: 'Dưới 25s vàng; dưới 10s nháy đỏ. Demo không bao giờ dừng.',
            },
            timer_gul_autopass: {
                title: 'Tự bỏ qua khi hết giờ',
                text: 'Hết giờ lúc hỏi Vào đích hay Bỏ qua sẽ tự chọn BỎ QUA.',
            },
        },
    },
};
