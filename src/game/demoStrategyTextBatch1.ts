// Strategy lesson captions and menu metadata for ur, hi, es, fr, ar (4-Way only).

import type { DemoStrategySeedId } from './demoLessonData';
import type { DemoLessonStepDict } from './demoLessonText';
import type { DemoStrategyMetaText } from './demoStrategyTextEn';

export type StrategyBatch1Lang = 'ur' | 'hi' | 'es' | 'fr' | 'ar';

export const DEMO_STRATEGY_TEXT_BATCH1: Record<
    StrategyBatch1Lang,
    Record<DemoStrategySeedId, DemoLessonStepDict>
> = {
    ur: {
        strat_safe_opening: {
            strat_safe_starts_stars: {
                title: 'محفوظ خانوں پر رکیں',
                text: 'اسٹارٹ اور اسٹار خانے ہر گوٹی کو پیٹے جانے سے بچاتے ہیں۔ موقع ملے تو وہیں رکیں۔',
            },
            strat_safe_home_path: {
                title: 'رنگین راستے کی پناہ',
                text: 'اپنے رنگین راستے (51–56) میں کوئی حریف آپ کو نہیں پیٹ سکتا۔ یہ سب سے محفوظ جگہ ہے۔',
            },
            strat_open_deploy_fast: {
                title: '6 پر فوراً باہر نکلیں',
                text: 'شروعاتی ہر 6 پر نئی گوٹی نکالیں۔ زیادہ گوٹیاں بہتر چالیں اور اضافی باری دیتی ہیں۔',
            },
            strat_open_spread_vs_stack: {
                title: 'پھیلائیں یا جوڑی بنائیں',
                text: 'حریف کو پیٹنے کے لیے گوٹیاں پھیلائیں، یا راستہ کھلنے تک ایک خانے پر محفوظ جوڑی بنا کر رکھیں۔',
            },
        },
        strat_two_dice_poora: {
            strat_dice_split_move: {
                title: 'دونوں دانے سمجھ کر بانٹیں',
                text: 'دو دانے دو الگ گوٹیوں پر بانٹ کر ایک کو آگے بڑھائیں اور دوسری کو خطرے سے بچائیں۔',
            },
            strat_dice_double_tap_sprint: {
                title: 'ڈبل ٹیپ تیز دوڑ',
                text: 'گوٹی پر ڈبل ٹیپ کر کے دونوں دانوں کے جوڑ سے خطرے کو پار کریں یا اسٹار خانے پر اتریں۔',
            },
            strat_dice_poora_plan: {
                title: 'Poora-Total کی تیاری',
                text: 'Poora-Total کے تحت دونوں دانے استعمال کرنا لازمی ہے۔ پہلے دونوں ترتیبیں دیکھ لیں۔',
            },
            strat_dice_poora_execute: {
                title: 'دونوں دانوں سے محفوظ چال',
                text: 'مجموعی 4+2 سے یہ گوٹی سیدھی رنگین راستے میں پہنچ جاتی ہے اور کوئی دانہ ضائع نہیں ہوتا۔',
            },
        },
        strat_captures_targets: {
            strat_cap_scan_first: {
                title: 'پہلے پیٹنے کے مواقع دیکھیں',
                text: 'محفوظ چال سوچنے سے پہلے بورڈ پر ہر لازمی پیٹنا دیکھیں ورنہ جرمانہ لگ سکتا ہے۔',
            },
            strat_cap_pick_furthest: {
                title: 'سب سے آگے والے حریف کو پیٹیں',
                text: 'اگر ایک ہی پیٹنا لازمی ہو تو سب سے دور پہنچی حریف گوٹی کو پیٹ کر اس کی برتری توڑیں۔',
            },
            strat_cap_two_in_one: {
                title: 'ایک باری میں دو بار پیٹنا',
                text: 'دو الگ پیٹنے کے مواقع ممکن ہوں تو دونوں کرنا لازم ہیں۔ دانے درست بانٹ کر دونوں حریف ہٹائیں۔',
            },
            strat_cap_local_shield: {
                title: 'مقامی 2x شیلڈ کا دھیان',
                text: 'لوکل / VS AI میچ میں حریف 2 بار اپنی گوٹی بچانے کی ڈھال سے اہم پیٹنا روک سکتا ہے۔',
            },
        },
        strat_defence_stacks: {
            strat_def_pair_shield: {
                title: 'جوڑی اکیلی گوٹی کو روکتی ہے',
                text: 'دو اپنی گوٹیاں مل کر جوڑی کی ڈھال بنتی ہیں۔ اکیلا حریف اسے نہیں پیٹ سکتا۔',
            },
            strat_def_avoid_three_stack: {
                title: '3 کے اسٹیک سے بچیں',
                text: '3 گوٹیوں میں ایک اضافی گوٹی بے سہارا ہوتی ہے اور اکیلا حریف اسے بیس بھیج سکتا ہے۔',
            },
            strat_def_four_stack_wall: {
                title: '4 گوٹیوں کی مضبوط دیوار',
                text: '4 گوٹیاں دو محفوظ جوڑیاں بناتی ہیں۔ 3 حملہ آور مل کر بھی اسے نہیں توڑ سکتے۔',
            },
            strat_def_contested_escape: {
                title: 'مشترکہ جوڑی اکیلی نہ چھوڑیں',
                text: 'اگر حریف آپ کی جوڑی پر ہو تو دونوں گوٹیاں ساتھ نکالیں، ورنہ اکیلی گوٹی ضائع ہوگی۔',
            },
        },
        strat_leader_dethrone: {
            strat_lead_play_safe: {
                title: 'آگے ہوں تو خطرہ کم کریں',
                text: 'بڑی برتری ہو تو بے جا پیٹنا چھوڑیں اور گوٹیاں اسٹار خانوں، جوڑی یا رنگین راستے میں رکھیں۔',
            },
            strat_lead_heat_tier: {
                title: 'شدت کا خیال (58%+)',
                text: '58%+ (یا 15%+ برتری پر 35%+) پر شدت شروع ہوتی ہے اور حریف آپ کو نشانہ بناتے ہیں۔',
            },
            strat_lead_dethrone_tier: {
                title: 'تخت الٹنے کی تیاری (78%+)',
                text: '78%+ (یا 22%+ برتری پر 55%+) پر تخت الٹنا لگتا ہے اور ہر حریف الگ الگ آپ کا پیچھا کرتا ہے۔',
            },
            strat_lead_strike_leader: {
                title: 'لیڈر کو نشانہ بنائیں',
                text: 'پیچھے ہونے پر دور کے حریفوں سے پہلے کھلے ہوئے لیڈر کو پیٹیں۔ سب اکیلے کھیلتے ہیں؛ کوئی ٹیم نہیں۔',
            },
        },
        strat_penalty_purpose: {
            strat_pen_cost_check: {
                title: 'جرمانے کی قیمت دیکھیں',
                text: 'لازمی پیٹنا چھوڑنے پر آپ کی گوٹی بیس لوٹتی ہے۔ اکثر پیٹنا بہتر رہتا ہے۔',
            },
            strat_pen_warning_shield: {
                title: 'وارننگ پاپ اپ غور سے پڑھیں',
                text: 'جرمانے سے پہلے وارننگ دکھائی جاتی ہے۔ جاری رکھنے سے پہلے لازمی دانہ دوبارہ جانچیں۔',
            },
            strat_pen_when_forfeit: {
                title: 'کبھی کبھار سوچ سمجھ کر جرمانہ',
                text: 'جب تازہ گوٹی قربان کرنے سے مرکز کے قریب گوٹی بچ جائے تبھی جان بوجھ کر جرمانہ قبول کریں۔',
            },
        },
        strat_lucky7_wish: {
            strat_lucky7_setup: {
                title: 'لکی 7 کا فائدہ اٹھائیں',
                text: 'کھلے ٹریک پر گوٹی نہ ہو اور بیس میں 1+ ہو تو مجموعہ 7 فوراً 6+6 بن جاتا ہے۔',
            },
            strat_wish_plan_cooldown: {
                title: '4 باریوں کا کولڈاؤن پہلے چلائیں',
                text: 'لکی وش سیٹ یا بدلنے پر 4 باریوں کا کولڈاؤن لگتا ہے۔ ضرورت سے پہلے نمبر چنیں۔',
            },
            strat_wish_timing_ready: {
                title: 'لکی وش بڑے موقع پر بچائیں',
                text: 'فی میچ ایک لکی وش ملتی ہے۔ اسے خاص پیٹنے یا مرکز (56) کے لیے رکھیں۔',
            },
        },
        strat_endgame_gul: {
            strat_end_fourth_guard: {
                title: 'آخری گوٹی کی حفاظت',
                text: 'چوتھی گوٹی کو اسٹار خانوں اور درست ڈبل ٹیپ پلاننگ کے ساتھ محفوظ مرکز تک لے جائیں۔',
            },
            strat_end_gul_vs_pass: {
                title: 'گُل یا پاس کا انتخاب',
                text: 'گُل اکیلی گوٹی کو 56 میں داخل کر کے اضافی باری دیتا ہے؛ پاس اسے راستے پر محفوظ رکھتا ہے۔',
            },
            strat_end_win_skips_gul: {
                title: 'جیتنے والی گوٹی پر براہ راست جیت',
                text: 'چوتھی گوٹی عین 56 پر پہنچے تو پرامپٹ نہیں کھلتا اور آپ فوراً میچ جیت جاتے ہیں۔',
            },
        },
        strat_timer_guide_t20: {
            strat_timer_pause_tip: {
                title: 'ٹائمر کا احترام کریں',
                text: '60s، 90s یا 120s کلاک میں پہلے پیٹنا اور تحفظ دیکھیں تاکہ وقت ختم ہونے پر خودکار پاس نہ ہو۔',
            },
            strat_common_mistakes: {
                title: 'عام غلطیوں سے بچیں',
                text: '3 کے اسٹیک نہ بنائیں، مشترکہ جوڑی نہ توڑیں، Poora-Total اور لیڈر کو نہ بھولیں۔',
            },
            strat_quick_decision: {
                title: 'تیز فیصلہ چیک لسٹ',
                text: 'ترتیب رکھیں: 1) لازمی پیٹنا 2) لیڈر اور جوڑی کا بچاؤ 3) Poora-Total 4) مرکز کی دوڑ۔',
            },
            strat_think_t20: {
                title: 'ٹیسٹ نہیں، T20 سوچیں',
                text: '4-Way (سرخ→سبز→پیلا→سیان، منزل 56) میں تیز رفتاری، جلد اخراج اور بڑے مواقع جیت دلاتے ہیں۔',
            },
        },
    },

    hi: {
        strat_safe_opening: {
            strat_safe_starts_stars: {
                title: 'सुरक्षित खानों पर रुकें',
                text: 'स्टार्ट और स्टार खाने हर गोटी को कटने से बचाते हैं। संभव हो तो वहीं रुकें।',
            },
            strat_safe_home_path: {
                title: 'रंगीन रास्ते की सुरक्षा',
                text: 'अपने रंगीन रास्ते (51–56) में कोई प्रतिद्वंद्वी आपको काट नहीं सकता। यही सबसे सुरक्षित स्थान है।',
            },
            strat_open_deploy_fast: {
                title: '6 आते ही बाहर निकलें',
                text: 'शुरुआती हर 6 पर नई गोटी बाहर लाएँ। अधिक गोटियाँ बेहतर विकल्प और बोनस बारी देती हैं।',
            },
            strat_open_spread_vs_stack: {
                title: 'फैलाएँ या जोड़ी बनाएँ',
                text: 'शिकार के लिए गोटियाँ फैलाएँ, या रास्ता साफ होने तक एक खाने पर सुरक्षित जोड़ी रखें।',
            },
        },
        strat_two_dice_poora: {
            strat_dice_split_move: {
                title: 'दोनों पासे समझदारी से बाँटें',
                text: 'दो पासों को दो गोटियों में बाँटकर एक को आगे बढ़ाएँ और दूसरी को खतरे से बचाएँ।',
            },
            strat_dice_double_tap_sprint: {
                title: 'डबल-टैप स्प्रिंट',
                text: 'गोटी पर डबल-टैप कर दोनों पासे जोड़ें। खतरे को पार करें या सीधे स्टार पर उतरें।',
            },
            strat_dice_poora_plan: {
                title: 'Poora-Total की योजना',
                text: 'Poora-Total में संभव होने पर दोनों पासे चलने पड़ते हैं। पहले दोनों क्रम जाँच लें।',
            },
            strat_dice_poora_execute: {
                title: 'दोनों पासों से सुरक्षित प्रवेश',
                text: 'कुल 4+2 से यह गोटी बिना किसी पासे के बेकार हुए सीधे रंगीन रास्ते में चली जाती है।',
            },
        },
        strat_captures_targets: {
            strat_cap_scan_first: {
                title: 'पहले कटने के मौके देखें',
                text: 'सुरक्षित चाल से पहले सभी ज़रूरी कैप्चर जाँचें। एक चूक भारी जुर्माना लाती है।',
            },
            strat_cap_pick_furthest: {
                title: 'सबसे आगे के प्रतिद्वंद्वी को काटें',
                text: 'जब एक कैप्चर ज़रूरी हो, तो सबसे आगे चल रही गोटी को काटकर अधिक प्रगति घटाएँ।',
            },
            strat_cap_two_in_one: {
                title: 'एक बारी में दो शिकार',
                text: 'अगर दो अलग कैप्चर संभव हों तो दोनों करने होंगे। दोनों पासे सही क्रम में बाँटें।',
            },
            strat_cap_local_shield: {
                title: 'लोकल 2x शील्ड का ध्यान',
                text: 'लोकल / VS AI में प्रतिद्वंद्वी मैच में 2 बार Save Your Token से बड़ा कैप्चर रोक सकता है।',
            },
        },
        strat_defence_stacks: {
            strat_def_pair_shield: {
                title: 'जोड़ी अकेले हमलावर को रोकती है',
                text: 'एक खाने पर 2 अपनी गोटियाँ जोड़ी बनाती हैं। अकेला दुश्मन इसे नहीं काट सकता।',
            },
            strat_def_avoid_three_stack: {
                title: 'खुले 3-स्टैक से बचें',
                text: '3 के स्टैक में एक गोटी असुरक्षित बचती है! एक हमलावर उसे बेस भेज सकता है।',
            },
            strat_def_four_stack_wall: {
                title: '4-स्टैक की मजबूत दीवार',
                text: '4 गोटियाँ दो सुरक्षित जोड़ियाँ बनाती हैं। 3 हमलावर भी मिलकर इसे नहीं तोड़ सकते।',
            },
            strat_def_contested_escape: {
                title: 'विवादित जोड़ी अकेली न छोड़ें',
                text: 'दुश्मन साथ हो तो जोड़ी की दोनों गोटियाँ साथ हटाएँ—तोड़ने पर अकेली गोटी बेस लौटती है।',
            },
        },
        strat_leader_dethrone: {
            strat_lead_play_safe: {
                title: 'आगे हैं? जोखिम कम करें',
                text: 'बड़ी बढ़त पर बेकार जोखिम न लें। गोटियाँ स्टार्ट, स्टार, जोड़ी और रंगीन रास्ते में रखें।',
            },
            strat_lead_heat_tier: {
                title: 'Heat पर नज़र (58%+)',
                text: '58%+ (या 15%+ बढ़त पर 35%+) पर Heat शुरू होता है और प्रतिद्वंद्वी आप पर हमला बढ़ाते हैं।',
            },
            strat_lead_dethrone_tier: {
                title: 'Dethrone से सावधान (78%+)',
                text: '78%+ (या 22%+ बढ़त पर 55%+) पर Dethrone लगता है और हर प्रतिद्वंद्वी अलग से आपका पीछा करता है।',
            },
            strat_lead_strike_leader: {
                title: 'लीडर पर प्रहार करें',
                text: 'पीछे होने पर दूर के प्रतिद्वंद्वियों से पहले खुले लीडर को काटें। सभी अकेले खेलते हैं; कोई टीम नहीं होती।',
            },
        },
        strat_penalty_purpose: {
            strat_pen_cost_check: {
                title: 'जुर्माने की कीमत समझें',
                text: 'अनिवार्य कैप्चर छोड़ने पर आपकी गोटी बेस लौटती है। अधिकतर बार कैप्चर करना बेहतर है।',
            },
            strat_pen_warning_shield: {
                title: 'चेतावनी पॉपअप पढ़ें',
                text: 'गोटी कटने से पहले चेतावनी आती है। आगे बढ़ने से पहले सही पासा दोबारा जाँच लें।',
            },
            strat_pen_when_forfeit: {
                title: 'दुर्लभ रणनीतिक जुर्माना',
                text: 'जब नई गोटी गँवाने से घर के पास की गोटी बचे, तभी जानबूझकर पेनल्टी स्वीकार करें।',
            },
        },
        strat_lucky7_wish: {
            strat_lucky7_setup: {
                title: 'Lucky 7 का मौका बचाएँ',
                text: 'खुले ट्रैक पर कोई गोटी न हो और बेस में 1+ हो, तो जोड़ 7 सीधे 6+6 बन जाता है।',
            },
            strat_wish_plan_cooldown: {
                title: '4-रोल कूलडाउन पहले शुरू करें',
                text: 'Lucky Wish सेट या बदलने पर 4-रोल कूलडाउन लगता है। ज़रूरत से पहले नंबर तय कर लें।',
            },
            strat_wish_timing_ready: {
                title: 'बड़े मौके के लिए बचाएँ',
                text: 'मैच में एक बार Lucky Wish मिलती है। इसे मुख्य कैप्चर या Centre Home (56) पर चलाएँ।',
            },
        },
        strat_endgame_gul: {
            strat_end_fourth_guard: {
                title: 'चौथी गोटी की रक्षा करें',
                text: 'आखिरी गोटी को स्टार खानों और सही डबल-टैप योजना के साथ सुरक्षित घर तक पहुँचाएँ।',
            },
            strat_end_gul_vs_pass: {
                title: 'Gul or Pass की रणनीति',
                text: 'GUL अकेली गोटी को 56 में डालकर बोनस देता है। PASS उसे रास्ते पर सुरक्षित रखता है।',
            },
            strat_end_win_skips_gul: {
                title: 'जीत पर पॉपअप नहीं खुलता',
                text: 'चौथी गोटी ठीक 56 पर पहुँचते ही प्रॉम्प्ट स्किप होता है और आप तुरंत जीत जाते हैं।',
            },
        },
        strat_timer_guide_t20: {
            strat_timer_pause_tip: {
                title: 'टर्न टाइमर का ध्यान रखें',
                text: '60s, 90s या 120s घड़ी में पहले कैप्चर और बचाव चुनें ताकि टाइमआउट पर ऑटो-पास न हो।',
            },
            strat_common_mistakes: {
                title: 'आम गलतियों से बचें',
                text: '3-स्टैक न बनाएँ, विवादित जोड़ी न तोड़ें, Poora-Total और लीडर को नज़रअंदाज़ न करें।',
            },
            strat_quick_decision: {
                title: 'तेज़ निर्णय चेकलिस्ट',
                text: 'क्रम रखें: 1) ज़रूरी कैप्चर 2) लीडर व जोड़ी की रक्षा 3) Poora-Total 4) तेज़ प्रवेश।',
            },
            strat_think_t20: {
                title: 'टेस्ट नहीं, T20 सोचें',
                text: '4-Way (लाल→हरा→पीला→स्यान, लक्ष्य 56) में तेज़ रफ्तार, शीघ्र निकास और बड़ा शिकार जिताता है।',
            },
        },
    },

    es: {
        strat_safe_opening: {
            strat_safe_starts_stars: {
                title: 'Usa casillas seguras',
                text: 'Salida y estrellas protegen toda ficha de captura. Termina jugadas expuestas ahí siempre que puedas.',
            },
            strat_safe_home_path: {
                title: 'Refugio del camino final',
                text: 'En tu camino de color (51–56) ningún rival puede capturarte. Es tu refugio más seguro.',
            },
            strat_open_deploy_fast: {
                title: 'Sal rápido con un 6',
                text: 'Usa cada 6 inicial para sacar fichas. Más fichas activas crean bloqueos y turnos extra.',
            },
            strat_open_spread_vs_stack: {
                title: 'Separa o forma Pareja',
                text: 'Separa fichas para cazar capturas, o protege dos en una casilla como Pareja segura.',
            },
        },
        strat_two_dice_poora: {
            strat_dice_split_move: {
                title: 'Reparte los dos dados',
                text: 'Divide los dados entre dos fichas para avanzar una y poner a salvo otra amenazada.',
            },
            strat_dice_double_tap_sprint: {
                title: 'Sprint con doble toque',
                text: 'Haz doble toque para sumar ambos dados. Salta peligros o aterriza directo en una estrella.',
            },
            strat_dice_poora_plan: {
                title: 'Planifica Poora-Total',
                text: 'Poora-Total exige usar ambos dados si es posible. Revisa el orden antes de mover.',
            },
            strat_dice_poora_execute: {
                title: 'Entra seguro con la suma',
                text: 'La suma 4+2 mete esta ficha en el camino final sin dejar ningún dado sin usar.',
            },
        },
        strat_captures_targets: {
            strat_cap_scan_first: {
                title: 'Busca capturas primero',
                text: 'Antes de jugar seguro, revisa toda captura legal. Omitir una genera una penalización.',
            },
            strat_cap_pick_furthest: {
                title: 'Captura al más avanzado',
                text: 'Si solo debes capturar una, elige al rival más adelantado para borrar más progreso.',
            },
            strat_cap_two_in_one: {
                title: 'Doble captura en un turno',
                text: 'Si hay dos capturas con dados separados, debes hacer ambas. Reparte bien tus dados.',
            },
            strat_cap_local_shield: {
                title: 'Cuenta con el escudo 2x',
                text: 'En Local / VS AI, un rival puede usar Save Your Token hasta 2x para frenar una captura.',
            },
        },
        strat_defence_stacks: {
            strat_def_pair_shield: {
                title: 'La Pareja frena ataques',
                text: 'Dos fichas iguales forman una Pareja. Un rival solo no puede capturarla.',
            },
            strat_def_avoid_three_stack: {
                title: 'Evita pilas de 3',
                text: 'Una pila de 3 deja una ficha expuesta: un solo atacante la devuelve a la base.',
            },
            strat_def_four_stack_wall: {
                title: 'Muralla de 4 fichas',
                text: 'Cuatro fichas forman dos Parejas. Ni siquiera tres atacantes juntos pueden romperlas.',
            },
            strat_def_contested_escape: {
                title: 'No rompas Pareja disputada',
                text: 'Con un rival encima, mueve ambas juntas o quédate; separar pierde la ficha solitaria.',
            },
        },
        strat_leader_dethrone: {
            strat_lead_play_safe: {
                title: 'Si lideras, juega seguro',
                text: 'Con gran ventaja evita riesgos. Guarda fichas en salidas, estrellas, Parejas y tu camino.',
            },
            strat_lead_heat_tier: {
                title: 'Vigila Heat (58%+)',
                text: 'Heat se activa al 58%+ (o 35%+ con +15%). Los rivales priorizan capturarte.',
            },
            strat_lead_dethrone_tier: {
                title: 'Prepárate para Dethrone (78%+)',
                text: 'Dethrone activa al 78%+ (o 55%+ con +22%). Cada rival persigue tus fichas por separado.',
            },
            strat_lead_strike_leader: {
                title: 'Ataca al líder',
                text: 'Si vas detrás, ataca las fichas expuestas del líder antes que a rivales lejanos. Todos juegan solos; no hay equipos.',
            },
        },
        strat_penalty_purpose: {
            strat_pen_cost_check: {
                title: 'Mide la penalización',
                text: 'Omitir una captura obligatoria devuelve tu ficha a la base. Casi siempre conviene capturar.',
            },
            strat_pen_warning_shield: {
                title: 'Lee el aviso previo',
                text: 'El aviso aparece antes del castigo. Verifica qué dado cumple la cuota antes de seguir.',
            },
            strat_pen_when_forfeit: {
                title: 'Sacrificio muy raro',
                text: 'Solo acepta la pena si perder una ficha nueva salva a otra cerca de la meta.',
            },
        },
        strat_lucky7_wish: {
            strat_lucky7_setup: {
                title: 'Aprovecha Lucky 7',
                text: 'Sin fichas en la pista abierta y con 1+ en base, suma 7 se vuelve 6+6.',
            },
            strat_wish_plan_cooldown: {
                title: 'Activa la espera de 4 turnos',
                text: 'Fijar o cambiar Lucky Wish inicia espera de 4 tiradas. Elígelo antes de necesitarlo.',
            },
            strat_wish_timing_ready: {
                title: 'Guárdalo para un golpe clave',
                text: 'Tienes un Lucky Wish por partida. Resérvalo para captura clave o meta 56.',
            },
        },
        strat_endgame_gul: {
            strat_end_fourth_guard: {
                title: 'Protege tu 4.ª ficha',
                text: 'Cuida tu última ficha con estrellas y doble toque exacto para cerrar la partida.',
            },
            strat_end_gul_vs_pass: {
                title: 'Estrategia Gul or Pass',
                text: 'GUL mete tu ficha solitaria en 56 con turno extra. PASS la mantiene segura en el camino.',
            },
            strat_end_win_skips_gul: {
                title: 'Victoria sin pregunta',
                text: 'Cuando tu 4.ª ficha llega exacto a 56, se salta el aviso y ganas al instante.',
            },
        },
        strat_timer_guide_t20: {
            strat_timer_pause_tip: {
                title: 'Controla el reloj',
                text: 'Con 60s, 90s o 120s decide primero captura y seguridad para evitar un auto-PASS.',
            },
            strat_common_mistakes: {
                title: 'Errores comunes',
                text: 'Evita pilas de 3, romper Parejas disputadas, olvidar Poora-Total o ignorar al líder.',
            },
            strat_quick_decision: {
                title: 'Lista rápida de turno',
                text: 'Orden: 1) Capturas. 2) Protege líder y Parejas. 3) Poora-Total. 4) Avanza o entra.',
            },
            strat_think_t20: {
                title: 'Piensa en T20, no en Test',
                text: 'En 4-Way (Rojo→Verde→Amarillo→Cian, meta 56), el ritmo rápido gana: sal pronto y cierra.',
            },
        },
    },

    fr: {
        strat_safe_opening: {
            strat_safe_starts_stars: {
                title: 'Visez les cases sûres',
                text: 'Départs et étoiles protègent tout pion. Terminez vos coups exposés dessus dès que possible.',
            },
            strat_safe_home_path: {
                title: 'Refuge du couloir final',
                text: 'Dans votre couloir coloré (51–56), aucun rival ne peut vous capturer. C’est votre abri sûr.',
            },
            strat_open_deploy_fast: {
                title: 'Sortez vite sur un 6',
                text: 'Utilisez chaque 6 initial pour sortir un pion. Plus de pions offrent blocages et bonus.',
            },
            strat_open_spread_vs_stack: {
                title: 'Éparpiller ou faire Paire',
                text: 'Éparpillez pour chasser, ou gardez deux pions ensemble en Paire protégée.',
            },
        },
        strat_two_dice_poora: {
            strat_dice_split_move: {
                title: 'Répartissez les deux dés',
                text: 'Séparez les dés entre deux pions pour avancer un coureur et abriter un autre.',
            },
            strat_dice_double_tap_sprint: {
                title: 'Sprint double-touche',
                text: 'Double-touchez un pion pour additionner les dés et sauter vers une étoile sûre.',
            },
            strat_dice_poora_plan: {
                title: 'Anticipez Poora-Total',
                text: 'Poora-Total oblige à jouer les deux dés si possible. Vérifiez l’ordre avant de jouer.',
            },
            strat_dice_poora_execute: {
                title: 'Entrez à l’abri avec 4+2',
                text: 'La somme 4+2 mène ce pion au couloir final sans laisser un dé inutilisable.',
            },
        },
        strat_captures_targets: {
            strat_cap_scan_first: {
                title: 'Cherchez les captures d’abord',
                text: 'Scannez chaque capture obligatoire avant de jouer sûr, sinon une pénalité s’applique.',
            },
            strat_cap_pick_furthest: {
                title: 'Ciblez le plus avancé',
                text: 'Avec une capture requise, prenez le rival le plus avancé pour effacer plus de chemin.',
            },
            strat_cap_two_in_one: {
                title: 'Deux captures en un tour',
                text: 'Si deux captures distinctes existent, jouez-les toutes deux en répartissant vos dés.',
            },
            strat_cap_local_shield: {
                title: 'Bouclier local 2x',
                text: 'En Local / VS AI, un rival peut bloquer 2 captures par partie via Save Your Token.',
            },
        },
        strat_defence_stacks: {
            strat_def_pair_shield: {
                title: 'La Paire bloque les solos',
                text: 'Deux pions amis forment une Paire. Un attaquant seul ne peut pas la capturer.',
            },
            strat_def_avoid_three_stack: {
                title: 'Évitez les piles de 3',
                text: 'Une pile de 3 laisse un pion sans bouclier : un seul rival le renvoie à la base.',
            },
            strat_def_four_stack_wall: {
                title: 'Mur de 4 pions',
                text: 'Quatre pions forment deux Paires. Même trois attaquants ne peuvent pas les briser.',
            },
            strat_def_contested_escape: {
                title: 'Ne quittez pas une Paire disputée',
                text: 'Sous un rival, bougez les deux pions ensemble : séparer sacrifie le pion isolé.',
            },
        },
        strat_leader_dethrone: {
            strat_lead_play_safe: {
                title: 'En tête ? Réduisez le risque',
                text: 'Évitez les paris risqués. Rangez vos pions sur départs, étoiles, Paires et couloir.',
            },
            strat_lead_heat_tier: {
                title: 'Attention à Heat (58%+)',
                text: 'Heat s’active à 58%+ (ou 35%+ avec +15%). Les rivaux ciblent alors vos pions.',
            },
            strat_lead_dethrone_tier: {
                title: 'Anticipez Dethrone (78%+)',
                text: 'Dethrone s’active à 78%+ (ou 55%+ avec +22%). Chaque rival chasse le meneur indépendamment.',
            },
            strat_lead_strike_leader: {
                title: 'Frappez le meneur',
                text: 'En retard, ciblez les pions exposés du meneur avant les rivaux lointains. Chacun joue en solo ; pas d’équipes.',
            },
        },
        strat_penalty_purpose: {
            strat_pen_cost_check: {
                title: 'Pesez la pénalité',
                text: 'Ignorer une capture requise renvoie votre pion à la base. Capturer vaut mieux.',
            },
            strat_pen_warning_shield: {
                title: 'Lisez l’alerte avant tout',
                text: 'L’alerte prévient avant la perte. Vérifiez quel dé remplit le quota avant de valider.',
            },
            strat_pen_when_forfeit: {
                title: 'Sacrifice stratégique rare',
                text: 'N’acceptez la peine que si perdre un pion neuf sauve un coureur proche du but.',
            },
        },
        strat_lucky7_wish: {
            strat_lucky7_setup: {
                title: 'Gardez Lucky 7 actif',
                text: 'Sans pion sur la piste ouverte et 1+ en base, une somme de 7 devient 6+6.',
            },
            strat_wish_plan_cooldown: {
                title: 'Lancez l’attente de 4 tours',
                text: 'Régler ou changer Lucky Wish lance 4 tours d’attente. Choisissez-le à l’avance.',
            },
            strat_wish_timing_ready: {
                title: 'Gardez-le pour un coup clé',
                text: 'Un Lucky Wish par match : réservez-le pour une capture décisive ou la case 56.',
            },
        },
        strat_endgame_gul: {
            strat_end_fourth_guard: {
                title: 'Protégez le 4e pion',
                text: 'Utilisez les étoiles et un double-touche exact pour conclure proprement.',
            },
            strat_end_gul_vs_pass: {
                title: 'Choix Gul or Pass',
                text: 'GUL finit votre pion seul en 56 (+1 tour). PASS le garde à l’abri dans le couloir.',
            },
            strat_end_win_skips_gul: {
                title: 'Victoire directe sans fenêtre',
                text: 'Au 4e pion exactement sur 56, la question disparaît et vous gagnez aussitôt.',
            },
        },
        strat_timer_guide_t20: {
            strat_timer_pause_tip: {
                title: 'Respectez le chrono',
                text: 'En 60s, 90s ou 120s, vérifiez capture et sécurité d’abord pour éviter l’auto-PASS.',
            },
            strat_common_mistakes: {
                title: 'Erreurs fréquentes',
                text: 'Évitez piles de 3, Paires disputées brisées, oubli Poora-Total et meneur ignoré.',
            },
            strat_quick_decision: {
                title: 'Liste de décision rapide',
                text: '1) Captures. 2) Défense et Paires. 3) Poora-Total. 4) Sprint ou entrée finale.',
            },
            strat_think_t20: {
                title: 'Pensez T20, pas Test',
                text: 'En 4-Way (Rouge→Vert→Jaune→Cyan, but 56), le rythme gagne : sortez vite et concluez.',
            },
        },
    },

    ar: {
        strat_safe_opening: {
            strat_safe_starts_stars: {
                title: 'توقف في المربعات الآمنة',
                text: 'مربعات البداية والنجمة تحمي كل القطع من الأسر. اختم حركاتك المكشوفة فوقها.',
            },
            strat_safe_home_path: {
                title: 'ملاذ المسار الملون',
                text: 'داخل مسارك الملون (51–56) لا يمكن لأي منافس أسرك. هو أأمن مكان لك.',
            },
            strat_open_deploy_fast: {
                title: 'اخرج سريعاً عند 6',
                text: 'استخدم كل 6 مبكرة لإخراج القطع. كثرة القطع تمنحك حواجز وفرص دور إضافي.',
            },
            strat_open_spread_vs_stack: {
                title: 'انشر أو كوّن زوجاً',
                text: 'انشر قطعك لصيد المنافسين، أو اجمع قطعتين معاً كدرع زوجي آمن حتى يتضح المسار.',
            },
        },
        strat_two_dice_poora: {
            strat_dice_split_move: {
                title: 'وزّع النردين بذكاء',
                text: 'قسّم النردين على قطعتين لتقديم إحداهما وحماية الأخرى من الخطر.',
            },
            strat_dice_double_tap_sprint: {
                title: 'قفزة النقر المزدوج',
                text: 'انقر مرتين على القطعة لجمع النردين وتجاوز الخطر أو الهبوط على نجمة آمنة.',
            },
            strat_dice_poora_plan: {
                title: 'خطط لقاعدة Poora-Total',
                text: 'تلزمك Poora-Total باستخدام النردين متى أمكن. راجع الترتيبين قبل تنفيذ الأول.',
            },
            strat_dice_poora_execute: {
                title: 'ادخل الأمان بمجموعهما',
                text: 'مجموع 4+2 يدخل هذه القطعة إلى مسارك الملون دون إهدار أي نرد.',
            },
        },
        strat_captures_targets: {
            strat_cap_scan_first: {
                title: 'ابحث عن الأسر أولاً',
                text: 'قبل التفكير في الأمان افحص كل أسر واجب. تفويته يفرض عليك عقوبة.',
            },
            strat_cap_pick_furthest: {
                title: 'استهدف المنافس الأبعد',
                text: 'عند وجوب أسر واحد، التقط المنافس الأبعد تقدماً لمحو أكبر مسافة له.',
            },
            strat_cap_two_in_one: {
                title: 'أسر مزدوج في دور واحد',
                text: 'إذا توفر أسران منفصلان بكل نرد، يجب تنفيذ الاثنين معاً بتوزيع صحيح.',
            },
            strat_cap_local_shield: {
                title: 'توقّع درع 2x المحلي',
                text: 'في المحلي / ضد AI قد يستخدم الخصم Save Your Token مرتين لمنع أسر مهم.',
            },
        },
        strat_defence_stacks: {
            strat_def_pair_shield: {
                title: 'الزوج يصد المهاجم الوحيد',
                text: 'قطعتان من لونك تشكلان درعاً زوجياً لا تستطيع قطعة خصم واحدة أسره.',
            },
            strat_def_avoid_three_stack: {
                title: 'تجنب تكديس 3 قطع',
                text: 'تكديس 3 قطع يترك قطعة ثالثة بلا حماية يسهل على مهاجم واحد إعادتها للقاعدة.',
            },
            strat_def_four_stack_wall: {
                title: 'جدار 4 قطع متين',
                text: 'أربع قطع تكوّن زوجين محميين؛ حتى 3 مهاجمين معاً لا يمكنهم كسره.',
            },
            strat_def_contested_escape: {
                title: 'لا تترك زوجاً متنازعاً عليه',
                text: 'إذا شاركك خصم مربع الزوج، حركهما معاً وإلا خسرت القطعة المتبقية.',
            },
        },
        strat_leader_dethrone: {
            strat_lead_play_safe: {
                title: 'متصدر؟ قلّل المخاطرة',
                text: 'عندما تتصدر بفارق، تجنب المغامرة واحتمِ بالبدايات والنجوم والأزواج ومسارك.',
            },
            strat_lead_heat_tier: {
                title: 'راقب Heat (58%+)',
                text: 'تبدأ Heat عند 58%+ (أو 35%+ بفارق 15%+) فيركّز الخصوم على مطاردتك.',
            },
            strat_lead_dethrone_tier: {
                title: 'استعد لـ Dethrone (78%+)',
                text: 'تبدأ Dethrone عند 78%+ (أو 55%+ بفارق 22%+) فيستهدف كل خصم قطعك المكشوفة بشكل مستقل.',
            },
            strat_lead_strike_leader: {
                title: 'اضرب المتصدر',
                text: 'إذا كنت متأخراً، استهدف قطع المتصدر المكشوفة قبل الخصوم البعيدين. الكل يلعب منفرداً؛ لا توجد فرق.',
            },
        },
        strat_penalty_purpose: {
            strat_pen_cost_check: {
                title: 'قدّر تكلفة العقوبة',
                text: 'تجاهل أسر واجب يعيد قطعتك إلى القاعدة. غالباً يكون الأسر هو الخيار الأقوى.',
            },
            strat_pen_warning_shield: {
                title: 'اقرأ نافذة التحذير',
                text: 'يظهر تحذير قبل المصادرة. تأكد من النرد المطلوب قبل متابعة الحركة.',
            },
            strat_pen_when_forfeit: {
                title: 'تنازل تكتيكي نادر',
                text: 'لا تقبل العقوبة عمداً إلا إذا كانت خسارة قطعة جديدة تحمي أخرى قرب النهاية.',
            },
        },
        strat_lucky7_wish: {
            strat_lucky7_setup: {
                title: 'حافظ على فرصة Lucky 7',
                text: 'بلا قطع على المسار المفتوح ومع 1+ بالقاعدة يتحول مجموع 7 إلى 6+6.',
            },
            strat_wish_plan_cooldown: {
                title: 'ابدأ انتظار 4 أدوار مبكراً',
                text: 'تعيين أو تغيير Lucky Wish يبدأ انتظار 4 رميات. اختر الرقم قبل الحاجة إليه.',
            },
            strat_wish_timing_ready: {
                title: 'ادخرها للحظة الحاسمة',
                text: 'لك Lucky Wish واحدة بالمباراة. احتفظ بها لأسر حاسم أو للوصول إلى 56.',
            },
        },
        strat_endgame_gul: {
            strat_end_fourth_guard: {
                title: 'احمِ قطعتك الرابعة',
                text: 'أوصل قطعتك الأخيرة باستخدام النجوم والتخطيط الدقيق للنقر المزدوج.',
            },
            strat_end_gul_vs_pass: {
                title: 'خطة Gul or Pass',
                text: 'GUL تدخل قطعتك الوحيدة إلى 56 بدور إضافي، بينما PASS تبقيها آمنة بالمسار.',
            },
            strat_end_win_skips_gul: {
                title: 'الفوز يتخطى النافذة',
                text: 'عند وصول قطعتك الرابعة تماماً إلى 56 تُتخطى النافذة وتفوز فوراً.',
            },
        },
        strat_timer_guide_t20: {
            strat_timer_pause_tip: {
                title: 'احترم مؤقت الدور',
                text: 'مع 60s أو 90s أو 120s حدد الأسر والأمان أولاً لتجنب التمرير التلقائي.',
            },
            strat_common_mistakes: {
                title: 'تجنب الأخطاء الشائعة',
                text: 'لا تكدس 3، ولا تفكك زوجاً متنازعاً، ولا تنس Poora-Total أو إيقاف المتصدر.',
            },
            strat_quick_decision: {
                title: 'قائمة القرار السريع',
                text: '1) الأسر الواجب. 2) حماية المتصدر والأزواج. 3) Poora-Total. 4) دخول النهاية.',
            },
            strat_think_t20: {
                title: 'فكّر بروح T20',
                text: 'في 4-Way (أحمر→أخضر→أصفر→سماوي، الهدف 56) تفوز السرعة: اخرج مبكراً واحسم سريعاً.',
            },
        },
    },
};

export const DEMO_STRATEGY_META_BATCH1: Record<
    StrategyBatch1Lang,
    Record<DemoStrategySeedId, DemoStrategyMetaText>
> = {
    ur: {
        strat_safe_opening: { title: 'محفوظ جگہیں اور آغاز', desc: 'اسٹارٹ، اسٹار خانے، رنگین راستہ، تیز 6 اخراج اور جوڑی۔' },
        strat_two_dice_poora: { title: 'دو دانے اور Poora-Total', desc: 'دانوں کی تقسیم، ڈبل ٹیپ دوڑ اور مکمل پلاننگ۔' },
        strat_captures_targets: { title: 'پیٹنا اور ہدف کا انتخاب', desc: 'لازمی پیٹنا، آگے والا حریف اور مقامی 2x شیلڈ۔' },
        strat_defence_stacks: { title: 'دفاع: جوڑیاں اور اسٹیکس', desc: 'جوڑی اور 4-اسٹیک ڈھال؛ 3-اسٹیک اور مشترکہ ٹوٹ سے بچیں۔' },
        strat_leader_dethrone: { title: 'لیڈر، شدت اور تخت الٹنا', desc: 'برتری بچائیں اور شدت (58%+) / تخت الٹنا (78%+) روکیں۔' },
        strat_penalty_purpose: { title: 'پیٹنے کا موقع چھوڑنے کا جرمانہ', desc: 'قیمت، وارننگ پاپ اپ اور نایاب حکمت عملی کی قربانی۔' },
        strat_lucky7_wish: { title: 'لکی 7 اور لکی وش', desc: 'لکی 7 کا استعمال اور 4 باریوں کے کولڈاؤن کا وقت۔' },
        strat_endgame_gul: { title: 'اختتام اور گُل یا پاس', desc: 'چوتھی گوٹی کی حفاظت، گُل بمقابلہ پاس اور جیت۔' },
        strat_timer_guide_t20: { title: 'ٹائمر، چیک لسٹ اور T20', desc: 'کلاک سے جیتیں، غلطیاں روکیں اور تیز T20 کھیلیں۔' },
    },
    hi: {
        strat_safe_opening: { title: 'सुरक्षित स्थान और शुरुआत', desc: 'स्टार्ट, स्टार, रंगीन रास्ता, तेज़ 6 निकास और जोड़ी।' },
        strat_two_dice_poora: { title: 'दो पासे और Poora-Total', desc: 'पासे बाँटना, डबल-टैप स्प्रिंट और Poora-Total योजना।' },
        strat_captures_targets: { title: 'कैप्चर और लक्ष्य चुनना', desc: 'ज़रूरी शिकार, सबसे आगे का दुश्मन और लोकल 2x शील्ड।' },
        strat_defence_stacks: { title: 'रक्षा: जोड़ियाँ और स्टैक', desc: 'जोड़ी व 4-स्टैक ढाल; 3-स्टैक और विवादित जोड़ी से बचें।' },
        strat_leader_dethrone: { title: 'लीडर, Heat और Dethrone', desc: 'बढ़त बचाएँ और Heat (58%+) / Dethrone (78%+) रोकें।' },
        strat_penalty_purpose: { title: 'छूटे कैप्चर की पेनल्टी', desc: 'नुकसान, चेतावनी शील्ड और दुर्लभ रणनीतिक त्याग।' },
        strat_lucky7_wish: { title: 'Lucky 7 और Lucky Wish', desc: 'Lucky 7 योजना और 4-रोल कूलडाउन का सही समय।' },
        strat_endgame_gul: { title: 'अंत और Gul or Pass', desc: 'चौथी गोटी की रक्षा, Gul बनाम Pass और 56 पर जीत।' },
        strat_timer_guide_t20: { title: 'टाइमर, चेकलिस्ट और T20', desc: 'घड़ी साधें, गलतियाँ टालें और तेज़ T20 गति रखें।' },
    },
    es: {
        strat_safe_opening: { title: 'Lugares seguros y apertura', desc: 'Salidas, estrellas, camino final, 6 rápido y Parejas.' },
        strat_two_dice_poora: { title: 'Dos dados y Poora-Total', desc: 'Reparte dados, sprint doble toque y plan Poora-Total.' },
        strat_captures_targets: { title: 'Capturas y objetivos', desc: 'Escanea capturas, elige al líder y prevé escudo 2x.' },
        strat_defence_stacks: { title: 'Defensa: Parejas y pilas', desc: 'Protege con Parejas y 4; evita pilas de 3 y cortes.' },
        strat_leader_dethrone: { title: 'Líder, Heat y Dethrone', desc: 'Cuida tu ventaja y frena Heat (58%+) o Dethrone (78%+).' },
        strat_penalty_purpose: { title: 'Penalización por omisión', desc: 'Evalúa el coste, lee el aviso y sacrificios raros.' },
        strat_lucky7_wish: { title: 'Lucky 7 y Lucky Wish', desc: 'Prepara Lucky 7 y tu espera de 4 turnos de Lucky Wish.' },
        strat_endgame_gul: { title: 'Final y Gul or Pass', desc: 'Protege la 4.ª ficha, Gul vs Pass y victoria en 56.' },
        strat_timer_guide_t20: { title: 'Reloj, guía y ritmo T20', desc: 'Domina el reloj, evita errores y juega a ritmo T20.' },
    },
    fr: {
        strat_safe_opening: { title: 'Cases sûres et ouverture', desc: 'Départs, étoiles, couloir, sorties 6 et Paires.' },
        strat_two_dice_poora: { title: 'Deux dés et Poora-Total', desc: 'Répartition, sprint double-touche et plan Poora-Total.' },
        strat_captures_targets: { title: 'Captures et choix de cible', desc: 'Captures requises, rival avancé et bouclier local 2x.' },
        strat_defence_stacks: { title: 'Défense : Paires et piles', desc: 'Paires et murs de 4 ; évitez les 3 et ruptures.' },
        strat_leader_dethrone: { title: 'Meneur, Heat et Dethrone', desc: 'Protégez l’avance et contrez Heat (58%+) / Dethrone.' },
        strat_penalty_purpose: { title: 'Pénalité capture manquée', desc: 'Coût, alerte préalable et rares sacrifices voulus.' },
        strat_lucky7_wish: { title: 'Lucky 7 et Lucky Wish', desc: 'Plans Lucky 7 et timing du délai de 4 lancers.' },
        strat_endgame_gul: { title: 'Fin de partie et Gul or Pass', desc: 'Protégez le 4e pion, Gul vs Pass et victoire à 56.' },
        strat_timer_guide_t20: { title: 'Chrono, guide et T20', desc: 'Gérez le temps, évitez les pièges et jouez T20.' },
    },
    ar: {
        strat_safe_opening: { title: 'الأماكن الآمنة والبداية', desc: 'البداية والنجوم والمسار الملون وخروج 6 السريع.' },
        strat_two_dice_poora: { title: 'النردان و Poora-Total', desc: 'توزيع النردين، النقر المزدوج وخطة Poora-Total.' },
        strat_captures_targets: { title: 'الأسر واختيار الهدف', desc: 'فحص الأسر الواجب، الأبعد وتوقع درع 2x المحلي.' },
        strat_defence_stacks: { title: 'الدفاع: الأزواج والتكديس', desc: 'احتمِ بالأزواج و4 قطع وتجنب 3 وتفكيك الزوج.' },
        strat_leader_dethrone: { title: 'المتصدر و Heat و Dethrone', desc: 'احمِ الصدارة وواجه Heat (58%+) و Dethrone (78%+).' },
        strat_penalty_purpose: { title: 'عقوبة تفويت الأسر', desc: 'قدّر التكلفة واقرأ التحذير والتنازل التكتيكي النادر.' },
        strat_lucky7_wish: { title: 'Lucky 7 و Lucky Wish', desc: 'تخطيط Lucky 7 وتوقيت انتظار 4 أدوار للأمنية.' },
        strat_endgame_gul: { title: 'النهاية و Gul or Pass', desc: 'حماية الرابعة، Gul مقابل Pass والفوز عند 56.' },
        strat_timer_guide_t20: { title: 'المؤقت والدليل و T20', desc: 'اضبط الوقت وتجنب الأخطاء والعب بإيقاع T20.' },
    },
};
