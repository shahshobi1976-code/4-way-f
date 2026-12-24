// Batch 1 translations (ur, hi, es, fr, ar) for all 66 Demo lesson steps,
// Demo-only popup/HUD/Play-All UI strings, and Demo-only notice/toast/banner messages.

import type { ActiveDemoLessonId } from './demoLessonData';
import type { DemoLessonStepDict } from './demoLessonText';

export interface DemoRivalryBannerText {
    title: string;
    message: string;
}

export interface DemoNoticeEntry {
    captureNotice?: string;
    toastMessage?: string;
    rivalryBanner?: DemoRivalryBannerText;
}

export interface DemoUiTextDict {
    // Demo-only popup texts
    penaltyTokenCount: string;
    saveSavedTitle: string;
    saveSavedBody: string;
    gulPassedTitle: string;
    gulPassedBody: string;
    coloredWinTitle: string;
    coloredWinSub: string;
    coloredWinBody: string;
    fourthWinTitle: string;
    fourthWinSub: string;
    fourthWinBody: string;
    gulAutoPassTitle: string;
    gulAutoPassSub: string;
    gulAutoPassBody: string;
    // Demo HUD pills
    bonusTurnReady: string;
    timerGreen: string;
    timerAmber: string;
    timerRed: string;
    noMoreWish: string;
    wishReady: string;
    wishWait: string;
    wishLabel: string;
    tierDethrone: string;
    tierHeat: string;
    tierRace: string;
    // Play All title card & badge
    playlistTitleCard: string;
    playlistBadgePrefix: string;
    playlistStepsSub: string;
    playlistSkipLesson: string;
}

export const DEMO_UI_TEXT_EN: DemoUiTextDict = {
    penaltyTokenCount: '{n} token(s)',
    saveSavedTitle: 'TOKEN SAVED!',
    saveSavedBody: '{victim} stayed protected with a Free Save shield. {attacker} gets no bonus turn!',
    gulPassedTitle: 'PASSED',
    gulPassedBody: '{n} passed the turn and stayed at square 52. Timer expiry also auto-PASSes!',
    coloredWinTitle: 'COLOURED PATH WIN!',
    coloredWinSub: '{n} • All 4 tokens on 51–56',
    coloredWinBody: 'Demo preview celebration only — no real victory screen, ranking update, or saved stats.',
    fourthWinTitle: '4TH TOKEN FINISHED!',
    fourthWinSub: 'Gul or Pass prompt skipped',
    fourthWinBody: 'The final winning token finishes directly (demo preview only — no persistence or victory screen).',
    gulAutoPassTitle: 'GUL TIMEOUT: AUTO-PASS',
    gulAutoPassSub: 'Timer reached 0s',
    gulAutoPassBody: 'The turn timer expired while Gul or Pass was open, so {n} auto-PASSed and kept the token safe.',
    bonusTurnReady: '⭐ Bonus Turn Ready',
    timerGreen: 'GREEN',
    timerAmber: 'AMBER',
    timerRed: 'FLASH RED',
    noMoreWish: '✓ No More Wish',
    wishReady: '✨ Wish Ready: {a}+{b}',
    wishWait: '✨ Wish: {a}+{b} • Wait {cd}',
    wishLabel: '🌠 Wish: {a} + {b}',
    tierDethrone: 'DETHRONE',
    tierHeat: 'HEAT',
    tierRace: 'RACE',
    playlistTitleCard: 'Lesson {n} of {total}: {title}',
    playlistBadgePrefix: 'Lesson {n}/{total}',
    playlistStepsSub: '{n} steps',
    playlistSkipLesson: 'Skip lesson',
};

export const DEMO_UI_TEXT_BATCH1: Record<'ur' | 'hi' | 'es' | 'fr' | 'ar', DemoUiTextDict> = {
    ur: {
        penaltyTokenCount: '{n} گوٹی(گوٹیاں)',
        saveSavedTitle: 'گوٹی بچ گئی!',
        saveSavedBody: '{victim} مفت ڈھال سے محفوظ رہا۔ {attacker} کو اضافی باری نہیں ملے گی!',
        gulPassedTitle: 'پاس',
        gulPassedBody: '{n} نے باری پاس کی اور خانہ 52 پر رہا۔ وقت ختم ہونے پر بھی خودکار پاس ہوتا ہے!',
        coloredWinTitle: 'رنگین راستے کی جیت!',
        coloredWinSub: '{n} • چاروں گوٹیاں 51–56 پر',
        coloredWinBody: 'صرف ڈیمو پیش نظارہ — کوئی اصلی جیت، رینکنگ یا ریکارڈ محفوظ نہیں ہوگا۔',
        fourthWinTitle: 'چوتھی گوٹی پہنچ گئی!',
        fourthWinSub: 'گُل یا پاس کا سوال نہیں آیا',
        fourthWinBody: 'آخری جیتنے والی گوٹی سیدھی مکمل ہوتی ہے (صرف ڈیمو پیش نظارہ — کچھ محفوظ نہیں ہوتا)۔',
        gulAutoPassTitle: 'وقت ختم: خودکار پاس',
        gulAutoPassSub: 'ٹائمر 0 سیکنڈ پر پہنچ گیا',
        gulAutoPassBody: 'گُل یا پاس کے دوران وقت ختم ہو گیا، اس لیے {n} کی باری خودکار پاس ہوئی اور گوٹی محفوظ رہی۔',
        bonusTurnReady: '⭐ اضافی باری تیار',
        timerGreen: 'سبز',
        timerAmber: 'پیلا',
        timerRed: 'سرخ الرٹ',
        noMoreWish: '✓ مزید وش نہیں',
        wishReady: '✨ وش تیار: {a}+{b}',
        wishWait: '✨ وش: {a}+{b} • انتظار {cd}',
        wishLabel: '🌠 وش: {a} + {b}',
        tierDethrone: 'تخت الٹنا',
        tierHeat: 'شدت',
        tierRace: 'دوڑ',
        playlistTitleCard: 'سبق {n} از {total}: {title}',
        playlistBadgePrefix: 'سبق {n}/{total}',
        playlistStepsSub: '{n} مراحل',
        playlistSkipLesson: 'سبق چھوڑیں',
    },
    hi: {
        penaltyTokenCount: '{n} गोटी',
        saveSavedTitle: 'गोटी बच गई!',
        saveSavedBody: '{victim} मुफ़्त ढाल से सुरक्षित रहा। {attacker} को कोई बोनस बारी नहीं मिली!',
        gulPassedTitle: 'पास',
        gulPassedBody: '{n} ने बारी पास की और खाने 52 पर रहा। समय खत्म होने पर भी स्वतः पास होता है!',
        coloredWinTitle: 'रंगीन रास्ते की जीत!',
        coloredWinSub: '{n} • चारों गोटियाँ 51–56 पर',
        coloredWinBody: 'केवल डेमो पूर्वावलोकन — कोई असली जीत, रैंकिंग या रिकॉर्ड सहेजा नहीं जाता।',
        fourthWinTitle: 'चौथी गोटी पूरी!',
        fourthWinSub: 'गुल या पास का सवाल छोड़ा गया',
        fourthWinBody: 'आखिरी विजेता गोटी सीधे पूरी होती है (केवल डेमो पूर्वावलोकन — कुछ सहेजा नहीं जाता)।',
        gulAutoPassTitle: 'समय समाप्त: स्वतः पास',
        gulAutoPassSub: 'टाइमर 0 सेकंड पर पहुंचा',
        gulAutoPassBody: 'गुल या पास खुले रहते समय खत्म हो गया, इसलिए {n} स्वतः पास हुआ और गोटी सुरक्षित रही।',
        bonusTurnReady: '⭐ बोनस बारी तैयार',
        timerGreen: 'हरा',
        timerAmber: 'नारंगी',
        timerRed: 'लाल अलर्ट',
        noMoreWish: '✓ और विश नहीं',
        wishReady: '✨ विश तैयार: {a}+{b}',
        wishWait: '✨ विश: {a}+{b} • प्रतीक्षा {cd}',
        wishLabel: '🌠 विश: {a} + {b}',
        tierDethrone: 'डिथ्रोन',
        tierHeat: 'हीट',
        tierRace: 'दौड़',
        playlistTitleCard: 'पाठ {n} / {total}: {title}',
        playlistBadgePrefix: 'पाठ {n}/{total}',
        playlistStepsSub: '{n} चरण',
        playlistSkipLesson: 'पाठ छोड़ें',
    },
    es: {
        penaltyTokenCount: '{n} ficha(s)',
        saveSavedTitle: '¡FICHA SALVADA!',
        saveSavedBody: '{victim} quedó protegido con escudo gratis. ¡{attacker} no gana turno extra!',
        gulPassedTitle: 'PASÓ',
        gulPassedBody: '{n} pasó el turno y siguió en la casilla 52. ¡Si el reloj acaba también pasa!',
        coloredWinTitle: '¡VICTORIA EN RUTA!',
        coloredWinSub: '{n} • Las 4 fichas en 51–56',
        coloredWinBody: 'Solo vista previa de demo — sin pantalla final, clasificación ni datos guardados.',
        fourthWinTitle: '¡4.ª FICHA EN META!',
        fourthWinSub: 'Se omitió Gul o Pasar',
        fourthWinBody: 'La ficha ganadora entra directo (solo demo — sin guardar ni pantalla final).',
        gulAutoPassTitle: 'TIEMPO AGOTADO: PASÓ',
        gulAutoPassSub: 'El reloj llegó a 0s',
        gulAutoPassBody: 'Se acabó el tiempo en Gul o Pasar, así que {n} pasó solo y mantuvo la ficha segura.',
        bonusTurnReady: '⭐ Turno extra listo',
        timerGreen: 'VERDE',
        timerAmber: 'ÁMBAR',
        timerRed: 'ROJO',
        noMoreWish: '✓ Sin más deseos',
        wishReady: '✨ Deseo listo: {a}+{b}',
        wishWait: '✨ Deseo: {a}+{b} • Espera {cd}',
        wishLabel: '🌠 Deseo: {a} + {b}',
        tierDethrone: 'DESTRONAR',
        tierHeat: 'PRESIÓN',
        tierRace: 'CARRERA',
        playlistTitleCard: 'Lección {n} de {total}: {title}',
        playlistBadgePrefix: 'Lección {n}/{total}',
        playlistStepsSub: '{n} pasos',
        playlistSkipLesson: 'Saltar lección',
    },
    fr: {
        penaltyTokenCount: '{n} pion(s)',
        saveSavedTitle: 'PION SAUVÉ !',
        saveSavedBody: '{victim} reste protégé par un bouclier gratuit. {attacker} n’a pas de tour bonus !',
        gulPassedTitle: 'PASSÉ',
        gulPassedBody: '{n} passe son tour et reste sur la case 52. À 0s, le jeu passe aussi !',
        coloredWinTitle: 'VICTOIRE DU COULOIR !',
        coloredWinSub: '{n} • 4 pions sur 51–56',
        coloredWinBody: 'Aperçu démo uniquement — aucun classement, victoire réelle ni donnée sauvée.',
        fourthWinTitle: '4e PION TERMINÉ !',
        fourthWinSub: 'Choix Gul ou Passer ignoré',
        fourthWinBody: 'Le 4e pion gagnant entre directement (aperçu démo — rien n’est enregistré).',
        gulAutoPassTitle: 'TEMPS ÉCOULÉ : PASSÉ',
        gulAutoPassSub: 'Minuteur à 0s',
        gulAutoPassBody: 'Le temps a expiré sur Gul ou Passer : {n} a passé automatiquement en sécurité.',
        bonusTurnReady: '⭐ Tour bonus prêt',
        timerGreen: 'VERT',
        timerAmber: 'ORANGE',
        timerRed: 'ROUGE',
        noMoreWish: '✓ Plus de vœu',
        wishReady: '✨ Vœu prêt : {a}+{b}',
        wishWait: '✨ Vœu : {a}+{b} • Attente {cd}',
        wishLabel: '🌠 Vœu : {a} + {b}',
        tierDethrone: 'DÉTRÔNER',
        tierHeat: 'PRESSION',
        tierRace: 'COURSE',
        playlistTitleCard: 'Leçon {n} sur {total} : {title}',
        playlistBadgePrefix: 'Leçon {n}/{total}',
        playlistStepsSub: '{n} étapes',
        playlistSkipLesson: 'Passer la leçon',
    },
    ar: {
        penaltyTokenCount: '{n} قطعة',
        saveSavedTitle: 'تم إنقاذ القطعة!',
        saveSavedBody: 'بقي {victim} محمياً بدرع مجاني. لا يحصل {attacker} على دور إضافي!',
        gulPassedTitle: 'تم التمرير',
        gulPassedBody: 'مرّر {n} الدور وبقي في المربع 52. عند انتهاء الوقت يتم التمرير تلقائياً!',
        coloredWinTitle: 'فوز المسار الملون!',
        coloredWinSub: '{n} • القطع الأربع في 51–56',
        coloredWinBody: 'معاينة عرض تجريبي فقط — بلا فوز فعلي أو ترتيب أو حفظ نتائج.',
        fourthWinTitle: 'وصلت القطعة الرابعة!',
        fourthWinSub: 'تم تخطي سؤال غول أم تمرير',
        fourthWinBody: 'تنهي القطعة الفائزة مباشرة (معاينة عرض تجريبي فقط بلا حفظ).',
        gulAutoPassTitle: 'انتهى الوقت: تمرير تلقائي',
        gulAutoPassSub: 'وصل المؤقت إلى 0ث',
        gulAutoPassBody: 'انتهى الوقت أثناء فتح غول أم تمرير، فمرّر {n} تلقائياً وبقيت القطعة آمنة.',
        bonusTurnReady: '⭐ دور إضافي جاهز',
        timerGreen: 'أخضر',
        timerAmber: 'كهرماني',
        timerRed: 'أحمر وميض',
        noMoreWish: '✓ لا مزيد من الأمنيات',
        wishReady: '✨ أمنية جاهزة: {a}+{b}',
        wishWait: '✨ أمنية: {a}+{b} • انتظار {cd}',
        wishLabel: '🌠 أمنية: {a} + {b}',
        tierDethrone: 'إسقاط المتصدر',
        tierHeat: 'ضغط',
        tierRace: 'سباق',
        playlistTitleCard: 'الدرس {n} من {total}: {title}',
        playlistBadgePrefix: 'درس {n}/{total}',
        playlistStepsSub: '{n} خطوات',
        playlistSkipLesson: 'تخطي الدرس',
    },
};

export const DEMO_NOTICE_TEXT_BATCH1: Record<
    'ur' | 'hi' | 'es' | 'fr' | 'ar',
    Record<string, DemoNoticeEntry>
> = {
    ur: {
        basics_capture_enemy: { captureNotice: '⚔️ لال نے ہرا کو پیٹا! +1 اضافی باری' },
        exit_need_six: { toastMessage: 'بیس سے گوٹی نکالنے کے لیے 6 لائیں' },
        exit_unlimited_bonus: { toastMessage: 'ڈبل 6! اضافی رول ملا (کوئی حد نہیں)' },
        cap_roll_five: { captureNotice: '⚠️ پیٹنا موجود ہے! ضروری: 1' },
        cap_land_and_return: { captureNotice: '⚔️ لال نے ہرا کو پیٹا! +1 اضافی رول ملا' },
        cap_bonus_roll: { toastMessage: 'پیٹنے سے اضافی رول کھل گیا!' },
        poora_single_blocked: { toastMessage: 'مرکز کے قریب اگر دوسرا دانہ پھنس جائے تو اکیلی چال بند ہے' },
        poora_combined_sprint: { toastMessage: 'مجموعی چال: 4 + 2 = 6 سیدھے رنگین راستے میں!' },
        poora_spend_both: { toastMessage: 'دونوں دانے لگے: 3 سے 55 + 2 سے مرکز (56)!' },
        safe_shared_landing: { toastMessage: 'محفوظ اسٹار خانہ — دونوں گوٹیاں سلامت!' },
        safe_hostile_start: { toastMessage: 'چاروں رنگین اسٹارٹ خانے ہر کھلاڑی کے لیے محفوظ ہیں' },
        stack_one_token: { captureNotice: '⚔️ 1 بمقابلہ 1: اکیلی گوٹی فوراً پٹ جاتی ہے!' },
        stack_two_pair_attack: { captureNotice: '⚔️ 2 بمقابلہ 2! دو حملہ آور جوڑی توڑتے ہیں (+1 اضافی باری)' },
        stack_three_odd_one_out: { captureNotice: '⚔️ 3 گوٹیوں میں سے صرف کھلی تیسری گوٹی پٹتی ہے!' },
        stack_four_safe_vs_three: { toastMessage: '4 گوٹیاں (2 جوڑیاں): 3 حملہ آور بھی نہیں پیٹ سکتے!' },
        stack_four_need_four: { captureNotice: '⚔️ 4 بمقابلہ 4! پورا 4 کا اسٹیک بیس واپس (+1 اضافی باری)' },
        aband_split_move: { toastMessage: 'ایک ساتھی ہٹانے سے دوسری گوٹی اکیلی رہ گئی!' },
        aband_how_to_stay_safe: { toastMessage: 'دونوں ساتھی ایک ساتھ خانہ 15 سے نکلے — دونوں محفوظ!' },
        quota_roll_obligations: { captureNotice: '⚠️ لازمی پیٹنا موجود: 2 ضروری' },
        quota_two_captures_needed: { captureNotice: '⚠️ لازمی پیٹنا موجود: 2 ضروری' },
        quota_skip_warning: { captureNotice: '⚠️ لازمی پیٹنا موجود: 2 ضروری' },
        quota_double_capture_win: { captureNotice: '⚔️ 2/2 پیٹنا مکمل! +1 اضافی باری ملی' },
        save_free_used: { toastMessage: '🛡️ بچ گئی! 1 / 2 مفت ڈھال باقی — ہرا کو اضافی باری نہیں۔' },
        save_no_bonus_turn: { toastMessage: 'ہرا نے باقی 1 چلا — کوئی اضافی باری نہیں ملی!' },
        gul_pass_result: { toastMessage: '🛑 پاس! لال خانہ 52 پر رہا (ٹائم آؤٹ پر بھی خودکار پاس)۔' },
        gul_final_no_prompt_win: { toastMessage: '🏁 چوتھی گوٹی مکمل — گُل کا سوال نہیں! (صرف ڈیمو)' },
        wish_pill_locked: { toastMessage: '✓ مزید وش نہیں — میچ میں 1 بار استعمال ہوئی (صرف ڈیمو)۔' },
        rivalry_dethrone_tier: {
            rivalryBanner: {
                title: 'ہدف لاک • لال (88%)',
                message: 'لال 88% پر ہے! جیتنے سے پہلے لیڈر کو روکیں!',
            },
        },
        rivalry_leader_hit: {
            rivalryBanner: {
                title: 'لیڈر گر گیا • ہرا نے لال کو پیٹا',
                message: 'ہرا نے لیڈر کو واپس بیس پر بھیج دیا!',
            },
        },
        rivalry_grudge_payback: {
            rivalryBanner: {
                title: 'بدلہ پورا! • لال بمقابلہ ہرا',
                message: 'لال نے جوابی پیٹنے سے اپنا بدلہ لے لیا!',
            },
        },
    },
    hi: {
        basics_capture_enemy: { captureNotice: '⚔️ लाल ने हरा को काटा! +1 बोनस बारी' },
        exit_need_six: { toastMessage: 'बेस से गोटी निकालने के लिए 6 लाएं' },
        exit_unlimited_bonus: { toastMessage: 'डबल 6! बोनस रोल मिला (कोई सीमा नहीं)' },
        cap_roll_five: { captureNotice: '⚠️ कटाई उपलब्ध! आवश्यक: 1' },
        cap_land_and_return: { captureNotice: '⚔️ लाल ने हरा को काटा! +1 बोनस रोल मिला' },
        cap_bonus_roll: { toastMessage: 'कटाई से बोनस रोल अनलॉक!' },
        poora_single_blocked: { toastMessage: 'होम के पास दूसरा पासा बेकार बचे तो एकल चाल बंद है' },
        poora_combined_sprint: { toastMessage: 'संयुक्त चाल: 4 + 2 = 6 सीधे होम पथ में!' },
        poora_spend_both: { toastMessage: 'दोनों पासे चले: 3 से 55 + 2 से केंद्र (56)!' },
        safe_shared_landing: { toastMessage: 'साझा सुरक्षित तारा — दोनों गोटियाँ सुरक्षित!' },
        safe_hostile_start: { toastMessage: 'सभी 4 रंगीन स्टार्ट खाने हर खिलाड़ी के लिए सुरक्षित हैं' },
        stack_one_token: { captureNotice: '⚔️ 1 बनाम 1: अकेली गोटी तुरंत कट जाती है!' },
        stack_two_pair_attack: { captureNotice: '⚔️ 2 बनाम 2! दो हमलावर जोड़ी तोड़ते हैं (+1 बोनस बारी)' },
        stack_three_odd_one_out: { captureNotice: '⚔️ 3 गोटियों में केवल खुली तीसरी गोटी कटती है!' },
        stack_four_safe_vs_three: { toastMessage: '4 गोटियाँ (2 जोड़ियाँ): 3 हमलावर भी नहीं काट सकते!' },
        stack_four_need_four: { captureNotice: '⚔️ 4 बनाम 4! पूरी 4-गोटी बेस पर लौटी (+1 बोनस)' },
        aband_split_move: { toastMessage: 'एक साथी हटाने से दूसरी गोटी असुरक्षित रह गई!' },
        aband_how_to_stay_safe: { toastMessage: 'दोनों साथी खाना 15 से साथ हटे — दोनों सुरक्षित!' },
        quota_roll_obligations: { captureNotice: '⚠️ अनिवार्य कटाई उपलब्ध: 2 आवश्यक' },
        quota_two_captures_needed: { captureNotice: '⚠️ अनिवार्य कटाई उपलब्ध: 2 आवश्यक' },
        quota_skip_warning: { captureNotice: '⚠️ अनिवार्य कटाई उपलब्ध: 2 आवश्यक' },
        quota_double_capture_win: { captureNotice: '⚔️ 2/2 कटाई पूरी! +1 बोनस बारी मिली' },
        save_free_used: { toastMessage: '🛡️ बच गई! 1 / 2 मुफ़्त ढाल शेष — हरा को बोनस नहीं।' },
        save_no_bonus_turn: { toastMessage: 'हरा ने शेष 1 चला — कोई बोनस बारी नहीं मिली!' },
        gul_pass_result: { toastMessage: '🛑 पास! लाल 52 पर रहा (टाइमआउट पर भी स्वतः पास)।' },
        gul_final_no_prompt_win: { toastMessage: '🏁 चौथी गोटी पूरी — गुल का सवाल नहीं! (केवल डेमो)' },
        wish_pill_locked: { toastMessage: '✓ और विश नहीं — मैच में 1 बार उपयोग हुआ (केवल डेमो)।' },
        rivalry_dethrone_tier: {
            rivalryBanner: {
                title: 'लक्ष्य लॉक • लाल (88%)',
                message: 'लाल 88% पर है! जीतने से पहले लीडर को रोकें!',
            },
        },
        rivalry_leader_hit: {
            rivalryBanner: {
                title: 'लीडर गिराया • हरा ने लाल को काटा',
                message: 'हरा ने लीडर को वापस बेस पर भेज दिया!',
            },
        },
        rivalry_grudge_payback: {
            rivalryBanner: {
                title: 'बदला पूरा! • लाल बनाम हरा',
                message: 'लाल ने जवाबी कटाई से बदला पूरा किया!',
            },
        },
    },
    es: {
        basics_capture_enemy: { captureNotice: '⚔️ ¡Rojo capturó a Verde! +1 Turno extra' },
        exit_need_six: { toastMessage: 'Saca un 6 para sacar una ficha de la base' },
        exit_unlimited_bonus: { toastMessage: '¡Doble 6! Tirada extra (sin límite)' },
        cap_roll_five: { captureNotice: '⚠️ ¡Captura disponible! Requeridas: 1' },
        cap_land_and_return: { captureNotice: '⚔️ ¡Rojo capturó a Verde! +1 Tirada extra' },
        cap_bonus_roll: { toastMessage: '¡Tirada extra desbloqueada por captura!' },
        poora_single_blocked: { toastMessage: 'Cerca de meta no puedes bloquear el otro dado' },
        poora_combined_sprint: { toastMessage: 'Total combinado: 4 + 2 = 6 ¡entra en la recta!' },
        poora_spend_both: { toastMessage: 'Ambos dados usados: 3 a 55 + 2 a Meta (56)!' },
        safe_shared_landing: { toastMessage: 'Estrella segura compartida — ¡ambas a salvo!' },
        safe_hostile_start: { toastMessage: 'Las 4 casillas de salida protegen a todos' },
        stack_one_token: { captureNotice: '⚔️ 1 contra 1: ¡una ficha sola cae al instante!' },
        stack_two_pair_attack: { captureNotice: '⚔️ ¡2 contra 2! Dos fichas rompen una pareja (+1)' },
        stack_three_odd_one_out: { captureNotice: '⚔️ En 3 fichas solo cae la 3.ª expuesta!' },
        stack_four_safe_vs_three: { toastMessage: '4 fichas (2 parejas): ¡ni 3 atacantes capturan!' },
        stack_four_need_four: { captureNotice: '⚔️ ¡4 contra 4! Pila completa a la base (+1)' },
        aband_split_move: { toastMessage: '¡Mover una ficha deja sola a su compañera!' },
        aband_how_to_stay_safe: { toastMessage: 'Ambas dejaron la casilla 15 juntas — ¡a salvo!' },
        quota_roll_obligations: { captureNotice: '⚠️ Capturas obligatorias disponibles: 2' },
        quota_two_captures_needed: { captureNotice: '⚠️ Capturas obligatorias disponibles: 2' },
        quota_skip_warning: { captureNotice: '⚠️ Capturas obligatorias disponibles: 2' },
        quota_double_capture_win: { captureNotice: '⚔️ ¡2/2 capturas hechas! +1 Turno extra' },
        save_free_used: { toastMessage: '🛡️ ¡Salvada! 1 / 2 escudos gratis — sin extra.' },
        save_no_bonus_turn: { toastMessage: 'Verde jugó el 1 restante — ¡sin turno extra!' },
        gul_pass_result: { toastMessage: '🛑 ¡Pasó! Rojo queda en 52 (0s también pasa).' },
        gul_final_no_prompt_win: { toastMessage: '🏁 4.ª ficha en meta — ¡sin aviso Gul! (Demo)' },
        wish_pill_locked: { toastMessage: '✓ Sin más deseos — 1 uso por partida (Demo).' },
        rivalry_dethrone_tier: {
            rivalryBanner: {
                title: 'OBJETIVO FIJADO • ROJO (88%)',
                message: '¡Rojo lleva 88%! ¡Frena al líder antes de ganar!',
            },
        },
        rivalry_leader_hit: {
            rivalryBanner: {
                title: 'LÍDER DESTRONADO • VERDE A ROJO',
                message: '¡Verde devolvió al líder a la base!',
            },
        },
        rivalry_grudge_payback: {
            rivalryBanner: {
                title: '¡REVANCHA! • ROJO VS VERDE',
                message: '¡Rojo cobró su revancha capturando a Verde!',
            },
        },
    },
    fr: {
        basics_capture_enemy: { captureNotice: '⚔️ Rouge a capturé Vert ! +1 Tour bonus' },
        exit_need_six: { toastMessage: 'Faites un 6 pour sortir un pion de la base' },
        exit_unlimited_bonus: { toastMessage: 'Double 6 ! Relance bonus (sans limite)' },
        cap_roll_five: { captureNotice: '⚠️ Capture disponible ! Requise : 1' },
        cap_land_and_return: { captureNotice: '⚔️ Rouge a capturé Vert ! +1 Relance bonus' },
        cap_bonus_roll: { toastMessage: 'Relance bonus débloquée par capture !' },
        poora_single_blocked: { toastMessage: 'Coup simple bloqué s’il rend l’autre dé injouable' },
        poora_combined_sprint: { toastMessage: 'Somme combinée : 4 + 2 = 6 entre dans le couloir !' },
        poora_spend_both: { toastMessage: 'Les deux dés joués : 3 vers 55 + 2 au Centre (56) !' },
        safe_shared_landing: { toastMessage: 'Étoile sûre partagée — pions protégés !' },
        safe_hostile_start: { toastMessage: 'Les 4 cases Départ protègent tous les joueurs' },
        stack_one_token: { captureNotice: '⚔️ 1 contre 1 : un pion seul est capturé !' },
        stack_two_pair_attack: { captureNotice: '⚔️ 2 contre 2 ! Deux pions brisent une paire (+1)' },
        stack_three_odd_one_out: { captureNotice: '⚔️ Pile de 3 : seul le 3e pion exposé est pris !' },
        stack_four_safe_vs_three: { toastMessage: 'Pile de 4 (2 paires) : 3 attaquants échouent !' },
        stack_four_need_four: { captureNotice: '⚔️ 4 contre 4 ! Toute la pile à la base (+1)' },
        aband_split_move: { toastMessage: 'Partir avec 1 pion laisse l’autre sans défense !' },
        aband_how_to_stay_safe: { toastMessage: 'Les deux partenaires quittent la case 15 ensemble !' },
        quota_roll_obligations: { captureNotice: '⚠️ Captures obligatoires : 2 requises' },
        quota_two_captures_needed: { captureNotice: '⚠️ Captures obligatoires : 2 requises' },
        quota_skip_warning: { captureNotice: '⚠️ Captures obligatoires : 2 requises' },
        quota_double_capture_win: { captureNotice: '⚔️ 2/2 captures réussies ! +1 Tour bonus' },
        save_free_used: { toastMessage: '🛡️ Sauvé ! 1 / 2 bouclier restant — pas de bonus.' },
        save_no_bonus_turn: { toastMessage: 'Vert joue son 1 restant — aucun tour bonus !' },
        gul_pass_result: { toastMessage: '🛑 Passé ! Rouge reste en 52 (auto-passe à 0s).' },
        gul_final_no_prompt_win: { toastMessage: '🏁 4e pion fini — sans question Gul ! (Démo)' },
        wish_pill_locked: { toastMessage: '✓ Plus de vœu — 1 utilisation par partie (Démo).' },
        rivalry_dethrone_tier: {
            rivalryBanner: {
                title: 'CIBLE VERROUILLÉE • ROUGE (88%)',
                message: 'Rouge est à 88% ! Stoppez le meneur vite !',
            },
        },
        rivalry_leader_hit: {
            rivalryBanner: {
                title: 'MENEUR DÉTRÔNÉ • VERT SUR ROUGE',
                message: 'Vert renvoie le meneur à la base !',
            },
        },
        rivalry_grudge_payback: {
            rivalryBanner: {
                title: 'REVANCHE ! • ROUGE VS VERT',
                message: 'Rouge prend sa revanche sur Vert !',
            },
        },
    },
    ar: {
        basics_capture_enemy: { captureNotice: '⚔️ أسر أحمر قطعة أخضر! +1 دور إضافي' },
        exit_need_six: { toastMessage: 'ارمِ 6 لإخراج قطعة من القاعدة' },
        exit_unlimited_bonus: { toastMessage: 'دبل 6! رمية إضافية (بلا حد)' },
        cap_roll_five: { captureNotice: '⚠️ الأسر متاح! المطلوب: 1' },
        cap_land_and_return: { captureNotice: '⚔️ أسر أحمر قطعة أخضر! +1 رمية إضافية' },
        cap_bonus_roll: { toastMessage: 'تفتحت رمية إضافية من الأسر!' },
        poora_single_blocked: { toastMessage: 'يُمنع لعب نرد واحد إذا عطّل النرد الثاني قرب المركز' },
        poora_combined_sprint: { toastMessage: 'المجموع: 4 + 2 = 6 يدخل المسار الملون!' },
        poora_spend_both: { toastMessage: 'استُخدم النردان: 3 إلى 55 + 2 إلى المركز (56)!' },
        safe_shared_landing: { toastMessage: 'نجمة آمنة مشتركة — القطعتان محميتان!' },
        safe_hostile_start: { toastMessage: 'مربعات البداية الأربعة آمنة لجميع اللاعبين' },
        stack_one_token: { captureNotice: '⚔️ 1 ضد 1: القطعة الوحيدة تُؤسر فوراً!' },
        stack_two_pair_attack: { captureNotice: '⚔️ 2 ضد 2! قطعتان تكسران الزوج (+1 دور إضافي)' },
        stack_three_odd_one_out: { captureNotice: '⚔️ في كومة 3 تُؤسر القطعة الثالثة المكشوفة فقط!' },
        stack_four_safe_vs_three: { toastMessage: 'كومة 4 (زوجان): حتى 3 مهاجمين لا يكسرونها!' },
        stack_four_need_four: { captureNotice: '⚔️ 4 ضد 4! عادت الكومة كاملة للقاعدة (+1)' },
        aband_split_move: { toastMessage: 'تحريك قطعة واحدة يترك شريكتها مكشوفة!' },
        aband_how_to_stay_safe: { toastMessage: 'غادرت القطعتان المربع 15 معاً بأمان!' },
        quota_roll_obligations: { captureNotice: '⚠️ الأسر الإلزامي متاح: مطلوب 2' },
        quota_two_captures_needed: { captureNotice: '⚠️ الأسر الإلزامي متاح: مطلوب 2' },
        quota_skip_warning: { captureNotice: '⚠️ الأسر الإلزامي متاح: مطلوب 2' },
        quota_double_capture_win: { captureNotice: '⚔️ اكتمل الأسر 2/2! +1 دور إضافي' },
        save_free_used: { toastMessage: '🛡️ تم الإنقاذ! بقي 1 / 2 درع مجاني — بلا دور إضافي.' },
        save_no_bonus_turn: { toastMessage: 'أنهى أخضر الرقم 1 المتبقي — بلا دور إضافي!' },
        gul_pass_result: { toastMessage: '🛑 تم التمرير! بقي أحمر في 52 (ويمرر تلقائياً عند 0ث).' },
        gul_final_no_prompt_win: { toastMessage: '🏁 القطعة الرابعة وصلت — بلا سؤال غول! (تجريبي)' },
        wish_pill_locked: { toastMessage: '✓ لا مزيد من الأمنيات — استُخدمت مرة بالمباراة (تجريبي).' },
        rivalry_dethrone_tier: {
            rivalryBanner: {
                title: 'تم تحديد الهدف • أحمر (88%)',
                message: 'وصل أحمر إلى 88%! أوقف المتصدر قبل فوزه!',
            },
        },
        rivalry_leader_hit: {
            rivalryBanner: {
                title: 'إسقاط المتصدر • أخضر أسر أحمر',
                message: 'أعاد أخضر المتصدر إلى القاعدة!',
            },
        },
        rivalry_grudge_payback: {
            rivalryBanner: {
                title: 'رد الثأر! • أحمر ضد أخضر',
                message: 'أخذ أحمر بثأره وأسر قطعة أخضر!',
            },
        },
    },
};

export const DEMO_LESSON_TEXT_BATCH1: Record<
    'ur' | 'hi' | 'es' | 'fr' | 'ar',
    Partial<Record<ActiveDemoLessonId, DemoLessonStepDict>>
> = {
    ur: {
        howto_basics: {
            basics_base_yard: {
                title: 'آپ کا بیس',
                text: 'ہر کھلاڑی کی 4 گوٹیاں کونے کے بیس میں ہوتی ہیں۔ گوٹی نکالنے کے لیے 6 لائیں۔',
            },
            basics_roll_six: {
                title: 'دو دانے چلائیں',
                text: 'باری پر دونوں دانے چلتے ہیں۔ لال کو 6 اور 3 ملا، اب بیس سے گوٹی نکل سکتی ہے۔',
            },
            basics_exit_base: {
                title: 'اسٹارٹ خانے پر آئیں',
                text: '6 سے گوٹی اپنے رنگین اسٹارٹ خانے پر رکھیں۔ یہ ایک محفوظ خانہ ہے۔',
            },
            basics_capture_enemy: {
                title: 'پیٹنا اور اضافی باری',
                text: '3 سے ہرا کو پیٹیں۔ ہرا بیس واپس جائے گا اور آپ کو +1 اضافی باری ملے گی!',
            },
            basics_safe_star: {
                title: 'محفوظ اسٹار خانے',
                text: 'اسٹار خانے ہر گوٹی کو بچاتے ہیں۔ یہاں کوئی آپ کو نہیں پیٹ سکتا۔',
            },
            basics_home_stretch: {
                title: 'رنگین راستہ',
                text: 'پورا چکر لگا کر اپنے رنگین راستے میں آئیں، جہاں تمام مخالفین سے حفاظت ہے۔',
            },
            basics_center_home: {
                title: 'مرکز اور جیت',
                text: 'اپنے رنگین راستے یا مرکز (56) میں چاروں گوٹیاں پہنچا کر جیتیں!',
            },
        },
        rule_exit_double6: {
            exit_need_six: {
                title: 'نکلنے کے لیے 6 چاہیے',
                text: 'اس بار 6 نہیں آیا (4 اور 2)۔ بغیر 6 کے گوٹیاں بیس سے نہیں نکل سکتیں۔',
            },
            exit_single_six: {
                title: 'ایک 6 سے ایک گوٹی',
                text: 'ایک 6 سے 1 گوٹی اسٹارٹ خانے پر آتی ہے پھر 3 چلتا ہے۔ اکیلے 6 پر اضافی باری نہیں ملتی۔',
            },
            exit_roll_double6: {
                title: 'ڈبل 6 آ گیا!',
                text: 'ڈبل 6 سے آپ ایک ساتھ دو گوٹیاں نکال سکتے ہیں اور اضافی باری پکی ملتی ہے۔',
            },
            exit_deploy_two: {
                title: 'دو گوٹیاں نکالیں',
                text: 'دونوں 6 سے لال کی دو اور گوٹیاں ایک ساتھ اسٹارٹ خانے پر آ جاتی ہیں۔',
            },
            exit_unlimited_bonus: {
                title: 'لامحدود ڈبل 6',
                text: 'ہر بار ڈبل 6 پر نئی اضافی باری ملتی ہے — لگاتار 3 کی کوئی پابندی نہیں!',
            },
        },
        rule_capture_bonus: {
            cap_safe_vs_open: {
                title: 'محفوظ اسٹار خانہ بمقابلہ کھلا خانہ',
                text: 'پیلا اسٹار خانے (8) پر محفوظ ہے، مگر ہرا خانہ 9 پر اکیلا کھلا ہے۔',
            },
            cap_roll_five: {
                title: 'لازمی پیٹنے کا اصول',
                text: 'لال کو 5 اور 2 ملا۔ ہرا کھلے خانے پر 5 قدم آگے ہے، اس لیے پیٹنا لازمی ہے!',
            },
            cap_land_and_return: {
                title: 'پیٹیں اور بیس بھیجیں',
                text: 'لال 5 سے ہرا پر پہنچتا ہے، اسے بیس بھیجتا ہے اور اضافی باری پاتا ہے۔',
            },
            cap_bonus_roll: {
                title: 'باقی دانہ اور اضافی رول',
                text: 'باقی 2 چلنے کے بعد لال فوراً پیٹنے کی اضافی باری چلتا ہے!',
            },
        },
        rule_poora_total: {
            poora_roll_4_2: {
                title: 'پورا ٹوٹل اصول',
                text: 'لال مرکز سے 7 قدم دور ہے اور 4 اور 2 آیا۔ ممکن ہو تو دونوں دانے چلنا لازمی ہے۔',
            },
            poora_single_blocked: {
                title: 'دوسرا دانہ ضائع نہ ہو',
                text: 'صرف 4 سے 53 پر آ کر 2 پھنس جاتا ہے، اور صرف 2 سے 51 پر آ کر 4 پھنس جاتا ہے!',
            },
            poora_combined_sprint: {
                title: 'مجموعہ چلائیں (4 + 2 = 6)',
                text: 'ڈبل ٹیپ کر کے ایک ساتھ 6 قدم چلیں اور خانہ 55 پر آ کر دونوں دانے لگائیں۔',
            },
            poora_pair_order: {
                title: 'دو گوٹیاں اور درست ترتیب',
                text: 'اب لال 52 اور 54 پر ہے اور 3 اور 2 آیا۔ صرف ایک ترتیب دونوں دانے لگا سکتی ہے۔',
            },
            poora_spend_both: {
                title: 'دونوں دانے پورے کریں',
                text: 'گوٹی 1 کو 3 سے 55 پر اور گوٹی 2 کو 2 سے مرکز (56) میں پہنچائیں۔ کچھ ضائع نہیں!',
            },
        },
        rule_safe_squares: {
            safe_start_squares: {
                title: 'رنگین اسٹارٹ خانے',
                text: 'ہر کھلاڑی کا رنگین اسٹارٹ خانہ محفوظ ہے۔ وہاں کوئی بھی گوٹی نہیں پٹتی۔',
            },
            safe_star_squares: {
                title: 'محفوظ اسٹار خانے (★)',
                text: 'بورڈ کے چاروں اسٹار خانے دوست اور دشمن سب گوٹیوں کو بچاتے ہیں۔',
            },
            safe_shared_landing: {
                title: 'بغیر پیٹے ساتھ بیٹھنا',
                text: 'لال 4 قدم چل کر اسٹار خانے پر ہرا کے ساتھ رکتا ہے۔ دونوں محفوظ رہتے ہیں۔',
            },
            safe_hostile_start: {
                title: 'مخالف کا اسٹارٹ خانہ بھی محفوظ',
                text: 'لال سیدھا ہرا کے اسٹارٹ خانے پر آیا! ہر اسٹارٹ خانہ سب رنگوں کو بچاتا ہے۔',
            },
            safe_home_stretch: {
                title: 'رنگین راستہ',
                text: 'اپنے رنگین راستے (51–56) میں مخالف نہیں آ سکتا، گوٹیاں 100% محفوظ ہیں۔',
            },
        },
        rule_pairs_stacks: {
            stack_one_token: {
                title: '1 گوٹی: کھلا ہدف',
                text: 'کھلے خانے پر اکیلی گوٹی (1) بے سہارا ہے۔ 1 مخالف اسے فوراً پیٹ دیتا ہے۔',
            },
            stack_two_pair_shield: {
                title: '2 گوٹیاں: محفوظ جوڑی',
                text: 'ایک رنگ کی 2 گوٹیاں جوڑی بناتی ہیں۔ اکیلا حملہ آور (1 بمقابلہ 2) اسے نہیں پیٹ سکتا۔',
            },
            stack_two_pair_attack: {
                title: '2 بمقابلہ 2: جوڑی توڑنا',
                text: 'لال کی پہلی گوٹی وہاں تھی، دوسری آتے ہی 2 بمقابلہ 2 سے ہرا کی جوڑی پٹ گئی!',
            },
            stack_three_odd_one_out: {
                title: '3 گوٹیاں: تیسری کھلی ہے',
                text: '3 گوٹیوں میں 2 محفوظ جوڑی رہتی ہیں، 1 حملہ آور صرف کھلی تیسری گوٹی پیٹتا ہے!',
            },
            stack_four_safe_vs_three: {
                title: '4 گوٹیاں: دوہری جوڑی',
                text: '4 گوٹیاں 2 محفوظ جوڑیاں ہیں، یہاں 3 حملہ آور بھی کچھ نہیں پیٹ سکتے۔',
            },
            stack_four_need_four: {
                title: '4 بمقابلہ 4: پورا اسٹیک پٹ گیا',
                text: 'چوتھا حملہ آور آتے ہی دونوں جوڑیاں ٹوٹ جاتی ہیں اور چاروں بیس واپس جاتے ہیں!',
            },
        },
        rule_abandoned_pair: {
            aband_contested_pair: {
                title: 'دشمن کے ساتھ جوڑی',
                text: 'لال کی جوڑی خانہ 15 پر ہرا کے ساتھ ہے۔ جب تک دونوں ساتھ ہیں، لال محفوظ ہے۔',
            },
            aband_split_move: {
                title: 'ایک ساتھی اکیلا چھوڑنا',
                text: 'لال نے 4 اور 2 سے ایک گوٹی آگے بھگائی۔ پیچھے رہی گوٹی ہرا کے نیچے کھلی رہ گئی۔',
            },
            aband_turn_end_forfeit: {
                title: 'جوڑی چھوڑنے پر واپسی',
                text: 'باری ختم ہونے پر دشمن کے نیچے اکیلی چھوڑی گوٹی بیس واپس جاتی ہے (اضافی باری نہیں)۔',
            },
            aband_how_to_stay_safe: {
                title: 'نقصان سے کیسے بچیں',
                text: 'دونوں گوٹیوں کو ایک ساتھ نکالیں (جیسے 4 اور 4) یا پہلے مخالف کو پیٹیں۔',
            },
        },
        rule_capture_quota_penalty: {
            quota_roll_obligations: {
                title: 'لازمی پیٹنے کی حد',
                text: 'ہر جائز پیٹنا آپ کے کوٹے میں جڑتا ہے۔ 5 اور 2 پر لال کے لیے 2 بار پیٹنا موجود ہے!',
            },
            quota_two_captures_needed: {
                title: 'ہر موقع شمار ہوتا ہے',
                text: 'گوٹی 1 (5 پر) اور گوٹی 2 (2 پر) دونوں پیٹ سکتی ہیں۔ ایک بھی چھوڑی تو جرمانہ ہوگا۔',
            },
            quota_skip_warning: {
                title: 'پیٹنا چھوڑنے کی وارننگ',
                text: 'پیٹنا چھوڑ کر چلنے پر وارننگ آتی ہے: واپس جا کر پیٹیں یا خطرے پر جاری رکھیں۔',
            },
            quota_continue_miss: {
                title: 'کوٹہ نظر انداز کرنا',
                text: 'اگر آپ جاری رکھیں دبائیں اور پیٹنا نہ کریں تو پہلے آپ کی چال پوری ہوتی ہے۔',
            },
            quota_penalty_popup: {
                title: 'جرمانے پر بیس واپسی',
                text: 'باری کے آخر میں جس گوٹی نے پیٹنا چھوڑا وہ چمک کر سیدھی بیس واپس جاتی ہے!',
            },
            quota_double_capture_win: {
                title: 'پیٹیں اور اضافی باری پائیں',
                text: 'دونوں لازمی پیٹنا پورے کر کے جرمانے سے بچیں اور +1 اضافی باری جیتیں!',
            },
        },
        rule_save_your_token: {
            save_incoming_attack: {
                title: 'لال پر پٹنے کا خطرہ',
                text: 'ہرا کو 3 اور 1 ملا اور وہ لال سے 3 قدم پیچھے ہے۔ لوکل یا AI گیم میں آپ گوٹی بچا سکتے ہیں!',
            },
            save_popup_frozen: {
                title: 'اپنی گوٹی بچائیں (12s ڈھال)',
                text: '2 / 2 ڈھال اور رکے ہوئے 12s ٹائمر کے ساتھ پاپ اپ کھلا ہے۔ مفت گوٹی بچائیں دبائیں۔',
            },
            save_free_used: {
                title: 'مفت ڈھال سے بچ گئی!',
                text: 'لال اسی خانے پر محفوظ ہے اور 1 / 2 ڈھال باقی ہے۔ ہرا کو اضافی باری نہیں ملے گی!',
            },
            save_no_bonus_turn: {
                title: 'حملہ آور کو اضافی باری نہیں',
                text: 'ہرا باقی 1 چل کر باری دے دیتا ہے، کوئی اضافی باری نہیں۔ لال خانہ 42 پر محفوظ ہے!',
            },
        },
        rule_gul_or_pass: {
            gul_lone_runner: {
                title: 'اکیلی چلنے والی گوٹی',
                text: 'لال کی 1 گوٹی 52 پر اور 3 بیس میں ہیں۔ 3 اور 1 سے وہ مرکز (56) پہنچ سکتی ہے۔',
            },
            gul_prompt_open: {
                title: 'گُل یا پاس؟ سوال',
                text: 'اکیلی گوٹی کے مرکز جانے سے پہلے سوال آتا ہے: گُل (+1 باری) لیں یا پاس کر کے رکیں۔',
            },
            gul_pass_result: {
                title: 'پاس کا نتیجہ اور خودکار پاس',
                text: 'پاس کرنے سے لال 52 پر رہتا ہے اور دانے ختم ہوتے ہیں۔ ٹائم آؤٹ پر بھی خودکار پاس ہوتا ہے۔',
            },
            gul_final_token_seed: {
                title: 'چوتھی اور آخری گوٹی',
                text: 'اب 3 لال گوٹیاں مرکز میں ہیں اور آخری 52 پر ہے۔ 3 اور 1 سے یہ میچ جتا دے گی!',
            },
            gul_final_no_prompt_win: {
                title: 'آخری گوٹی پر سوال نہیں',
                text: 'جیتنے والی چوتھی گوٹی بغیر گُل یا پاس پوچھے سیدھی مکمل ہوتی ہے! (صرف ڈیمو)',
            },
        },
        rule_lucky7_and_wish: {
            lucky7_eligible: {
                title: 'لکی 7 کب چلتا ہے',
                text: 'جب کھلے ٹریک پر کوئی گوٹی نہ ہو اور بیس میں 1+ ہو، تو 7 کا مجموعہ ڈبل 6 بنتا ہے!',
            },
            lucky7_convert_popup: {
                title: '4 + 3 بن گیا 6 + 6!',
                text: 'لال کو 4 اور 3 ملا (مجموعہ 7)۔ لکی 7 پاپ اپ کے ساتھ دانے فوراً ڈبل 6 ہو گئے!',
            },
            wish_pill_cooldown: {
                title: 'وش: 4 باریوں کا انتظار',
                text: 'وش میں 6+6 کے علاوہ کوئی بھی جوڑا چنیں۔ نئی وش پر 4 باریوں کا انتظار چلتا ہے۔',
            },
            wish_pill_ready: {
                title: 'وش تیار (میچ میں 1 بار)',
                text: '4 باریوں کے بعد آپ کے رول پر وش کھل جاتی ہے (یہاں صرف پیش نظارہ ہے)۔',
            },
            wish_pill_locked: {
                title: 'مقفل: مزید وش نہیں',
                text: 'ایک بار استعمال کے بعد اگلے میچ تک وش بند رہتی ہے۔',
            },
        },
        rule_colored_path_win: {
            colwin_almost_there: {
                title: 'رنگین راستے کی جیت',
                text: 'جیتنے کے لیے سب کا 56 پر آنا ضروری نہیں — چاروں کو 51–56 پر لا کر جیتیں!',
            },
            colwin_enter_colored_path: {
                title: 'چوتھی گوٹی راستے میں آئی',
                text: 'لال نے 2 اور 3 ملا کر 49 سے 54 تک دوڑ لگائی۔ چاروں اب 54، 52، 56، 56 پر ہیں!',
            },
            colwin_instant_demo_win: {
                title: 'فوری ڈیمو جشن',
                text: 'چاروں گوٹیاں 51+ پر پہنچیں اور لال جیت گیا! ڈیمو میں کوئی ریکارڈ محفوظ نہیں ہوتا۔',
            },
        },
        rule_rivalry: {
            rivalry_heat_tier: {
                title: 'لیڈر شدت (58%+)',
                text: '58%+ پیشرفت (یا 15%+ برتری کیساتھ 35%+) پر شدت شروع ہوتی ہے۔ سب لیڈر کو روکتے ہیں!',
            },
            rivalry_dethrone_tier: {
                title: 'تخت الٹنا (78%+)',
                text: '78%+ (یا 22%+ برتری کیساتھ 55%+) پر ہدف لاک لگتا ہے۔ سب لیڈر کے پیچھے پڑ جاتے ہیں!',
            },
            rivalry_leader_hit: {
                title: 'لیڈر گر گیا بینر',
                text: 'ہرا نے آگے چل رہے لال کو پیٹا! بینر چمکتا ہے اور سب کو نئی ہمت ملتی ہے۔',
            },
            rivalry_grudge_payback: {
                title: 'بدلے کا پیٹنا',
                text: 'پٹا ہوا کھلاڑی بدلہ رکھتا ہے۔ دوبارہ پیٹنے پر بدلہ پورا! کا بینر آتا ہے۔',
            },
        },
        rule_turn_timer: {
            timer_colors_calm: {
                title: 'ٹائمر رنگ: سبز (پرسکون)',
                text: '60s، 90s یا 120s ٹائمر آن ہو تو زیادہ وقت پر رنگ سبز رہتا ہے (یہاں بند نہیں ہوتا)۔',
            },
            timer_warning_critical: {
                title: 'پیلا اور سرخ الرٹ',
                text: '25s سے کم پر رنگ پیلا اور 10s سے کم پر سرخ چمکتا ہے۔ ڈیمو میں باری نہیں رکتی۔',
            },
            timer_gul_autopass: {
                title: 'گُل ٹائم آؤٹ خودکار پاس',
                text: 'گُل یا پاس کھلے وقت ختم ہو جائے تو گیم خود پاس چن کر گوٹی محفوظ رکھتا ہے۔',
            },
        },
    },
    hi: {
        howto_basics: {
            basics_base_yard: {
                title: 'आपका बेस यार्ड',
                text: 'हर खिलाड़ी की 4 गोटियाँ कोने के बेस में रहती हैं। गोटी निकालने के लिए 6 लाएं।',
            },
            basics_roll_six: {
                title: 'दो पासे चलें',
                text: 'बारी पर दोनों पासे चलते हैं। लाल को 6 और 3 मिला, अब बेस से गोटी खुल गई है।',
            },
            basics_exit_base: {
                title: 'स्टार्ट पर रखें',
                text: '6 से गोटी अपने रंगीन स्टार्ट खाने पर रखें — यह एक सुरक्षित खाना है।',
            },
            basics_capture_enemy: {
                title: 'कटाई और बोनस बारी',
                text: '3 से हरा को काटें। हरा बेस लौटेगा और आपको +1 बोनस बारी मिलेगी!',
            },
            basics_safe_star: {
                title: 'तारा सुरक्षित खाने',
                text: 'तारे वाले खाने हर गोटी की रक्षा करते हैं। यहाँ कोई आपको काट नहीं सकता।',
            },
            basics_home_stretch: {
                title: 'रंगीन होम पथ',
                text: 'बाहरी चक्र पूरा कर अपने रंगीन होम पथ में प्रवेश करें — यह पूरी तरह सुरक्षित है।',
            },
            basics_center_home: {
                title: 'केंद्र होम और जीत',
                text: 'अपने रंगीन पथ या केंद्र (56) में चारों गोटियाँ पहुंचाकर मैच जीतें!',
            },
        },
        rule_exit_double6: {
            exit_need_six: {
                title: 'निकलने को 6 चाहिए',
                text: 'कोई 6 नहीं आया (4 और 2)। कम से कम एक 6 बिना गोटी बेस से नहीं निकल सकती।',
            },
            exit_single_six: {
                title: 'एक 6 से एक गोटी',
                text: 'एक 6 से 1 गोटी स्टार्ट पर आती है फिर 3 चलता है। एकल 6 से बोनस रोल नहीं मिलता।',
            },
            exit_roll_double6: {
                title: 'डबल 6 आया!',
                text: 'डबल 6 पर एक साथ दो गोटियाँ निकाल सकते हैं और बोनस बारी पक्की मिलती है।',
            },
            exit_deploy_two: {
                title: 'दो गोटियाँ निकालें',
                text: 'दोनों 6 से लाल की दो और गोटियाँ एक साथ स्टार्ट खाने पर आ जाती हैं।',
            },
            exit_unlimited_bonus: {
                title: 'असीमित डबल 6',
                text: 'हर बार डबल 6 पर नई बोनस बारी मिलती है — लगातार 3 की कोई सीमा नहीं!',
            },
        },
        rule_capture_bonus: {
            cap_safe_vs_open: {
                title: 'सुरक्षित तारा बनाम खुला खाना',
                text: 'पीला तारे (8) पर सुरक्षित है, जबकि हरा एक कदम आगे खाने 9 पर खुला है।',
            },
            cap_roll_five: {
                title: 'अनिवार्य कटाई रोल',
                text: 'लाल को 5 और 2 मिला। हरा खुले खाने पर 5 कदम आगे है, इसलिए कटाई अनिवार्य है!',
            },
            cap_land_and_return: {
                title: 'काटें और बेस भेजें',
                text: 'लाल 5 से हरा पर पहुंचता है, उसे बेस भेजता है और बोनस बारी पाता है।',
            },
            cap_bonus_roll: {
                title: 'शेष पासा और बोनस रोल',
                text: 'शेष 2 चलने के बाद लाल तुरंत कटाई वाला बोनस रोल चलता है!',
            },
        },
        rule_poora_total: {
            poora_roll_4_2: {
                title: 'पूरा-टोटल नियम',
                text: 'लाल केंद्र से 7 कदम दूर है और 4 व 2 आया। संभव हो तो दोनों पासे चलना जरूरी है।',
            },
            poora_single_blocked: {
                title: 'दूसरा पासा बेकार न हो',
                text: 'सिर्फ 4 से 53 पर जाकर 2 फंस जाता है, और सिर्फ 2 से 51 पर जाकर 4 फंस जाता है!',
            },
            poora_combined_sprint: {
                title: 'संयुक्त योग (4 + 2 = 6)',
                text: 'डबल-टैप कर 6 कदम एक साथ खाने 55 पर चलें ताकि दोनों पासे साफ उपयोग हों।',
            },
            poora_pair_order: {
                title: 'दो गोटियाँ और सही क्रम',
                text: 'अब लाल 52 व 54 पर है और 3 व 2 आया। केवल एक क्रम दोनों पासे वैध रूप से चलाता है।',
            },
            poora_spend_both: {
                title: 'दोनों पासे साथ चलें',
                text: 'गोटी 1 से 3 चलकर 55 और गोटी 2 से 2 चलकर केंद्र (56) पहुंचें। शून्य बर्बादी!',
            },
        },
        rule_safe_squares: {
            safe_start_squares: {
                title: 'रंगीन स्टार्ट खाने',
                text: 'हर खिलाड़ी का रंगीन स्टार्ट खाना सुरक्षित है। वहाँ कोई गोटी नहीं कटती।',
            },
            safe_star_squares: {
                title: 'तारा सुरक्षित खाने (★)',
                text: 'चारों तारा खाने उन पर बैठी हर गोटी को सुरक्षित रखते हैं — अपनी भी, विरोधी की भी।',
            },
            safe_shared_landing: {
                title: 'बिना कटाई साथ रुकना',
                text: 'लाल 4 कदम चलकर तारे पर हरा के साथ बैठता है। दोनों सुरक्षित रहते हैं।',
            },
            safe_hostile_start: {
                title: 'विरोधी स्टार्ट भी सुरक्षित',
                text: 'लाल सीधे हरा के स्टार्ट पर पहुंचा! हर रंगीन स्टार्ट सभी रंगों की रक्षा करता है।',
            },
            safe_home_stretch: {
                title: 'रंगीन होम पथ',
                text: 'अपने रंगीन होम पथ (51–56) में विरोधी नहीं आ सकते, गोटियाँ 100% सुरक्षित हैं।',
            },
        },
        rule_pairs_stacks: {
            stack_one_token: {
                title: '1 गोटी: खुला निशाना',
                text: 'खुले खाने पर अकेली गोटी (1) असुरक्षित है। 1 दुश्मन उसे सीधे बेस भेज देता है।',
            },
            stack_two_pair_shield: {
                title: '2 गोटियाँ: सुरक्षित जोड़ी',
                text: 'एक रंग की 2 गोटियाँ जोड़ी बनाती हैं। अकेला हमलावर (1 बनाम 2) इसे नहीं काट सकता।',
            },
            stack_two_pair_attack: {
                title: '2 बनाम 2: जोड़ी तोड़ना',
                text: 'लाल की पहली गोटी जोड़ी पर थी, दूसरी आते ही 2 बनाम 2 से हरा जोड़ी कट गई!',
            },
            stack_three_odd_one_out: {
                title: '3 गोटियाँ: तीसरी खुली है',
                text: '3 के स्टैक में 2 सुरक्षित रहती हैं, 1 हमलावर केवल खुली तीसरी गोटी काटता है!',
            },
            stack_four_safe_vs_three: {
                title: '4 गोटियाँ: दोहरी जोड़ी',
                text: '4 गोटियाँ 2 पूरी जोड़ियाँ बनाती हैं। 3 हमलावर भी इन्हें नहीं काट सकते।',
            },
            stack_four_need_four: {
                title: '4 बनाम 4: पूरा स्टैक साफ',
                text: 'चौथा हमलावर आते ही दोनों जोड़ियाँ टूटती हैं और चारों गोटियाँ बेस लौटती हैं!',
            },
        },
        rule_abandoned_pair: {
            aband_contested_pair: {
                title: 'विरोधी के साथ जोड़ी',
                text: 'लाल की जोड़ी खाना 15 पर हरा के साथ है। दोनों साथ रहें तब तक लाल सुरक्षित है।',
            },
            aband_split_move: {
                title: 'एक साथी पीछे छोड़ना',
                text: 'लाल 4 और 2 से एक गोटी दूर ले गया। पीछे बची गोटी हरा के नीचे असुरक्षित हो गई।',
            },
            aband_turn_end_forfeit: {
                title: 'छोड़ी जोड़ी स्वतः वापसी',
                text: 'बारी अंत पर दुश्मन के नीचे अकेली बची गोटी बेस लौट जाती है (कोई बोनस नहीं)।',
            },
            aband_how_to_stay_safe: {
                title: 'नुकसान से कैसे बचें',
                text: 'दोनों साथियों को साथ हटाएं (जैसे 4 और 4) या पहले विरोधी को काट लें।',
            },
        },
        rule_capture_quota_penalty: {
            quota_roll_obligations: {
                title: 'अनिवार्य कटाई कोटा',
                text: 'हर वैध कटाई आपके कोटे में जुड़ती है। 5 और 2 पर लाल को 2 कटाई उपलब्ध हैं!',
            },
            quota_two_captures_needed: {
                title: 'हर उम्मीदवार गिना जाता है',
                text: 'गोटी 1 (5 पर) और गोटी 2 (2 पर) दोनों काट सकती हैं। कोई चूकने पर जुर्माना होगा।',
            },
            quota_skip_warning: {
                title: 'कटाई चूकने की चेतावनी',
                text: 'कटाई छोड़ने पर चेतावनी खुलती है: वापस जाकर काटें या जोखिम पर आगे बढ़ें।',
            },
            quota_continue_miss: {
                title: 'कोटा अनदेखा करना',
                text: 'आगे बढ़ें दबाकर बिना काटे बारी खत्म करने पर पहले आपकी छोड़ी चाल पूरी होती है।',
            },
            quota_penalty_popup: {
                title: 'जुर्माने से बेस वापसी',
                text: 'बारी के अंत में कटाई चूकने वाली हर गोटी चमककर सीधी बेस लौट जाती है!',
            },
            quota_double_capture_win: {
                title: 'काटें और बोनस पाएं',
                text: 'सभी जरूरी कटाई पूरी कर जुर्माना टालें और +1 बोनस बारी जीतें!',
            },
        },
        rule_save_your_token: {
            save_incoming_attack: {
                title: 'लाल पर कटाई का खतरा',
                text: 'हरा को 3 व 1 मिला और वह लाल से 3 कदम पीछे है। लोकल/AI गेम में गोटी बचा सकते हैं!',
            },
            save_popup_frozen: {
                title: 'अपनी गोटी बचाएं (12s ढाल)',
                text: '2 / 2 ढाल बैज और रुके 12s टाइमर के साथ पॉपअप खुला है। मुफ़्त गोटी बचाएं दबाएं।',
            },
            save_free_used: {
                title: 'मुफ़्त ढाल से बच गई!',
                text: 'लाल सुरक्षित है और 1 / 2 ढाल शेष है। हरा को कोई बोनस बारी नहीं मिली!',
            },
            save_no_bonus_turn: {
                title: 'हमलावर को बोनस नहीं',
                text: 'हरा बचा 1 चलकर बारी सौंपता है। लाल खाना 42 पर पूरी तरह सुरक्षित है!',
            },
        },
        rule_gul_or_pass: {
            gul_lone_runner: {
                title: 'अकेली सक्रिय गोटी',
                text: 'लाल की 1 गोटी 52 पर और 3 बेस में हैं। 3 व 1 से यह केंद्र (56) जा सकती है।',
            },
            gul_prompt_open: {
                title: 'गुल या पास? सवाल',
                text: 'अकेली गोटी केंद्र जाने से पहले पूछती है: गुल (+1 बारी) या पास कर रास्ते पर रहें।',
            },
            gul_pass_result: {
                title: 'पास परिणाम और स्वतः पास',
                text: 'पास करने पर लाल 52 पर रहता है। समय समाप्त होने पर भी गेम स्वतः पास कर देता है!',
            },
            gul_final_token_seed: {
                title: 'चौथी और अंतिम गोटी',
                text: 'अब 3 लाल गोटियाँ केंद्र में हैं और आखिरी 52 पर है। 3 व 1 से जीत पक्की है!',
            },
            gul_final_no_prompt_win: {
                title: 'आखिरी गोटी में सवाल नहीं',
                text: 'चौथी विजेता गोटी बिना गुल या पास पूछे सीधे पूरी होती है! (केवल डेमो)',
            },
        },
        rule_lucky7_and_wish: {
            lucky7_eligible: {
                title: 'लकी 7 कब खुलता है',
                text: 'खुले ट्रैक पर 0 गोटी और बेस में 1+ होने पर योग 7 सीधे डबल 6 बन जाता है!',
            },
            lucky7_convert_popup: {
                title: '4 + 3 बना 6 + 6!',
                text: 'लाल को 4 और 3 मिला (योग 7)। लकी 7 पॉपअप के साथ पासे तुरंत डबल 6 हो गए!',
            },
            wish_pill_cooldown: {
                title: 'विश: 4 बारी की प्रतीक्षा',
                text: 'विश में 6+6 छोड़कर कोई जोड़ा चुनें। नई विश पर 4 बारी की प्रतीक्षा लगती है।',
            },
            wish_pill_ready: {
                title: 'विश तैयार (प्रति मैच 1 बार)',
                text: '4 रोल के बाद आपके टर्न पर विश खुलती है — यहाँ केवल पूर्वावलोकन है।',
            },
            wish_pill_locked: {
                title: 'लॉक: और विश नहीं',
                text: 'मैच में एक बार उपयोग के बाद अगले गेम तक विश लॉक रहती है।',
            },
        },
        rule_colored_path_win: {
            colwin_almost_there: {
                title: 'रंगीन पथ जीत लक्ष्य',
                text: 'जीतने को सबका 56 पर होना जरूरी नहीं — चारों को 51–56 पर लाते ही जीत!',
            },
            colwin_enter_colored_path: {
                title: 'चौथी गोटी पथ में आई',
                text: 'लाल 2 व 3 मिलाकर 49 से 54 पहुंचा। चारों अब रंगीन पथ (54, 52, 56, 56) पर हैं!',
            },
            colwin_instant_demo_win: {
                title: 'तुरंत डेमो जश्न',
                text: 'चारों गोटियाँ 51+ पहुंचीं और लाल जीत गया! डेमो में कोई रिकॉर्ड सहेजा नहीं जाता।',
            },
        },
        rule_rivalry: {
            rivalry_heat_tier: {
                title: 'लीडर हीट (58%+)',
                text: '58%+ प्रगति (या 15%+ बढ़त संग 35%+) पर हीट चालू! सब लीडर का पीछा करते हैं।',
            },
            rivalry_dethrone_tier: {
                title: 'डिथ्रोन स्तर (78%+)',
                text: '78%+ (या 22%+ बढ़त संग 55%+) पर लक्ष्य लॉक लगता है — लीडर को रोकना प्राथमिकता!',
            },
            rivalry_leader_hit: {
                title: 'लीडर गिराया बैनर',
                text: 'हरा ने आगे बढ़ते लाल को काटा! बैनर खुलता है और प्रतिद्वंद्वियों को बल मिलता है।',
            },
            rivalry_grudge_payback: {
                title: 'बदला पूरा कटाई',
                text: 'कटा खिलाड़ी बदला रखता है। वापस काटने पर बदला पूरा! बैनर दिखता है।',
            },
        },
        rule_turn_timer: {
            timer_colors_calm: {
                title: 'टाइमर रिंग: हरा (शांत)',
                text: '60s, 90s या 120s टाइमर में पर्याप्त समय पर रिंग हरी रहती है (यहाँ लॉक नहीं होता)।',
            },
            timer_warning_critical: {
                title: 'नारंगी और लाल अलर्ट',
                text: '25s के नीचे नारंगी और 10s के नीचे लाल चमकता है। डेमो में चाल नहीं रुकती।',
            },
            timer_gul_autopass: {
                title: 'गुल टाइमआउट स्वतः पास',
                text: 'गुल या पास खुले समय खत्म हो तो गेम स्वतः पास चुनकर गोटी सुरक्षित रखता है।',
            },
        },
    },
    es: {
        howto_basics: {
            basics_base_yard: {
                title: 'Tu base inicial',
                text: 'Cada jugador empieza con 4 fichas en su base. Saca un 6 para poner una en juego.',
            },
            basics_roll_six: {
                title: 'Lanza dos dados',
                text: 'En tu turno lanzas ambos dados. Rojo sacó 6 y 3, liberando una ficha.',
            },
            basics_exit_base: {
                title: 'Salir a la casilla inicial',
                text: 'Usa el 6 para mover tu ficha a tu casilla de salida: es una casilla segura.',
            },
            basics_capture_enemy: {
                title: 'Captura y turno extra',
                text: 'Usa el 3 para caer sobre Verde. ¡Lo devuelves a base y ganas +1 turno extra!',
            },
            basics_safe_star: {
                title: 'Estrellas seguras',
                text: 'Las estrellas protegen toda ficha encima. Nadie puede capturarte allí.',
            },
            basics_home_stretch: {
                title: 'Recta final de color',
                text: 'Al completar la vuelta, entra en tu camino de color: seguro ante rivales.',
            },
            basics_center_home: {
                title: 'Centro y victoria',
                text: '¡Lleva tus 4 fichas a tu camino de color o al Centro (56) para ganar!',
            },
        },
        rule_exit_double6: {
            exit_need_six: {
                title: 'Necesitas un 6 para salir',
                text: 'No salió 6 (4 y 2). Ninguna ficha puede dejar la base sin al menos un 6.',
            },
            exit_single_six: {
                title: 'Un solo 6 saca una ficha',
                text: 'Un 6 saca 1 ficha a Salida y luego usas el 3. Un solo 6 no da tirada extra.',
            },
            exit_roll_double6: {
                title: '¡Doble 6!',
                text: 'Con Doble 6 sacas dos fichas a la vez y siempre ganas un turno extra.',
            },
            exit_deploy_two: {
                title: 'Despliega dos fichas',
                text: 'Ambos 6 sacan dos fichas de Rojo juntas a la casilla de salida.',
            },
            exit_unlimited_bonus: {
                title: 'Doble 6 sin límite',
                text: '¡Cada Doble 6 da otra tirada extra, sin límite de 3 seguidos!',
            },
        },
        rule_capture_bonus: {
            cap_safe_vs_open: {
                title: 'Estrella segura o abierta',
                text: 'Amarillo está seguro en la estrella (8) y Verde expuesto en la casilla 9.',
            },
            cap_roll_five: {
                title: 'Captura obligatoria',
                text: 'Rojo saca 5 y 2. Verde está a 5 casillas sin escudo: ¡capturar es obligatorio!',
            },
            cap_land_and_return: {
                title: 'Captura y regreso',
                text: 'Rojo cae en Verde con el 5, lo envía a base y gana un turno extra.',
            },
            cap_bonus_roll: {
                title: 'Usa el dado y relanza',
                text: 'Tras gastar el 2 restante, Rojo lanza de inmediato su tirada extra.',
            },
        },
        rule_poora_total: {
            poora_roll_4_2: {
                title: 'Regla "Total completo"',
                text: 'Rojo está a 7 del Centro y saca 4 y 2. Debes usar ambos dados si hay camino.',
            },
            poora_single_blocked: {
                title: 'No dejes dados sueltos',
                text: 'Mover solo 4 deja el 2 sin uso en 53; mover solo 2 deja el 4 sin uso en 51.',
            },
            poora_combined_sprint: {
                title: 'Usa la suma (4 + 2 = 6)',
                text: 'Toca dos veces para avanzar 6 casillas de golpe hasta 55 y gastar ambos dados.',
            },
            poora_pair_order: {
                title: 'Dos fichas y orden exacto',
                text: 'Rojo está en 52 y 54 con 3 y 2. Solo un orden gasta ambos dados.',
            },
            poora_spend_both: {
                title: 'Juega los dos dados',
                text: 'Ficha 1 usa 3 hasta 55 y Ficha 2 usa 2 al Centro (56). ¡Cero dados perdidos!',
            },
        },
        rule_safe_squares: {
            safe_start_squares: {
                title: 'Salidas de color seguras',
                text: 'La salida de cada jugador es segura: ninguna ficha puede capturarse allí.',
            },
            safe_star_squares: {
                title: 'Estrellas seguras (★)',
                text: 'Las 4 estrellas del tablero protegen a todas las fichas, propias y rivales.',
            },
            safe_shared_landing: {
                title: 'Compartir sin capturar',
                text: 'Rojo avanza 4 hasta la estrella con Verde. Ambas fichas quedan protegidas.',
            },
            safe_hostile_start: {
                title: 'Salidas rivales seguras',
                text: '¡Rojo cae en la salida de Verde! Cada salida protege a cualquier color.',
            },
            safe_home_stretch: {
                title: 'Recta final protegida',
                text: 'En tu camino de color (51–56) no entran rivales: 100% seguro hasta el Centro.',
            },
        },
        rule_pairs_stacks: {
            stack_one_token: {
                title: '1 ficha: blanco fácil',
                text: 'Una ficha sola en casilla abierta no tiene escudo: 1 rival la captura.',
            },
            stack_two_pair_shield: {
                title: '2 fichas: pareja protegida',
                text: '2 fichas iguales forman pareja. Un atacante solo (1 vs 2) no puede romperla.',
            },
            stack_two_pair_attack: {
                title: '2 vs 2: romper pareja',
                text: 'Llega la segunda ficha de Rojo: ¡2 vs 2 captura ambas fichas de Verde!',
            },
            stack_three_odd_one_out: {
                title: '3 fichas: cae la tercera',
                text: 'En 3 fichas, 2 siguen protegidas; 1 atacante captura solo la 3.ª expuesta.',
            },
            stack_four_safe_vs_three: {
                title: '4 fichas: doble pareja',
                text: 'Una pila de 4 forma 2 parejas. Ni 3 atacantes juntos pueden capturarla.',
            },
            stack_four_need_four: {
                title: '4 vs 4: captura total',
                text: '¡Una 4.ª atacante rompe ambas parejas y manda las 4 rivales a base!',
            },
        },
        rule_abandoned_pair: {
            aband_contested_pair: {
                title: 'Pareja bajo un rival',
                text: 'Rojo tiene pareja en 15 junto a Verde. Mientras sigan juntas están a salvo.',
            },
            aband_split_move: {
                title: 'Dejar sola a la pareja',
                text: 'Rojo avanza una ficha con 4 y 2. La otra pierde su escudo junto a Verde.',
            },
            aband_turn_end_forfeit: {
                title: 'Pérdida automática',
                text: 'Al cerrar turno, la ficha sola bajo un rival vuelve a base sin darle bono.',
            },
            aband_how_to_stay_safe: {
                title: 'Cómo evitarlo',
                text: 'Saca ambas fichas juntas (ej. 4 y 4) o captura primero para no dejar ninguna sola.',
            },
        },
        rule_capture_quota_penalty: {
            quota_roll_obligations: {
                title: 'Cuota obligatoria',
                text: 'Cada captura legal suma a tu cuota. ¡Con 5 y 2 Rojo debe hacer 2 capturas!',
            },
            quota_two_captures_needed: {
                title: 'Todas cuentan',
                text: 'Ficha 1 (5) y Ficha 2 (2) amenazan a Verde. Omitir una cuesta penalización.',
            },
            quota_skip_warning: {
                title: 'Aviso de captura omitida',
                text: 'Al saltarla sale un aviso: vuelve para capturar o sigue bajo tu riesgo.',
            },
            quota_continue_miss: {
                title: 'Ignorar la cuota',
                text: 'Si eliges Continuar sin capturar, primero termina tu jugada omitida.',
            },
            quota_penalty_popup: {
                title: 'Penalización a la base',
                text: '¡Al final del turno, las fichas que omitieron la captura vuelven a la base!',
            },
            quota_double_capture_win: {
                title: 'Captura y gana bono',
                text: '¡Completa todas las capturas para evitar sanción y ganar +1 turno extra!',
            },
        },
        rule_save_your_token: {
            save_incoming_attack: {
                title: 'Ataque sobre Rojo',
                text: 'Verde sacó 3 y 1 y está 3 atrás. En Local o contra IA puedes protegerla.',
            },
            save_popup_frozen: {
                title: 'Salva tu ficha (12s)',
                text: 'El aviso abre con 2 / 2 escudos y reloj en pausa. Toca Salvar ficha gratis.',
            },
            save_free_used: {
                title: '¡Salvada con escudo!',
                text: 'Rojo sigue a salvo con 1 / 2 escudos. ¡Verde no obtiene turno extra!',
            },
            save_no_bonus_turn: {
                title: 'Sin turno extra rival',
                text: 'Verde gasta su 1 restante y cede el turno. Rojo sobrevive en la casilla 42.',
            },
        },
        rule_gul_or_pass: {
            gul_lone_runner: {
                title: 'Ficha única activa',
                text: 'Rojo tiene 1 ficha en 52 y 3 en base. Con 3 y 1 puede llegar al Centro (56).',
            },
            gul_prompt_open: {
                title: '¿Gul o Pasar?',
                text: 'Antes de entrar se pregunta: elige Gul (+1 turno) o Pasar para seguir en pista.',
            },
            gul_pass_result: {
                title: 'Resultado de Pasar',
                text: 'Pasar deja a Rojo en 52 y gasta ambos dados. Si acaba el tiempo también pasa.',
            },
            gul_final_token_seed: {
                title: '4.ª y última ficha',
                text: 'Ahora 3 fichas están en el Centro y la última en 52 con 3 y 1 para ganar.',
            },
            gul_final_no_prompt_win: {
                title: 'La última salta el aviso',
                text: '¡La 4.ª ficha entra directo sin preguntar Gul o Pasar! (Solo demo).',
            },
        },
        rule_lucky7_and_wish: {
            lucky7_eligible: {
                title: 'Cuándo sale Siete Suerte',
                text: 'Sin fichas en la pista abierta y 1+ en base, sumar 7 se vuelve Doble 6.',
            },
            lucky7_convert_popup: {
                title: '¡4 + 3 pasa a 6 + 6!',
                text: 'Rojo saca 4 y 3 (suma 7). ¡Siete de la suerte lo cambia a Doble 6!',
            },
            wish_pill_cooldown: {
                title: 'Deseo: espera de 4 tiros',
                text: 'Elige cualquier par salvo 6+6. Cambiar tu Deseo reinicia la espera de 4 tiros.',
            },
            wish_pill_ready: {
                title: 'Deseo listo (1 por duelo)',
                text: 'Tras 4 tiradas el Deseo se activa en tu turno (solo vista previa aquí).',
            },
            wish_pill_locked: {
                title: 'Bloqueado: sin deseos',
                text: 'Una vez usado en la partida, se bloquea hasta el siguiente juego.',
            },
        },
        rule_colored_path_win: {
            colwin_almost_there: {
                title: 'Meta: ruta de color',
                text: 'No hace falta llegar a 56: ¡llevar las 4 fichas a 51–56 gana al instante!',
            },
            colwin_enter_colored_path: {
                title: 'La 4.ª entra en la ruta',
                text: 'Rojo junta 2 y 3 de 49 a 54. ¡Ahora las 4 están en 54, 52, 56 y 56!',
            },
            colwin_instant_demo_win: {
                title: 'Celebración de demo',
                text: '¡Todas en 51+ y gana Rojo! Aquí no se guardan clasificaciones ni datos.',
            },
        },
        rule_rivalry: {
            rivalry_heat_tier: {
                title: 'Nivel Presión (58%+)',
                text: 'Al 58%+ (o 35%+ con +15% de ventaja) sube la presión para frenar al líder.',
            },
            rivalry_dethrone_tier: {
                title: 'Nivel Destronar (78%+)',
                text: 'Al 78%+ (o 55%+ con +22%) se activa el aviso para detener al líder.',
            },
            rivalry_leader_hit: {
                title: 'Líder destronado',
                text: '¡Verde captura al líder Rojo! El aviso da impulso al resto de rivales.',
            },
            rivalry_grudge_payback: {
                title: 'Revancha completada',
                text: 'Quien cae guarda rencor. Al devolver la captura sale el aviso ¡REVANCHA!',
            },
        },
        rule_turn_timer: {
            timer_colors_calm: {
                title: 'Reloj: verde (normal)',
                text: 'Con reloj de 60s, 90s o 120s, el aro verde indica tiempo suficiente.',
            },
            timer_warning_critical: {
                title: 'Ámbar y rojo parpadeante',
                text: 'Bajo 25s cambia a ámbar y bajo 10s a rojo. En demo nunca bloquea el paso.',
            },
            timer_gul_autopass: {
                title: 'Auto-paso al agotarse',
                text: 'Si acaba el tiempo con Gul o Pasar abierto, el juego pasa solo con seguridad.',
            },
        },
    },
    fr: {
        howto_basics: {
            basics_base_yard: {
                title: 'Votre base de départ',
                text: 'Chaque joueur commence avec 4 pions en base. Faites un 6 pour sortir.',
            },
            basics_roll_six: {
                title: 'Lancez deux dés',
                text: 'Lancez les deux dés à votre tour. Rouge fait 6 et 3 : un pion se débloque.',
            },
            basics_exit_base: {
                title: 'Sortir sur le Départ',
                text: 'Jouez le 6 pour placer un pion sur votre case Départ : une case sûre.',
            },
            basics_capture_enemy: {
                title: 'Capture et tour bonus',
                text: 'Avec le 3, capturez Vert. Il retourne en base et vous gagnez +1 tour bonus !',
            },
            basics_safe_star: {
                title: 'Cases Étoile sûres',
                text: 'Les étoiles protègent tout pion posé dessus. Aucune capture possible ici.',
            },
            basics_home_stretch: {
                title: 'Couloir final coloré',
                text: 'Après le tour complet, entrez dans votre couloir coloré, à l’abri de tous.',
            },
            basics_center_home: {
                title: 'Centre et victoire',
                text: 'Amenez vos 4 pions dans votre couloir ou au Centre (56) pour gagner !',
            },
        },
        rule_exit_double6: {
            exit_need_six: {
                title: 'Un 6 pour sortir',
                text: 'Pas de 6 ici (4 et 2). Aucun pion ne peut quitter la base sans au moins un 6.',
            },
            exit_single_six: {
                title: 'Un seul 6 sort un pion',
                text: 'Un 6 sort 1 pion sur Départ puis joue le 3. Pas de relance pour un seul 6.',
            },
            exit_roll_double6: {
                title: 'Double 6 !',
                text: 'Un Double 6 sort deux pions d’un coup et offre toujours un tour bonus.',
            },
            exit_deploy_two: {
                title: 'Déployez deux pions',
                text: 'Les deux 6 amènent deux autres pions Rouge ensemble sur le Départ.',
            },
            exit_unlimited_bonus: {
                title: 'Double 6 illimités',
                text: 'Chaque Double 6 offre une relance bonus, sans limite de 3 à la suite !',
            },
        },
        rule_capture_bonus: {
            cap_safe_vs_open: {
                title: 'Étoile sûre ou case libre',
                text: 'Jaune est à l’abri sur l’étoile (8), Vert est exposé sur la case 9.',
            },
            cap_roll_five: {
                title: 'Capture obligatoire',
                text: 'Rouge fait 5 et 2. Vert est à 5 cases sans abri : la capture est obligatoire !',
            },
            cap_land_and_return: {
                title: 'Capture et retour base',
                text: 'Rouge prend Vert avec le 5, le renvoie en base et gagne un tour bonus.',
            },
            cap_bonus_roll: {
                title: 'Jouer le dé et relancer',
                text: 'Après le 2 restant, Rouge joue aussitôt sa relance bonus de capture !',
            },
        },
        rule_poora_total: {
            poora_roll_4_2: {
                title: 'Règle du total complet',
                text: 'Rouge est à 7 du Centre avec 4 et 2. Jouez les deux dés si un coup existe.',
            },
            poora_single_blocked: {
                title: 'Aucun dé bloqué',
                text: 'Jouer 4 seul bloque le 2 en 53 ; jouer 2 seul bloque le 4 en 51 !',
            },
            poora_combined_sprint: {
                title: 'Somme combinée (4+2=6)',
                text: 'Double-touchez pour avancer de 6 jusqu’en 55 et utiliser les deux dés.',
            },
            poora_pair_order: {
                title: 'Deux pions, bon ordre',
                text: 'Rouge a des pions en 52 et 54 avec 3 et 2. Un seul ordre joue tout.',
            },
            poora_spend_both: {
                title: 'Jouer les deux dés',
                text: 'Pion 1 fait 3 vers 55 et Pion 2 fait 2 au Centre (56). Zéro dé perdu !',
            },
        },
        rule_safe_squares: {
            safe_start_squares: {
                title: 'Cases Départ protégées',
                text: 'La case Départ de chaque couleur est sûre : aucune capture n’y est possible.',
            },
            safe_star_squares: {
                title: 'Cases Étoile sûres (★)',
                text: 'Les 4 étoiles protègent tous les pions dessus, alliés comme adversaires.',
            },
            safe_shared_landing: {
                title: 'Partager sans capturer',
                text: 'Rouge avance de 4 sur l’étoile avec Vert. Les deux restent protégés.',
            },
            safe_hostile_start: {
                title: 'Départ adverse sûr',
                text: 'Rouge arrive sur le Départ de Vert ! Chaque Départ protège tout le monde.',
            },
            safe_home_stretch: {
                title: 'Couloir final sûr',
                text: 'Personne n’entre dans votre couloir (51–56) : sécurité totale jusqu’au but.',
            },
        },
        rule_pairs_stacks: {
            stack_one_token: {
                title: '1 pion : cible exposée',
                text: 'Un pion seul sur case libre n’a aucun bouclier : 1 rival le capture.',
            },
            stack_two_pair_shield: {
                title: '2 pions : paire protégée',
                text: '2 pions identiques forment une paire. Un seul attaquant (1 vs 2) échoue.',
            },
            stack_two_pair_attack: {
                title: '2 vs 2 : briser la paire',
                text: 'Le 2e pion Rouge arrive : en 2 vs 2, les deux pions Vert sont capturés !',
            },
            stack_three_odd_one_out: {
                title: '3 pions : le 3e exposé',
                text: 'Sur 3 pions, 2 restent liés ; 1 attaquant capture uniquement le 3e pion.',
            },
            stack_four_safe_vs_three: {
                title: '4 pions : double paire',
                text: 'Une pile de 4 fait 2 paires : même 3 attaquants ne peuvent pas capturer.',
            },
            stack_four_need_four: {
                title: '4 vs 4 : capture totale',
                text: 'Un 4e attaquant brise les 2 paires et renvoie les 4 adversaires en base !',
            },
        },
        rule_abandoned_pair: {
            aband_contested_pair: {
                title: 'Paire sous un rival',
                text: 'Rouge tient une paire en 15 avec Vert. Tant qu’ils restent deux, c’est sûr.',
            },
            aband_split_move: {
                title: 'Laisser un pion seul',
                text: 'Rouge éloigne un pion avec 4 et 2. L’autre perd sa protection face à Vert.',
            },
            aband_turn_end_forfeit: {
                title: 'Retour auto à la base',
                text: 'En fin de tour, le pion laissé seul sous un rival rentre sans bonus adverse.',
            },
            aband_how_to_stay_safe: {
                title: 'Comment rester protégé',
                text: 'Sortez les deux pions ensemble (ex. 4 et 4) ou capturez d’abord l’ennemi.',
            },
        },
        rule_capture_quota_penalty: {
            quota_roll_obligations: {
                title: 'Quota de captures',
                text: 'Chaque capture légale s’ajoute au quota. Avec 5 et 2, Rouge doit en faire 2 !',
            },
            quota_two_captures_needed: {
                title: 'Tout candidat compte',
                text: 'Pion 1 (5) et Pion 2 (2) menacent Vert. En rater une entraîne une pénalité.',
            },
            quota_skip_warning: {
                title: 'Alerte capture manquée',
                text: 'Ignorer une capture affiche un avis : revenez capturer ou continuez à vos risques.',
            },
            quota_continue_miss: {
                title: 'Ignorer le quota',
                text: 'Si vous touchez Continuer sans capturer, votre coup est joué d’abord.',
            },
            quota_penalty_popup: {
                title: 'Pénalité retour base',
                text: 'En fin de tour, tout pion fautif clignote et retourne aussitôt à la base !',
            },
            quota_double_capture_win: {
                title: 'Capturer pour le bonus',
                text: 'Faites toutes les captures pour éviter la sanction et gagner +1 tour bonus !',
            },
        },
        rule_save_your_token: {
            save_incoming_attack: {
                title: 'Attaque sur Rouge',
                text: 'Vert fait 3 et 1 à 3 cases de Rouge. En local/IA, vous pouvez le protéger !',
            },
            save_popup_frozen: {
                title: 'Sauvez votre pion (12s)',
                text: 'La fenêtre s’ouvre avec 2 / 2 boucliers en pause. Touchez Sauver pion gratuit.',
            },
            save_free_used: {
                title: 'Sauvé par bouclier !',
                text: 'Rouge reste en place avec 1 / 2 bouclier. Vert n’a aucun tour bonus !',
            },
            save_no_bonus_turn: {
                title: 'Pas de bonus attaquant',
                text: 'Vert joue son 1 restant sans relance. Rouge survit sur la case 42.',
            },
        },
        rule_gul_or_pass: {
            gul_lone_runner: {
                title: 'Pion unique actif',
                text: 'Rouge a 1 pion en 52 et 3 en base. Avec 3 et 1 il peut atteindre le Centre (56).',
            },
            gul_prompt_open: {
                title: 'Choix Gul ou Passer',
                text: 'Avant d’entrer : choisissez Gul (+1 tour) ou Passer pour rester sur la piste.',
            },
            gul_pass_result: {
                title: 'Résultat de Passer',
                text: 'Passer laisse Rouge en 52 et use les dés. À 0s, le jeu passe aussi seul.',
            },
            gul_final_token_seed: {
                title: '4e et dernier pion',
                text: '3 pions sont au Centre et le dernier en 52 avec 3 et 1 pour la victoire !',
            },
            gul_final_no_prompt_win: {
                title: 'Pas de question finale',
                text: 'Le 4e pion gagne direct sans Gul ou Passer ! (Aperçu démo uniquement).',
            },
        },
        rule_lucky7_and_wish: {
            lucky7_eligible: {
                title: 'Quand vient Sept chanceux',
                text: 'Sans pion sur la piste libre et 1+ en base, une somme de 7 devient Double 6.',
            },
            lucky7_convert_popup: {
                title: '4 + 3 devient 6 + 6 !',
                text: 'Rouge fait 4 et 3 (somme 7). Sept chanceux le transforme vite en Double 6 !',
            },
            wish_pill_cooldown: {
                title: 'Vœu : attente de 4 tours',
                text: 'Choisissez tout duo sauf 6+6. Changer un vœu relance l’attente de 4 lancers.',
            },
            wish_pill_ready: {
                title: 'Vœu prêt (1x par partie)',
                text: 'Après 4 lancers, le vœu s’active à votre tour (aperçu démo uniquement).',
            },
            wish_pill_locked: {
                title: 'Verrouillé : plus de vœu',
                text: 'Une fois utilisé dans la partie, il reste verrouillé jusqu’à la suivante.',
            },
        },
        rule_colored_path_win: {
            colwin_almost_there: {
                title: 'Objectif couloir coloré',
                text: 'Inutile d’atteindre 56 : placer les 4 pions sur 51–56 gagne aussitôt !',
            },
            colwin_enter_colored_path: {
                title: 'Le 4e entre en couloir',
                text: 'Rouge combine 2 et 3 de 49 à 54. Les 4 pions sont sur 54, 52, 56 et 56 !',
            },
            colwin_instant_demo_win: {
                title: 'Victoire démo immédiate',
                text: 'Tous les pions sont à 51+ ! Aucun score ni classement n’est enregistré ici.',
            },
        },
        rule_rivalry: {
            rivalry_heat_tier: {
                title: 'Palier Pression (58%+)',
                text: 'À 58%+ (ou 35%+ avec +15% d’avance), la pression monte contre le meneur.',
            },
            rivalry_dethrone_tier: {
                title: 'Palier Détrôner (78%+)',
                text: 'À 78%+ (ou 55%+ avec +22%), la cible se verrouille pour stopper le meneur.',
            },
            rivalry_leader_hit: {
                title: 'Meneur détrôné',
                text: 'Vert capture Rouge en tête ! L’alerte redonne de l’élan aux adversaires.',
            },
            rivalry_grudge_payback: {
                title: 'Revanche réussie',
                text: 'Un joueur capturé garde rancune. Rendre la capture déclenche REVANCHE !',
            },
        },
        rule_turn_timer: {
            timer_colors_calm: {
                title: 'Minuteur : vert (calme)',
                text: 'Avec 60s, 90s ou 120s activés, l’anneau vert indique qu’il reste du temps.',
            },
            timer_warning_critical: {
                title: 'Orange et rouge clignotant',
                text: 'Sous 25s il passe orange, sous 10s rouge. En démo, rien ne se verrouille.',
            },
            timer_gul_autopass: {
                title: 'Auto-passe à la fin',
                text: 'Si le temps expire sur Gul ou Passer, le jeu passe seul et protège le pion.',
            },
        },
    },
    ar: {
        howto_basics: {
            basics_base_yard: {
                title: 'ساحة القاعدة',
                text: 'يبدأ كل لاعب بأربع قطع في القاعدة. ارمِ الرقم 6 لإخراج قطعة إلى المسار.',
            },
            basics_roll_six: {
                title: 'ارمِ النردين معاً',
                text: 'في دورك يُرمى النردان معاً. حصل أحمر على 6 و3 ويمكنه إخراج قطعة.',
            },
            basics_exit_base: {
                title: 'الخروج لمربع البداية',
                text: 'استخدم 6 لتحريك القطعة إلى مربع بدايتك الملون، وهو مربع آمن تماماً.',
            },
            basics_capture_enemy: {
                title: 'الأسر والدور الإضافي',
                text: 'استخدم 3 للهبوط على أخضر. يعود للقاعدة وتحصل على +1 دور إضافي!',
            },
            basics_safe_star: {
                title: 'مربعات النجمة الآمنة',
                text: 'تحمي مربعات النجمة كل قطعة تقف عليها، ولا يمكن لأحد أسرك هناك.',
            },
            basics_home_stretch: {
                title: 'المسار الملون الآمن',
                text: 'بعد إكمال الدورة ادخل مسارك الملون، فهو محمي من جميع الخصوم.',
            },
            basics_center_home: {
                title: 'المركز والفوز',
                text: 'أدخل قطعك الأربع في مسارك الملون أو المركز (56) لتفوز بالمباراة!',
            },
        },
        rule_exit_double6: {
            exit_need_six: {
                title: 'يلزم 6 للخروج',
                text: 'لم يظهر 6 هنا (4 و2). لا تغادر أي قطعة القاعدة دون رقم 6 واحد على الأقل.',
            },
            exit_single_six: {
                title: 'ستة واحدة تخرج قطعة',
                text: 'الرقم 6 يخرج قطعة واحدة ثم تلعب 3. لا تمنح 6 الواحدة رمية إضافية.',
            },
            exit_roll_double6: {
                title: 'رمية دبل 6!',
                text: 'رمية دبل 6 تتيح إخراج قطعتين معاً وتضمن لك دوراً إضافياً.',
            },
            exit_deploy_two: {
                title: 'أخرج قطعتين معاً',
                text: 'يخرج الرقمان 6 و6 قطعتين إضافيتين لأحمر إلى مربع البداية معاً.',
            },
            exit_unlimited_bonus: {
                title: 'دبل 6 بلا حد',
                text: 'كل رمية دبل 6 تمنح رمية إضافية جديدة دون حد ثلاث مرات متتالية!',
            },
        },
        rule_capture_bonus: {
            cap_safe_vs_open: {
                title: 'نجمة آمنة أم مربع مكشوف',
                text: 'أصفر آمن فوق النجمة (8)، بينما أخضر مكشوف خطوة أمامه على المربع 9.',
            },
            cap_roll_five: {
                title: 'رمية أسر إلزامية',
                text: 'رمى أحمر 5 و2. أخضر يبعد 5 خطوات في مربع مفتوح، لذا الأسر إلزامي!',
            },
            cap_land_and_return: {
                title: 'الأسر والعودة للقاعدة',
                text: 'يهبط أحمر على أخضر بالرقم 5، يعيده للقاعدة ويكسب دوراً إضافياً.',
            },
            cap_bonus_roll: {
                title: 'لعب النرد المتبقي والرمية',
                text: 'بعد لعب الرقم 2 المتبقي، يرمي أحمر رميته الإضافية فوراً!',
            },
        },
        rule_poora_total: {
            poora_roll_4_2: {
                title: 'قاعدة المجموع الكامل',
                text: 'يبعد أحمر 7 خطوات عن المركز ورمى 4 و2. يجب لعب النردين متى أمكن.',
            },
            poora_single_blocked: {
                title: 'لا يُعطَّل النرد الآخر',
                text: 'لعب 4 وحده يعطّل 2 عند 53، ولعب 2 وحده يعطّل 4 عند 51!',
            },
            poora_combined_sprint: {
                title: 'العب المجموع (4+2=6)',
                text: 'انقر مرتين للتقدم 6 خطوات دفعة واحدة إلى المربع 55 واستخدام النردين.',
            },
            poora_pair_order: {
                title: 'قطعتان وترتيب دقيق',
                text: 'لدى أحمر قطعتان عند 52 و54 ومعه 3 و2. ترتيب واحد فقط يصرف النردين.',
            },
            poora_spend_both: {
                title: 'صرف النردين معاً',
                text: 'القطعة 1 تتحرك 3 إلى 55، والثانية 2 إلى المركز (56) دون إهدار!',
            },
        },
        rule_safe_squares: {
            safe_start_squares: {
                title: 'مربعات البداية الآمنة',
                text: 'مربع بداية كل لاعب آمن تماماً، ولا يمكن أسر أي قطعة واقفة عليه.',
            },
            safe_star_squares: {
                title: 'مربعات النجمة الآمنة (★)',
                text: 'تحمي النجوم الأربع كل قطعة فوقها من الحلفاء والخصوم على حد سواء.',
            },
            safe_shared_landing: {
                title: 'التشارك دون أسر',
                text: 'يتقدم أحمر 4 خطوات إلى النجمة بجانب أخضر، وتبقى القطعتان بأمان.',
            },
            safe_hostile_start: {
                title: 'بداية الخصم آمنة أيضاً',
                text: 'يهبط أحمر في بداية أخضر! كل مربع بداية يحمي أي لون يقف فيه.',
            },
            safe_home_stretch: {
                title: 'المسار الملون الآمن',
                text: 'لا يدخل الخصوم مسارك الملون (51–56)، فقطعك آمنة 100% حتى المركز.',
            },
        },
        rule_pairs_stacks: {
            stack_one_token: {
                title: 'قطعة 1: هدف مكشوف',
                text: 'القطعة الوحيدة في مربع مفتوح بلا درع، ومهاجم واحد يأسرها فوراً.',
            },
            stack_two_pair_shield: {
                title: 'قطعتان: زوج محمي',
                text: 'قطعتان متطابقتان تشكلان زوجاً. مهاجم واحد (1 ضد 2) لا يكسره.',
            },
            stack_two_pair_attack: {
                title: '2 ضد 2: كسر الزوج',
                text: 'تصل قطعة أحمر الثانية فيأسر الزوجان المهاجمان قطعتي أخضر معاً!',
            },
            stack_three_odd_one_out: {
                title: '3 قطع: الثالثة مكشوفة',
                text: 'في كومة من 3 تبقى اثنتان زوجاً محمياً، ويأسر مهاجم واحد الثالثة فقط!',
            },
            stack_four_safe_vs_three: {
                title: '4 قطع: درع زوجين',
                text: 'تشكل 4 قطع زوجين كاملين، وحتى 3 مهاجمين معاً لا يمكنهم أسر أي قطعة.',
            },
            stack_four_need_four: {
                title: '4 ضد 4: أسر الكومة كاملة',
                text: 'المهاجم الرابع يكسر الزوجين معاً ويعيد قطع الخصم الأربع إلى القاعدة!',
            },
        },
        rule_abandoned_pair: {
            aband_contested_pair: {
                title: 'زوج مع خصم بنفس المربع',
                text: 'لدى أحمر زوج في المربع 15 مع أخضر. ما داما معاً يبقى أحمر محمياً.',
            },
            aband_split_move: {
                title: 'ترك إحدى القطعتين',
                text: 'حرّك أحمر قطعة بـ4 و2 بعيداً، ففقدت شريكتها درع الزوج تحت أخضر.',
            },
            aband_turn_end_forfeit: {
                title: 'إعادة المتروكة للقاعدة',
                text: 'بنهاية الدور تعود القطعة المتروكة وحيدة تحت خصم للقاعدة بلا دور إضافي.',
            },
            aband_how_to_stay_safe: {
                title: 'كيف تتجنب الفقدان',
                text: 'أخرج القطعتين معاً من المربع (مثل 4 و4) أو أسر الخصم أولاً.',
            },
        },
        rule_capture_quota_penalty: {
            quota_roll_obligations: {
                title: 'حصة الأسر الإلزامية',
                text: 'كل أسر قانوني يضاف لحصة دورك. مع 5 و2 لدى أحمر فرصتا أسر!',
            },
            quota_two_captures_needed: {
                title: 'تُحسب جميع الفرص',
                text: 'القطعة 1 (بـ5) والثانية (بـ2) تهددان أخضر. تفويت إحداهما يوجب عقوبة.',
            },
            quota_skip_warning: {
                title: 'تحذير تفويت الأسر',
                text: 'تجاوز أسر متاح يظهر تحذيراً: ارجع لتأسر أو تابع على مسؤوليتك.',
            },
            quota_continue_miss: {
                title: 'تجاهل الحصة',
                text: 'إن ضغطت متابعة دون إكمال الأسر تُنفذ حركتك المتجاوزة أولاً.',
            },
            quota_penalty_popup: {
                title: 'عقوبة العودة للقاعدة',
                text: 'بنهاية الدور تومض كل قطعة فوّتت أسراً وتعود مباشرة إلى القاعدة!',
            },
            quota_double_capture_win: {
                title: 'أسر لكسب المكافأة',
                text: 'إكمال كل الأسر المطلوب يمنع العقوبة ويمنحك +1 دور إضافي!',
            },
        },
        rule_save_your_token: {
            save_incoming_attack: {
                title: 'هجوم قادم على أحمر',
                text: 'رمى أخضر 3 و1 وهو خلف أحمر بـ3 خطوات. باللعب المحلي يمكنك حمايتها!',
            },
            save_popup_frozen: {
                title: 'أنقذ قطعتك (درع 12ث)',
                text: 'تفتح نافذة الإنقاذ بدرعين 2 / 2 وعداد متوقف. اضغط إنقاذ مجاني.',
            },
            save_free_used: {
                title: 'تم الإنقاذ بدرع مجاني!',
                text: 'بقي أحمر بأمان مع 1 / 2 درع متبقٍ، ولا يكسب أخضر دوراً إضافياً!',
            },
            save_no_bonus_turn: {
                title: 'لا دور إضافي للمهاجم',
                text: 'ينهي أخضر الرقم 1 المتبقي دون رمية إضافية. يبقى أحمر سليماً عند 42.',
            },
        },
        rule_gul_or_pass: {
            gul_lone_runner: {
                title: 'قطعة وحيدة في المسار',
                text: 'لدى أحمر قطعة واحدة عند 52 وثلاث بالقاعدة. بالرقمين 3 و1 تصل للمركز 56.',
            },
            gul_prompt_open: {
                title: 'سؤال غول أم تمرير؟',
                text: 'قبل دخول المركز يُسأل: اختر غول (+1 دور) أو تمرير للبقاء في المسار.',
            },
            gul_pass_result: {
                title: 'نتيجة التمرير والتلقائي',
                text: 'التمرير يبقي أحمر عند 52 ويصرف النردين. عند انتهاء الوقت يتم التمرير تلقائياً!',
            },
            gul_final_token_seed: {
                title: 'القطعة الرابعة والأخيرة',
                text: 'الآن 3 قطع بالمركز وواحدة فقط عند 52 ومعها 3 و1 للفوز مباشرة!',
            },
            gul_final_no_prompt_win: {
                title: 'الأخيرة تتخطى السؤال',
                text: 'تنهي القطعة الرابعة مباشرة بلا سؤال غول أو تمرير! (عرض تجريبي فقط).',
            },
        },
        rule_lucky7_and_wish: {
            lucky7_eligible: {
                title: 'متى تُفعّل سبعة الحظ',
                text: 'بلا قطع على المسار المفتوح وقطعة+ بالقاعدة، يصبح مجموع 7 دبل 6!',
            },
            lucky7_convert_popup: {
                title: '4 + 3 تصبح 6 + 6!',
                text: 'رمى أحمر 4 و3 (مجموع 7). تحولها سبعة الحظ فوراً إلى دبل 6!',
            },
            wish_pill_cooldown: {
                title: 'الأمنية: انتظار 4 رميات',
                text: 'اختر أي زوج عدا 6+6. ضبط أو تغيير الأمنية يبدأ انتظار 4 رميات.',
            },
            wish_pill_ready: {
                title: 'الأمنية جاهزة (مرة بالمباراة)',
                text: 'بعد 4 رميات تُفتح الأمنية في دورك (معاينة فقط في العرض التجريبي).',
            },
            wish_pill_locked: {
                title: 'مغلقة: لا مزيد من الأمنيات',
                text: 'بعد استخدامها مرة واحدة تُغلق حتى بداية المباراة التالية.',
            },
        },
        rule_colored_path_win: {
            colwin_almost_there: {
                title: 'هدف الفوز بالمسار الملون',
                text: 'لا يلزم بلوغ 56 لكل قطعة: إدخال الأربع في 51–56 يمنح الفوز فوراً!',
            },
            colwin_enter_colored_path: {
                title: 'دخول القطعة الرابعة',
                text: 'يدمج أحمر 2 و3 من 49 إلى 54، فتصبح الأربع عند 54 و52 و56 و56!',
            },
            colwin_instant_demo_win: {
                title: 'احتفال تجريبي فوري',
                text: 'بلغت القطع الأربع 51+ وفاز أحمر! هنا لا يُحفظ أي ترتيب أو سجل.',
            },
        },
        rule_rivalry: {
            rivalry_heat_tier: {
                title: 'مستوى الضغط (58%+)',
                text: 'عند 58%+ (أو 35%+ بفارق 15%+) يبدأ الضغط لتقليص فارق المتصدر.',
            },
            rivalry_dethrone_tier: {
                title: 'إسقاط المتصدر (78%+)',
                text: 'عند 78%+ (أو 55%+ بفارق 22%+) يُحدد المتصدر هدفاً لجميع الخصوم!',
            },
            rivalry_leader_hit: {
                title: 'لافتة إسقاط المتصدر',
                text: 'أسر أخضر قطعة المتصدر أحمر، فتظهر اللافتة وتعزز حماسة المنافسين!',
            },
            rivalry_grudge_payback: {
                title: 'رد الثأر والانتقام',
                text: 'يحتفظ المأسور بفرصة رد الثأر، وعند الأسر المقابل تظهر لافتة رد الثأر!',
            },
        },
        rule_turn_timer: {
            timer_colors_calm: {
                title: 'حلقة المؤقت: أخضر',
                text: 'عند تفعيل 60ث أو 90ث أو 120ث، يظهر اللون الأخضر طالما الوقت وفير.',
            },
            timer_warning_critical: {
                title: 'كهرماني وأحمر وميض',
                text: 'دون 25ث يصبح كهرمانياً، ودون 10ث يومض أحمر. في العرض لا يتوقف شيء.',
            },
            timer_gul_autopass: {
                title: 'تمرير تلقائي لغول',
                text: 'إذا نفد الوقت ونافذة غول أو تمرير مفتوحة، يتم التمرير تلقائياً بأمان.',
            },
        },
    },
};
