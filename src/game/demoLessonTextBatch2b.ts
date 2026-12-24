// Batch 2b translations (it, tr, id) for all 66 Demo lesson steps,
// Demo-only popup/HUD/Play-All UI strings, and Demo-only notice/toast/banner messages.

import type { ActiveDemoLessonId } from './demoLessonData';
import type { DemoLessonStepDict } from './demoLessonText';
import type { DemoNoticeEntry, DemoUiTextDict } from './demoLessonTextBatch1';

export type Batch2bLang = 'it' | 'tr' | 'id';

export const DEMO_UI_TEXT_BATCH2B: Record<Batch2bLang, DemoUiTextDict> = {
    it: {
        penaltyTokenCount: '{n} pedina/e',
        saveSavedTitle: 'PEDINA SALVATA!',
        saveSavedBody: '{victim} è protetto con scudo gratis. {attacker} non ottiene turni bonus!',
        gulPassedTitle: 'PASSATO',
        gulPassedBody: '{n} ha passato ed è rimasto su 52. A tempo scaduto passa in automatico!',
        coloredWinTitle: 'VITTORIA SUL PERCORSO!',
        coloredWinSub: '{n} • Tutte e 4 le pedine su 51–56',
        coloredWinBody: 'Solo anteprima demo — nessuna schermata vittoria, classifica o salvataggio.',
        fourthWinTitle: '4ª PEDINA ARRIVATA!',
        fourthWinSub: 'Avviso Gul o Passa saltato',
        fourthWinBody: 'L’ultima pedina vince subito (solo anteprima demo — nessun salvataggio).',
        gulAutoPassTitle: 'TEMPO SCADUTO: AUTO-PASSA',
        gulAutoPassSub: 'Timer arrivato a 0s',
        gulAutoPassBody: 'Il tempo è finito con Gul o Passa aperto: {n} ha passato salvando la pedina.',
        bonusTurnReady: '⭐ Turno bonus pronto',
        timerGreen: 'VERDE',
        timerAmber: 'AMBRA',
        timerRed: 'ROSSO',
        noMoreWish: '✓ Desideri esauriti',
        wishReady: '✨ Desiderio pronto: {a}+{b}',
        wishWait: '✨ Desiderio: {a}+{b} • Attendi {cd}',
        wishLabel: '🌠 Desiderio: {a} + {b}',
        tierDethrone: 'DETRONIZZA',
        tierHeat: 'TENSIONE',
        tierRace: 'GARA',
        playlistTitleCard: 'Lezione {n} di {total}: {title}',
        playlistBadgePrefix: 'Lezione {n}/{total}',
        playlistStepsSub: '{n} passi',
        playlistSkipLesson: 'Salta lezione',
    },
    tr: {
        penaltyTokenCount: '{n} taş',
        saveSavedTitle: 'TAŞ KURTARILDI!',
        saveSavedBody: '{victim} ücretsiz kalkanla korundu. {attacker} ek sıra alamaz!',
        gulPassedTitle: 'PAS GEÇİLDİ',
        gulPassedBody: '{n} pas geçti ve 52 karesinde kaldı. Süre dolarsa otomatik pas olur!',
        coloredWinTitle: 'RENKLİ YOL GALİBİYETİ!',
        coloredWinSub: '{n} • 4 taşın tamamı 51–56 arasında',
        coloredWinBody: 'Yalnızca demo önizleme — gerçek zafer ekranı, sıralama veya kayıt yok.',
        fourthWinTitle: '4. TAŞ TAMAMLANDI!',
        fourthWinSub: 'Gul mu Pas mı sorusu atlandı',
        fourthWinBody: 'Son kazanan taş doğrudan bitirir (yalnızca demo — kayıt yapılmaz).',
        gulAutoPassTitle: 'SÜRE DOLDU: OTOMATİK PAS',
        gulAutoPassSub: 'Sayaç 0 sn oldu',
        gulAutoPassBody: 'Gul mu Pas mı açıkken süre doldu; {n} otomatik pas geçip taşı korudu.',
        bonusTurnReady: '⭐ Ek Sıra Hazır',
        timerGreen: 'YEŞİL',
        timerAmber: 'SARI',
        timerRed: 'KIRMIZI',
        noMoreWish: '✓ Dilek Hakkı Bitti',
        wishReady: '✨ Dilek Hazır: {a}+{b}',
        wishWait: '✨ Dilek: {a}+{b} • Bekle {cd}',
        wishLabel: '🌠 Dilek: {a} + {b}',
        tierDethrone: 'DEVİR',
        tierHeat: 'BASKI',
        tierRace: 'YARIŞ',
        playlistTitleCard: 'Ders {n} / {total}: {title}',
        playlistBadgePrefix: 'Ders {n}/{total}',
        playlistStepsSub: '{n} adım',
        playlistSkipLesson: 'Dersi atla',
    },
    id: {
        penaltyTokenCount: '{n} bidak',
        saveSavedTitle: 'BIDAK DISELAMATKAN!',
        saveSavedBody: '{victim} terlindungi perisai gratis. {attacker} tidak dapat giliran bonus!',
        gulPassedTitle: 'LEWATI',
        gulPassedBody: '{n} melewati giliran di kotak 52. Waktu habis juga otomatis lewati!',
        coloredWinTitle: 'MENANG JALUR BERWARNA!',
        coloredWinSub: '{n} • Semua 4 bidak di 51–56',
        coloredWinBody: 'Hanya pratinjau demo — tanpa layar menang, peringkat, atau data tersimpan.',
        fourthWinTitle: 'BIDAK KE-4 SELESAI!',
        fourthWinSub: 'Pilihan Gul atau Lewati dilewati',
        fourthWinBody: 'Bidak terakhir langsung finis (hanya pratinjau demo — tanpa simpan data).',
        gulAutoPassTitle: 'WAKTU HABIS: AUTO-LEWATI',
        gulAutoPassSub: 'Pengatur waktu mencapai 0 dtk',
        gulAutoPassBody: 'Waktu habis saat Gul atau Lewati terbuka; {n} otomatis lewat dan aman.',
        bonusTurnReady: '⭐ Giliran Bonus Siap',
        timerGreen: 'HIJAU',
        timerAmber: 'KUNING',
        timerRed: 'MERAH',
        noMoreWish: '✓ Harapan Habis',
        wishReady: '✨ Harapan Siap: {a}+{b}',
        wishWait: '✨ Harapan: {a}+{b} • Tunggu {cd}',
        wishLabel: '🌠 Harapan: {a} + {b}',
        tierDethrone: 'LENGSERKAN',
        tierHeat: 'PANAS',
        tierRace: 'BALAP',
        playlistTitleCard: 'Pelajaran {n} dari {total}: {title}',
        playlistBadgePrefix: 'Pelajaran {n}/{total}',
        playlistStepsSub: '{n} langkah',
        playlistSkipLesson: 'Lewati pelajaran',
    },
};

export const DEMO_NOTICE_TEXT_BATCH2B: Record<Batch2bLang, Record<string, DemoNoticeEntry>> = {
    it: {
        basics_capture_enemy: { captureNotice: '⚔️ Rosso ha catturato Verde! +1 turno bonus' },
        exit_need_six: { toastMessage: 'Tira un 6 per far uscire una pedina dalla base' },
        exit_unlimited_bonus: { toastMessage: 'Doppio 6! Tiro bonus assegnato (senza limiti)' },
        cap_roll_five: { captureNotice: '⚠️ Cattura disponibile! Obbligatorie: 1' },
        cap_land_and_return: { captureNotice: '⚔️ Rosso ha catturato Verde! +1 tiro bonus' },
        cap_bonus_roll: { toastMessage: 'Tiro bonus sbloccato dalla cattura!' },
        poora_single_blocked: { toastMessage: 'Vicino al traguardo non puoi bloccare il 2° dado' },
        poora_combined_sprint: { toastMessage: 'Scatto combinato: 4 + 2 = 6 sul percorso colorato!' },
        poora_spend_both: { toastMessage: 'Entrambi usati: 3 su 55 + 2 nel Centro!' },
        safe_shared_landing: { toastMessage: 'Stella sicura condivisa — entrambe protette!' },
        safe_hostile_start: { toastMessage: 'Le 4 caselle Partenza sono sicure per tutti' },
        stack_one_token: { captureNotice: '⚔️ 1 vs 1: pedina isolata catturata subito!' },
        stack_two_pair_attack: { captureNotice: '⚔️ 2 vs 2! Coppia spezzata (+1 turno bonus)' },
        stack_three_odd_one_out: { captureNotice: '⚔️ Pila da 3: 1 attaccante prende solo la 3ª!' },
        stack_four_safe_vs_three: { toastMessage: 'Pila da 4 (2 coppie): nemmeno 3 catturano — servono 4!' },
        stack_four_need_four: { captureNotice: '⚔️ 4 vs 4! Intera pila rimandata alla base (+1 bonus)' },
        aband_split_move: { toastMessage: 'Spostare 1 compagna lascia l’altra scoperta!' },
        aband_how_to_stay_safe: { toastMessage: 'Uscite insieme da 15 — entrambe al sicuro!' },
        quota_roll_obligations: { captureNotice: '⚠️ Catture obbligatorie: 2' },
        quota_two_captures_needed: { captureNotice: '⚠️ Catture obbligatorie: 2' },
        quota_skip_warning: { captureNotice: '⚠️ Catture obbligatorie: 2' },
        quota_double_capture_win: { captureNotice: '⚔️ 2/2 catture fatte! +1 turno bonus' },
        save_free_used: { toastMessage: '🛡️ Salvata! 1 / 2 scudi gratis — niente bonus a Verde.' },
        save_no_bonus_turn: { toastMessage: 'Verde usa l’ultimo 1 — nessun turno bonus!' },
        gul_pass_result: { toastMessage: '🛑 Passato! Rosso resta su 52 (scadenza passa).' },
        gul_final_no_prompt_win: { toastMessage: '🏁 4ª pedina al traguardo — niente Gul! (demo)' },
        wish_pill_locked: { toastMessage: '✓ Desideri esauriti — 1x per partita (demo).' },
        rivalry_dethrone_tier: {
            rivalryBanner: {
                title: 'BERSAGLIO AGGANCIATO • ROSSO (88%)',
                message: 'Rosso è all’88%! Ferma il leader prima che vinca!',
            },
        },
        rivalry_leader_hit: {
            rivalryBanner: {
                title: 'LEADER DETRONIZZATO • VERDE HA COLPITO ROSSO',
                message: 'Verde ha rimandato il leader alla base!',
            },
        },
        rivalry_grudge_payback: {
            rivalryBanner: {
                title: 'RIVINCITA! • ROSSO CONTRO VERDE',
                message: 'Rosso si è vendicato con una cattura!',
            },
        },
    },
    tr: {
        basics_capture_enemy: { captureNotice: '⚔️ Kırmızı Yeşili yedi! +1 ek sıra' },
        exit_need_six: { toastMessage: 'Taşı üsten çıkarmak için 6 atın' },
        exit_unlimited_bonus: { toastMessage: 'Çift 6! Ek atış verildi (sınırsız)' },
        cap_roll_five: { captureNotice: '⚠️ Yeme mevcut! Zorunlu: 1' },
        cap_land_and_return: { captureNotice: '⚔️ Kırmızı Yeşili yedi! +1 ek atış' },
        cap_bonus_roll: { toastMessage: 'Yeme ile ek atış açıldı!' },
        poora_single_blocked: { toastMessage: 'Evin yakınında 2. zarı kilitleyen tek hamle yasak' },
        poora_combined_sprint: { toastMessage: 'Birleşik hamle: 4 + 2 = 6 renkli yola indi!' },
        poora_spend_both: { toastMessage: 'İki zar da bitti: 3 ile 55 + 2 ile Merkez!' },
        safe_shared_landing: { toastMessage: 'Ortak güvenli yıldız — iki taş da korundu!' },
        safe_hostile_start: { toastMessage: '4 renkli başlangıç karesi herkes için güvenli' },
        stack_one_token: { captureNotice: '⚔️ 1’e 1: yalnız kalan taş anında yenir!' },
        stack_two_pair_attack: { captureNotice: '⚔️ 2’ye 2! Çift kırıldı (+1 ek sıra)' },
        stack_three_odd_one_out: { captureNotice: '⚔️ 3’lü yığın: 1 saldırgan sadece 3. taşı yer!' },
        stack_four_safe_vs_three: { toastMessage: '4’lü yığın (2 çift): 3 saldırgan bile yiyemez — 4 şart!' },
        stack_four_need_four: { captureNotice: '⚔️ 4’e 4! Tüm yığın üsse gönderildi (+1 ek)' },
        aband_split_move: { toastMessage: '1 eşi taşımak diğer taşı korumasız bırakır!' },
        aband_how_to_stay_safe: { toastMessage: 'İki eş 15’ten birlikte çıktı — ikisi de güvende!' },
        quota_roll_obligations: { captureNotice: '⚠️ Zorunlu yeme mevcut: 2' },
        quota_two_captures_needed: { captureNotice: '⚠️ Zorunlu yeme mevcut: 2' },
        quota_skip_warning: { captureNotice: '⚠️ Zorunlu yeme mevcut: 2' },
        quota_double_capture_win: { captureNotice: '⚔️ 2/2 yeme tamamlandı! +1 ek sıra' },
        save_free_used: { toastMessage: '🛡️ Kurtarıldı! 1 / 2 kalkan kaldı — Yeşile ek yok.' },
        save_no_bonus_turn: { toastMessage: 'Yeşil kalan 1’i oynadı — ek sıra kazanmadı!' },
        gul_pass_result: { toastMessage: '🛑 Pas! Kırmızı 52’de kaldı (süre dolsa da pas).' },
        gul_final_no_prompt_win: { toastMessage: '🏁 4. taş bitti — Gul sorusu yok! (demo)' },
        wish_pill_locked: { toastMessage: '✓ Dilek hakkı bitti — maçlık 1 hak kullanıldı.' },
        rivalry_dethrone_tier: {
            rivalryBanner: {
                title: 'HEDEF KİLİTLENDİ • KIRMIZI (88%)',
                message: 'Kırmızı 88% oldu! Kazanmadan lideri durdurun!',
            },
        },
        rivalry_leader_hit: {
            rivalryBanner: {
                title: 'LİDER DEVİRLDİ • YEŞİL, KIRMIZI TAŞINI YEDİ',
                message: 'Yeşil lideri üsse geri gönderdi!',
            },
        },
        rivalry_grudge_payback: {
            rivalryBanner: {
                title: 'İNTİKAM! • KIRMIZI VS YEŞİL',
                message: 'Kırmızı rövanş yeme hamlesiyle karşılık verdi!',
            },
        },
    },
    id: {
        basics_capture_enemy: { captureNotice: '⚔️ Merah memakan Hijau! +1 giliran bonus' },
        exit_need_six: { toastMessage: 'Lempar 6 untuk mengeluarkan bidak dari markas' },
        exit_unlimited_bonus: { toastMessage: 'Doble 6! Lemparan bonus tanpa batas' },
        cap_roll_five: { captureNotice: '⚠️ Tangkapan tersedia! Wajib: 1' },
        cap_land_and_return: { captureNotice: '⚔️ Merah memakan Hijau! +1 lemparan bonus' },
        cap_bonus_roll: { toastMessage: 'Lemparan bonus terbuka dari tangkapan!' },
        poora_single_blocked: { toastMessage: 'Dekat garis finis, 1 dadu dilarang jika mengunci dadu ke-2' },
        poora_combined_sprint: { toastMessage: 'Lari gabungan: 4 + 2 = 6 tepat di jalur warna!' },
        poora_spend_both: { toastMessage: 'Kedua dadu terpakai: 3 ke 55 + 2 ke Pusat!' },
        safe_shared_landing: { toastMessage: 'Bintang aman bersama — keduanya terlindungi!' },
        safe_hostile_start: { toastMessage: '4 kotak Mulai aman untuk semua pemain' },
        stack_one_token: { captureNotice: '⚔️ 1 vs 1: bidak sendirian langsung tertangkap!' },
        stack_two_pair_attack: { captureNotice: '⚔️ 2 vs 2! Pasangan pecah (+1 giliran bonus)' },
        stack_three_odd_one_out: { captureNotice: '⚔️ Tumpukan 3: 1 penyerang hanya makan yang ke-3!' },
        stack_four_safe_vs_three: { toastMessage: 'Tumpukan 4 (2 pasang): 3 penyerang gagal — butuh 4!' },
        stack_four_need_four: { captureNotice: '⚔️ 4 vs 4! Seluruh tumpukan kembali ke markas (+1 bonus)' },
        aband_split_move: { toastMessage: 'Memindah 1 rekan membuat yang lain terbuka!' },
        aband_how_to_stay_safe: { toastMessage: 'Keduanya keluar bersama dari 15 — tetap aman!' },
        quota_roll_obligations: { captureNotice: '⚠️ Tangkapan wajib tersedia: 2' },
        quota_two_captures_needed: { captureNotice: '⚠️ Tangkapan wajib tersedia: 2' },
        quota_skip_warning: { captureNotice: '⚠️ Tangkapan wajib tersedia: 2' },
        quota_double_capture_win: { captureNotice: '⚔️ 2/2 tangkapan selesai! +1 giliran bonus' },
        save_free_used: { toastMessage: '🛡️ Selamat! Sisa 1 / 2 perisai — tanpa bonus Hijau.' },
        save_no_bonus_turn: { toastMessage: 'Hijau memakai sisa 1 — tidak dapat giliran bonus!' },
        gul_pass_result: { toastMessage: '🛑 Lewat! Merah tetap di 52 (waktu habis juga lewat).' },
        gul_final_no_prompt_win: { toastMessage: '🏁 Bidak ke-4 selesai — tanpa Gul! (pratinjau)' },
        wish_pill_locked: { toastMessage: '✓ Harapan habis — batas 1x per laga (pratinjau).' },
        rivalry_dethrone_tier: {
            rivalryBanner: {
                title: 'TARGET TERKUNCI • MERAH (88%)',
                message: 'Merah sudah 88%! Hentikan pemimpin sebelum menang!',
            },
        },
        rivalry_leader_hit: {
            rivalryBanner: {
                title: 'PEMIMPIN DILENGSERKAN • HIJAU HANTAM MERAH',
                message: 'Hijau memukul pemimpin kembali ke markas!',
            },
        },
        rivalry_grudge_payback: {
            rivalryBanner: {
                title: 'BALASAN! • MERAH VS HIJAU',
                message: 'Merah membalas dendam dengan tangkapan balik!',
            },
        },
    },
};

export const DEMO_LESSON_TEXT_BATCH2B: Record<Batch2bLang, Partial<Record<ActiveDemoLessonId, DemoLessonStepDict>>> = {
    it: {
        howto_basics: {
            basics_base_yard: {
                title: 'La Tua Base',
                text: 'Ogni giocatore parte con 4 pedine in base. Tira un 6 per uscire.',
            },
            basics_roll_six: {
                title: 'Lancia Due Dadi',
                text: 'Lancia entrambi i dadi. Rosso fa 6 e 3 e sblocca una pedina.',
            },
            basics_exit_base: {
                title: 'Esci sulla Partenza',
                text: 'Usa il 6 per andare sulla tua Partenza colorata — casella sicura.',
            },
            basics_capture_enemy: {
                title: 'Cattura e Turno Bonus',
                text: 'Usa il 3 su Verde: torna in base e ottieni +1 turno bonus!',
            },
            basics_safe_star: {
                title: 'Stelle Sicure',
                text: 'Le Stelle proteggono ogni pedina sopra. Non puoi essere catturato lì.',
            },
            basics_home_stretch: {
                title: 'Percorso Finale',
                text: 'Dopo il giro esterno entra nel percorso colorato — sempre sicuro.',
            },
            basics_center_home: {
                title: 'Centro e Vittoria',
                text: 'Porta le 4 pedine sul percorso colorato o al Centro (56) per vincere!',
            },
        },
        rule_exit_double6: {
            exit_need_six: {
                title: 'Serve un 6 per Uscire',
                text: 'Uscito 4 e 2, nessun 6. Le pedine in base escono solo con un 6.',
            },
            exit_single_six: {
                title: 'Un 6 Libera Una Pedina',
                text: 'Un 6 porta 1 pedina in Partenza, poi usa il 3. Nessun tiro bonus.',
            },
            exit_roll_double6: {
                title: 'Doppio 6!',
                text: 'Il Doppio 6 fa uscire due pedine insieme e dà un turno bonus.',
            },
            exit_deploy_two: {
                title: 'Porta Fuori Due Pedine',
                text: 'I due 6 portano altre due pedine di Rosso sulla Partenza insieme.',
            },
            exit_unlimited_bonus: {
                title: 'Doppio 6 Illimitato',
                text: 'Ogni Doppio 6 dà un altro tiro bonus — nessun limite di 3 di fila!',
            },
        },
        rule_capture_bonus: {
            cap_safe_vs_open: {
                title: 'Stelle vs Caselle Aperte',
                text: 'Giallo è sicuro sulla Stella (8), mentre Verde è esposto sulla 9.',
            },
            cap_roll_five: {
                title: 'Cattura Obbligatoria',
                text: 'Rosso tira 5 e 2. Verde è a 5 passi su casella aperta: cattura!',
            },
            cap_land_and_return: {
                title: 'Cattura e Ritorno',
                text: 'Rosso usa il 5 su Verde, lo manda in base e guadagna un turno bonus.',
            },
            cap_bonus_roll: {
                title: 'Resto e Tiro Bonus',
                text: 'Dopo aver speso il 2, Rosso fa subito il tiro bonus sbloccato!',
            },
        },
        rule_poora_total: {
            poora_roll_4_2: {
                title: 'Regola del Totale',
                text: 'A 7 passi dal Centro escono 4 e 2. Giocali entrambi se è possibile.',
            },
            poora_single_blocked: {
                title: 'Non Bloccare il 2° Dado',
                text: 'Usare solo 4 (su 53) blocca il 2; usare solo 2 (su 51) blocca il 4!',
            },
            poora_combined_sprint: {
                title: 'Usa la Somma (4 + 2 = 6)',
                text: 'Doppio tocco per scattare di 6 su 55 spendendo entrambi i dadi.',
            },
            poora_pair_order: {
                title: 'Due Pedine e Ordine',
                text: 'Pedine su 52 e 54 con 3 e 2. Solo un ordine usa entrambi i dadi.',
            },
            poora_spend_both: {
                title: 'Spendi Tutti i Dadi',
                text: 'Pedina 1 fa 3 fino a 55, pedina 2 fa 2 al Centro (56). Zero sprechi!',
            },
        },
        rule_safe_squares: {
            safe_start_squares: {
                title: 'Partenze Colorate',
                text: 'Ogni Partenza colorata è sicura — nessuna cattura è permessa lì.',
            },
            safe_star_squares: {
                title: 'Stelle Sicure (★)',
                text: 'Le 4 Stelle proteggono ogni pedina ferma sopra, alleata o nemica.',
            },
            safe_shared_landing: {
                title: 'Insieme Senza Cattura',
                text: 'Rosso fa 4 sulla Stella accanto a Verde. Condividono in pace.',
            },
            safe_hostile_start: {
                title: 'Partenza Rivale Sicura',
                text: 'Rosso va sulla Partenza di Verde! Ogni Partenza protegge tutti.',
            },
            safe_home_stretch: {
                title: 'Percorso Finale Colorato',
                text: 'Nel tuo percorso finale (51–56) i rivali non entrano — 100% sicuro.',
            },
        },
        rule_pairs_stacks: {
            stack_one_token: {
                title: '1 Pedina: Esposta',
                text: 'Una pedina sola non ha scudo. 1 rivale la cattura subito.',
            },
            stack_two_pair_shield: {
                title: '2 Pedine: Coppia Protetta',
                text: '2 pedine uguali fanno coppia. Un attaccante (1 vs 2) non la rompe.',
            },
            stack_two_pair_attack: {
                title: '2 vs 2: Spezza Coppia',
                text: 'La 1ª di Rosso aspetta, la 2ª arriva — 2 vs 2 catturano entrambe!',
            },
            stack_three_odd_one_out: {
                title: '3 Pedine: Solo la 3ª',
                text: '2 restano protette in coppia, 1 rivale prende solo la 3ª esposta!',
            },
            stack_four_safe_vs_three: {
                title: '4 Pedine: Doppio Scudo',
                text: '2 coppie piene. Nemmeno 3 attaccanti (3 vs 4) catturano pedine.',
            },
            stack_four_need_four: {
                title: '4 vs 4: Cattura Totale',
                text: 'La 4ª pedina rompe entrambe le coppie — tutte e 4 tornano in base!',
            },
        },
        rule_abandoned_pair: {
            aband_contested_pair: {
                title: 'Coppia Sotto un Rivale',
                text: 'Rosso tiene una coppia su 15 con Verde. Insieme restano protette.',
            },
            aband_split_move: {
                title: 'Lasciare Una Compagna',
                text: 'Rosso usa 4 e 2 per scappare con una. L’altra perde lo scudo.',
            },
            aband_turn_end_forfeit: {
                title: 'Abbandono a Fine Turno',
                text: 'La pedina rimasta sola sotto un rivale torna in base (no bonus).',
            },
            aband_how_to_stay_safe: {
                title: 'Come Restare Sicuri',
                text: 'Sposta entrambe insieme (es. 4 e 4) o cattura prima di dividere.',
            },
        },
        rule_capture_quota_penalty: {
            quota_roll_obligations: {
                title: 'Quota Catture Obbligate',
                text: 'Ogni cattura legale conta. Rosso ne ha 2 obbligatorie su 5 e 2!',
            },
            quota_two_captures_needed: {
                title: 'Tutte Sono Tracciate',
                text: 'Entrambe (5 e 2) minacciano Verde. Saltarne una porta penalità.',
            },
            quota_skip_warning: {
                title: 'Avviso Cattura Mancata',
                text: 'Saltare apre l’avviso: torna a catturare o continua a tuo rischio.',
            },
            quota_continue_miss: {
                title: 'Ignorare la Quota',
                text: 'Se premi Continua e chiudi il turno, la mossa saltata termina prima.',
            },
            quota_penalty_popup: {
                title: 'Penalità Verso la Base',
                text: 'A fine turno ogni pedina colpevole lampeggia e torna in base!',
            },
            quota_double_capture_win: {
                title: 'Cattura per il Bonus',
                text: 'Completa tutte le catture: zero penalità e +1 turno bonus!',
            },
        },
        rule_save_your_token: {
            save_incoming_attack: {
                title: 'Attacco su Rosso',
                text: 'Verde tira 3 e 1 dietro Rosso. In locale/IA puoi usare lo scudo!',
            },
            save_popup_frozen: {
                title: 'Salva Pedina (12s)',
                text: 'Mostra 2 / 2 scudi e 12s (fermi qui). Tocca Salva gratis.',
            },
            save_free_used: {
                title: 'Salvata Gratis!',
                text: 'Resta 1 / 2 scudo. Cattura bloccata, nessun turno bonus a Verde!',
            },
            save_no_bonus_turn: {
                title: 'Niente Turno Bonus',
                text: 'Verde usa l’ultimo 1 e passa la mano. Rosso resta salvo su 42.',
            },
        },
        rule_gul_or_pass: {
            gul_lone_runner: {
                title: 'Unica Pedina Attiva',
                text: 'Rosso ha 1 pedina su 52 e 3 in base. Con 3 e 1 arriva al Centro (56).',
            },
            gul_prompt_open: {
                title: 'Avviso Gul o Passa?',
                text: 'Prima del Centro scegli: GUL (+1 turno) o PASSA sul percorso.',
            },
            gul_pass_result: {
                title: 'Passa e Auto-Passa',
                text: 'PASSA resta su 52 e usa i dadi. Se il timer scade, passa da solo!',
            },
            gul_final_token_seed: {
                title: '4ª e Ultima Pedina',
                text: '3 pedine sono già al Centro, 1 su 52 con 3 e 1 — vittoria vicina!',
            },
            gul_final_no_prompt_win: {
                title: 'L’Ultima Salta l’Avviso',
                text: 'La 4ª vince subito senza chiedere Gul o Passa! (solo demo)',
            },
        },
        rule_lucky7_and_wish: {
            lucky7_eligible: {
                title: 'Quando Parte il 7',
                text: 'Senza pedine in pista e con base piena, somma 7 diventa Doppio 6!',
            },
            lucky7_convert_popup: {
                title: '4 + 3 Diventa 6 + 6!',
                text: 'Rosso tira 4 e 3 (somma 7). I dadi salgono subito a Doppio 6!',
            },
            wish_pill_cooldown: {
                title: 'Desiderio: Attesa di 4',
                text: 'Scegli qualsiasi coppia tranne 6+6. Cambiare avvia attesa di 4 tiri.',
            },
            wish_pill_ready: {
                title: 'Desiderio Pronto (1x)',
                text: 'Dopo 4 tiri è pronto — qui solo anteprima senza spot o costi.',
            },
            wish_pill_locked: {
                title: 'Bloccato: Esaurito',
                text: 'Una volta usato nella partita, il Desiderio si blocca fino al prossimo.',
            },
        },
        rule_colored_path_win: {
            colwin_almost_there: {
                title: 'Vittoria sul Percorso',
                text: 'Non serve arrivare tutte su 56 — tutte e 4 su 51–56 vincono subito!',
            },
            colwin_enter_colored_path: {
                title: '4ª Pedina nel Percorso',
                text: 'Rosso unisce 2 e 3 da 49 a 54. Ora tutte sono su 54, 52, 56, 56!',
            },
            colwin_instant_demo_win: {
                title: 'Festa di Anteprima',
                text: 'Tutte oltre 51: Rosso vince subito! Nessuna modifica alla classifica.',
            },
        },
        rule_rivalry: {
            rivalry_heat_tier: {
                title: 'Tensione Leader (58%+)',
                text: 'Al 58%+ (o 35%+ con +15%), parte la tensione e tutti inseguono!',
            },
            rivalry_dethrone_tier: {
                title: 'Detronizza (78%+)',
                text: 'Al 78%+ (o 55%+ con +22%), BERSAGLIO chiama tutti contro il leader!',
            },
            rivalry_leader_hit: {
                title: 'Colpo al Leader',
                text: 'Verde cattura Rosso e lancia il banner LEADER DETRONIZZATO!',
            },
            rivalry_grudge_payback: {
                title: 'Rivincita della Rixa',
                text: 'Chi subisce cattura serba rancore. Ricatturare attiva RIVINCITA!',
            },
        },
        rule_turn_timer: {
            timer_colors_calm: {
                title: 'Anello Timer: Verde',
                text: 'Con timer (60s/90s/120s), molto tempo resta verde (senza blocchi).',
            },
            timer_warning_critical: {
                title: 'Ambra e Rosso Lampegg.',
                text: 'Sotto 25s ambra; sotto 10s lampeggia rosso. In demo nulla si ferma.',
            },
            timer_gul_autopass: {
                title: 'Auto-Passa su Gul',
                text: 'Se il tempo scade su Gul o Passa, il gioco sceglie PASSA da solo.',
            },
        },
    },
    tr: {
        howto_basics: {
            basics_base_yard: {
                title: 'Kendi Üssün',
                text: 'Her oyuncu köşe üssünde 4 taşla başlar. Çıkmak için 6 at.',
            },
            basics_roll_six: {
                title: 'İki Zar At',
                text: 'Sıranda iki zarı at. Kırmızı 6 ve 3 atarak bir taşı açtı.',
            },
            basics_exit_base: {
                title: 'Başlangıca Çık',
                text: '6 ile taşını renkli başlangıç karesine koy — güvenli karedir.',
            },
            basics_capture_enemy: {
                title: 'Yeme ve Ek Sıra',
                text: '3 ile Yeşili ye: üsse döner ve +1 ek sıra kazanırsın!',
            },
            basics_safe_star: {
                title: 'Güvenli Yıldız Kareler',
                text: 'Yıldız kareler üstündeki tüm taşları korur. Orada yenmezsin.',
            },
            basics_home_stretch: {
                title: 'Renkli Ev Yolu',
                text: 'Turu bitirince renkli yoluna gir — rakipler oraya giremez.',
            },
            basics_center_home: {
                title: 'Merkez Ev ve Zafer',
                text: '4 taşını renkli yola ya da Merkeze (56) ulaştırarak kazan!',
            },
        },
        rule_exit_double6: {
            exit_need_six: {
                title: 'Çıkmak İçin 6 Gerek',
                text: '6 gelmedi (4 ve 2). En az bir 6 olmadan taşlar üsten çıkamaz.',
            },
            exit_single_six: {
                title: 'Tek 6 Bir Taş Çıkarır',
                text: 'Tek 6 bir taşı başlangıca çıkarır, sonra 3 oynanır. Ek atış vermez.',
            },
            exit_roll_double6: {
                title: 'Çift 6 Atıldı!',
                text: 'Çift 6 ile iki taşı birden çıkarır ve garantili ek sıra alırsın.',
            },
            exit_deploy_two: {
                title: 'İki Taş Birden Çıkar',
                text: 'İki 6 birlikte iki Kırmızı taşı daha başlangıç karesine getirir.',
            },
            exit_unlimited_bonus: {
                title: 'Sınırsız Çift 6',
                text: 'Her çift 6 yeniden ek atış verir — üst üste 3 sınırı yoktur!',
            },
        },
        rule_capture_bonus: {
            cap_safe_vs_open: {
                title: 'Yıldız vs Açık Kare',
                text: 'Sarı yıldızda (8) güvende, Yeşil ise 9 karesinde açıkta duruyor.',
            },
            cap_roll_five: {
                title: 'Zorunlu Yeme Atışı',
                text: 'Kırmızı 5 ve 2 attı. Yeşil 5 adım ötede açıkta — yemek zorunlu!',
            },
            cap_land_and_return: {
                title: 'Ye ve Üsse Gönder',
                text: 'Kırmızı 5 ile Yeşili yer, üsse yollar ve ek sıra kazanır.',
            },
            cap_bonus_roll: {
                title: 'Kalan Zar ve Ek Atış',
                text: 'Kalan 2 oynandıktan sonra Kırmızı açılan ek atışı hemen yapar!',
            },
        },
        rule_poora_total: {
            poora_roll_4_2: {
                title: 'Tam Toplam Kuralı',
                text: 'Merkeze 7 adım kala 4 ve 2 geldi. Yol varsa iki zar da oynanmalı.',
            },
            poora_single_blocked: {
                title: 'Zarı Boşa Çıkarma Yasak',
                text: 'Sadece 4 (53’e) 2’yi kilitler; sadece 2 (51’e) 4’ü kilitler!',
            },
            poora_combined_sprint: {
                title: 'Toplam Hamle (4 + 2 = 6)',
                text: 'Çift dokunarak 6 adım birden 55’e ilerle ve iki zarı da kullan.',
            },
            poora_pair_order: {
                title: 'İki Taş ve Sıralama',
                text: 'Taşlar 52 ve 54’te, zarlar 3 ve 2. Sadece tek sıra ikisini harcar.',
            },
            poora_spend_both: {
                title: 'İki Zarı Birlikte Harca',
                text: '1. taş 3 ile 55’e, 2. taş 2 ile Merkeze (56) gider. Sıfır kayıp!',
            },
        },
        rule_safe_squares: {
            safe_start_squares: {
                title: 'Renkli Başlangıçlar',
                text: 'Her oyuncunun renkli başlangıç karesi güvenlidir — orada yenmez.',
            },
            safe_star_squares: {
                title: 'Güvenli Yıldızlar (★)',
                text: 'Yoldaki 4 yıldız kare, dost veya rakip her taşı korumaya alır.',
            },
            safe_shared_landing: {
                title: 'Yemeden Paylaşma',
                text: 'Kırmızı 4 ile Yeşilin yıldızına iner. İkisi de güvenle paylaşır.',
            },
            safe_hostile_start: {
                title: 'Rakip Başlangıç Güvenli',
                text: 'Kırmızı Yeşilin başlangıcına indi! Her başlangıç herkesi korur.',
            },
            safe_home_stretch: {
                title: 'Renkli Ev Yolu',
                text: 'Kendi renkli yolunda (51–56) rakipler giremez — %100 güvendesin.',
            },
        },
        rule_pairs_stacks: {
            stack_one_token: {
                title: '1 Taş: Açık Hedef',
                text: 'Açık karedeki tek taş korumasızdır. 1 rakip onu anında yer.',
            },
            stack_two_pair_shield: {
                title: '2 Taş: Korumalı Çift',
                text: 'Aynı renkte 2 taş çift olur. Tek saldırgan (1’e 2) kıramaz.',
            },
            stack_two_pair_attack: {
                title: '2’ye 2: Çifti Kırmak',
                text: 'İlk taş çiftte bekler, ikinci gelir — 2’ye 2 iki Yeşili de yer!',
            },
            stack_three_odd_one_out: {
                title: '3 Taş: Yalnız 3. Açık',
                text: '2 taş çift kalıp korunur, 1 saldırgan sadece 3. taşı yiyebilir!',
            },
            stack_four_safe_vs_three: {
                title: '4 Taş: Çift Kalkan',
                text: '2 tam çift oluşturur. 3 saldırgan bile (3’e 4) taş yiyemez.',
            },
            stack_four_need_four: {
                title: '4’e 4: Tam Yığın Yeme',
                text: '4. saldırgan iki çifti de kırar — 4 rakip de üsse gönderilir!',
            },
        },
        rule_abandoned_pair: {
            aband_contested_pair: {
                title: 'Rakip Altında Çift',
                text: 'Kırmızı 15’te Yeşil ile çift tutuyor. Birlikte kaldıkça güvendeler.',
            },
            aband_split_move: {
                title: 'Eşini Yalnız Bırakma',
                text: 'Kırmızı 4 ve 2 ile birini kaçırdı. Geride kalan kalkanını kaybetti.',
            },
            aband_turn_end_forfeit: {
                title: 'Sıra Sonu Geri Dönüş',
                text: 'Rakip altında yalnız kalan taş üsse döner (rakibe ek sıra yok).',
            },
            aband_how_to_stay_safe: {
                title: 'Terkten Nasıl Kaçınılır',
                text: 'İki eşi birlikte taşı (ör. 4 ve 4) ya da önce rakibi yiyerek aç.',
            },
        },
        rule_capture_quota_penalty: {
            quota_roll_obligations: {
                title: 'Zorunlu Yeme Kotası',
                text: 'Her yasal yeme kotaya eklenir. Kırmızı için 5 ve 2’de 2 yeme var!',
            },
            quota_two_captures_needed: {
                title: 'Tüm Adaylar Takip Edilir',
                text: 'İkisi de (5 ve 2) Yeşili tehdit ediyor. Kaçırmak ceza getirir.',
            },
            quota_skip_warning: {
                title: 'Kaçırılan Yeme Uyarısı',
                text: 'Atlamak uyarı açar: geri dönüp ye ya da risk alıp devam et.',
            },
            quota_continue_miss: {
                title: 'Kotayı Görmezden Gelme',
                text: 'Devam Et deyip sırayı bitirince atlanan hamle önce tamamlanır.',
            },
            quota_penalty_popup: {
                title: 'Cezayla Üsse Dönüş',
                text: 'Sıra sonunda kuralı ihlal eden taşlar yanıp sönüp üsse gönderilir!',
            },
            quota_double_capture_win: {
                title: 'Ye ve Ek Sıra Kazan',
                text: 'Tüm zorunlu yemeleri yapınca ceza olmaz ve ek sıra kazanırsın!',
            },
        },
        rule_save_your_token: {
            save_incoming_attack: {
                title: 'Kırmızıya Saldırı Geliyor',
                text: 'Yeşil 3 ve 1 attı. Yerel/YZ maçlarında kalkanla taşını koru!',
            },
            save_popup_frozen: {
                title: 'Taşını Kurtar (12 sn)',
                text: 'Pencere 2 / 2 kalkan ve 12 sn gösterir. Ücretsiz kurtarmaya bas.',
            },
            save_free_used: {
                title: 'Ücretsiz Kalkanla Korundu!',
                text: '1 / 2 kalkan kaldı. Yeme engellendi, Yeşile ek sıra yok!',
            },
            save_no_bonus_turn: {
                title: 'Saldırgana Ek Sıra Yok',
                text: 'Yeşil kalan 1’i oynayıp bırakır. Kırmızı 42’de güvende kalır.',
            },
        },
        rule_gul_or_pass: {
            gul_lone_runner: {
                title: 'Tek Aktif Taş',
                text: 'Kırmızının 1 taşı 52’de, 3’ü üste. 3 ve 1 ile Merkeze (56) ulaşır.',
            },
            gul_prompt_open: {
                title: 'Gul mu Pas mı?',
                text: 'Merkezden önce sorulur: GUL (+1 ek sıra) veya yolda kalmak için PAS.',
            },
            gul_pass_result: {
                title: 'Pas ve Otomatik Pas',
                text: 'PAS seçince 52’de kalır ve zarlar biter. Süre dolsa da pas olur!',
            },
            gul_final_token_seed: {
                title: '4. ve Son Kazanan Taş',
                text: '3 taş zaten Merkezde, 1’i 52’de (3 ve 1 ile) — galibiyet hamlesi!',
            },
            gul_final_no_prompt_win: {
                title: 'Son Taş Soruyu Atlar',
                text: '4. taş Gul mu Pas mı sormadan kazanır! (yalnızca demo önizleme)',
            },
        },
        rule_lucky7_and_wish: {
            lucky7_eligible: {
                title: 'Şanslı Yedi Şartı',
                text: 'Açık yolda taş yok ve üste en az 1 varsa toplam 7, Çift 6 olur!',
            },
            lucky7_convert_popup: {
                title: '4 + 3 şimdi 6 + 6!',
                text: 'Kırmızı 4 ve 3 (toplam 7) attı. Zarlar anında Çift 6’ya yükseldi!',
            },
            wish_pill_cooldown: {
                title: 'Dilek: 4 Atış Bekleme',
                text: '6+6 hariç istediğin ikiliyi seç. Değişiklik 4 atış bekletir.',
            },
            wish_pill_ready: {
                title: 'Dilek Hazır (1 hak)',
                text: '4 atış sonrası açılır — burada reklam veya kayıt olmadan önizleme.',
            },
            wish_pill_locked: {
                title: 'Kilitli: Dilek Bitti',
                text: 'Maçta kullanıldığında Dilek yeni oyuna kadar kilitli kalır.',
            },
        },
        rule_colored_path_win: {
            colwin_almost_there: {
                title: 'Renkli Yol Zaferi',
                text: 'Hepsi 56’da olmak zorunda değil — 4 taş da 51–56’daysa kazanırsın!',
            },
            colwin_enter_colored_path: {
                title: '4. Taş Yola Girdi',
                text: 'Kırmızı 2+3 ile 49’dan 54’e çıktı. Hepsi yolda: 54, 52, 56, 56!',
            },
            colwin_instant_demo_win: {
                title: 'Anında Demo Kutlaması',
                text: '4 taş da 51+ oldu, Kırmızı kazandı! Kayıt veya sıralama değişmez.',
            },
        },
        rule_rivalry: {
            rivalry_heat_tier: {
                title: 'Baskı Seviyesi (58%+)',
                text: '58%+ (veya 35%+ ve +15% fark) olunca rakipler hızla takibe geçer!',
            },
            rivalry_dethrone_tier: {
                title: 'Lideri Devir (78%+)',
                text: '78%+ (veya 55%+ ve +22%) olunca HEDEF KİLİTLENDİ tüm rakipleri uyarır!',
            },
            rivalry_leader_hit: {
                title: 'Lider Vuruldu',
                text: 'Yeşil lider Kırmızıyı yer ve LİDER DEVİRLDİ afişi açılır!',
            },
            rivalry_grudge_payback: {
                title: 'İntikam Hamlesi',
                text: 'Yenen oyuncu kin tutar. Karşı yeme yaparsa İNTİKAM afişi çıkar!',
            },
        },
        rule_turn_timer: {
            timer_colors_calm: {
                title: 'Sayaç Halkası: Yeşil',
                text: 'Süre (60s/90s/120s) varken bol zaman yeşil görünür (kilitlenmez).',
            },
            timer_warning_critical: {
                title: 'Sarı ve Yanıp Sönen Kırmızı',
                text: '25 sn altı sarı, 10 sn altı kırmızı yanar. Demoda adım bitmez.',
            },
            timer_gul_autopass: {
                title: 'Gul Süresinde Otomatik Pas',
                text: 'Gul mu Pas mı açıkken süre biterse oyun otomatik PAS seçer.',
            },
        },
    },
    id: {
        howto_basics: {
            basics_base_yard: {
                title: 'Markasmu',
                text: 'Tiap pemain mulai dengan 4 bidak di markas. Lempar 6 untuk keluar.',
            },
            basics_roll_six: {
                title: 'Lempar Dua Dadu',
                text: 'Lempar kedua dadu. Merah dapat 6 dan 3 untuk membuka satu bidak.',
            },
            basics_exit_base: {
                title: 'Keluar ke Kotak Mulai',
                text: 'Pakai 6 untuk maju ke kotak Mulai berwarna — itu kotak aman.',
            },
            basics_capture_enemy: {
                title: 'Tangkap & Giliran Bonus',
                text: 'Pakai 3 ke Hijau: kembali ke markas dan dapat +1 giliran bonus!',
            },
            basics_safe_star: {
                title: 'Kotak Bintang Aman',
                text: 'Kotak bintang melindungi semua bidak. Lawan tidak bisa menangkap.',
            },
            basics_home_stretch: {
                title: 'Jalur Akhir Berwarna',
                text: 'Setelah keliling, masuk jalur warna — aman dari semua lawan.',
            },
            basics_center_home: {
                title: 'Pusat & Menang',
                text: 'Bawa semua 4 bidak ke jalur warna atau Pusat (56) untuk menang!',
            },
        },
        rule_exit_double6: {
            exit_need_six: {
                title: 'Butuh 6 untuk Keluar',
                text: 'Tidak ada angka 6 (4 dan 2). Bidak markas perlu minimal satu 6.',
            },
            exit_single_six: {
                title: 'Satu 6 Keluar Satu',
                text: 'Satu 6 membawa 1 bidak ke Mulai lalu pakai 3. Tanpa bonus lempar.',
            },
            exit_roll_double6: {
                title: 'Lemparan Doble 6!',
                text: 'Doble 6 mengeluarkan dua bidak sekaligus dan memberi giliran bonus.',
            },
            exit_deploy_two: {
                title: 'Keluarkan Dua Bidak',
                text: 'Kedua angka 6 membawa dua bidak Merah lagi ke Mulai bersama.',
            },
            exit_unlimited_bonus: {
                title: 'Doble 6 Tanpa Batas',
                text: 'Tiap Doble 6 memberi lemparan bonus lagi — tanpa batas 3x beruntun!',
            },
        },
        rule_capture_bonus: {
            cap_safe_vs_open: {
                title: 'Bintang vs Kotak Terbuka',
                text: 'Kuning aman di Bintang (8), sementara Hijau terbuka di kotak 9.',
            },
            cap_roll_five: {
                title: 'Tangkapan Wajib',
                text: 'Merah dapat 5 dan 2. Hijau 5 langkah di depan kotak terbuka — wajib makan!',
            },
            cap_land_and_return: {
                title: 'Tangkap & Pulangkan',
                text: 'Merah pakai 5 ke Hijau, memulangkan ke markas dan dapat bonus.',
            },
            cap_bonus_roll: {
                title: 'Pakai Sisa & Bonus',
                text: 'Setelah menghabiskan angka 2, Merah langsung melempar bonus!',
            },
        },
        rule_poora_total: {
            poora_roll_4_2: {
                title: 'Aturan Total Lengkap',
                text: '7 langkah dari Pusat keluar 4 dan 2. Kedua dadu wajib dipakai.',
            },
            poora_single_blocked: {
                title: 'Jangan Kunci Dadu Lain',
                text: 'Jalan 4 (ke 53) mengunci 2; jalan 2 (ke 51) mengunci 4!',
            },
            poora_combined_sprint: {
                title: 'Gabung Jumlah (4 + 2 = 6)',
                text: 'Ketuk ganda untuk lari 6 langkah ke 55 dan habiskan kedua dadu.',
            },
            poora_pair_order: {
                title: 'Dua Bidak & Urutan',
                text: 'Bidak di 52 dan 54 dengan 3 dan 2. Hanya satu urutan habiskan semua.',
            },
            poora_spend_both: {
                title: 'Pakai Kedua Dadu',
                text: 'Bidak 1 pakai 3 ke 55, bidak 2 pakai 2 ke Pusat (56). Tepat pas!',
            },
        },
        rule_safe_squares: {
            safe_start_squares: {
                title: 'Kotak Mulai Berwarna',
                text: 'Tiap kotak Mulai berwarna aman — tidak ada bidak bisa ditangkap.',
            },
            safe_star_squares: {
                title: 'Kotak Bintang Aman (★)',
                text: '4 kotak bintang melindungi semua bidak — kawan maupun lawan.',
            },
            safe_shared_landing: {
                title: 'Berbagi Tanpa Tangkap',
                text: 'Merah maju 4 ke Bintang bersama Hijau. Keduanya aman berbagi.',
            },
            safe_hostile_start: {
                title: 'Mulai Lawan Juga Aman',
                text: 'Merah berhenti di Mulai Hijau! Semua Mulai melindungi tiap warna.',
            },
            safe_home_stretch: {
                title: 'Jalur Akhir Berwarna',
                text: 'Di jalur akhir sendiri (51–56), lawan tak bisa masuk — 100% aman.',
            },
        },
        rule_pairs_stacks: {
            stack_one_token: {
                title: '1 Bidak: Target Terbuka',
                text: 'Satu bidak tanpa perisai langsung tertangkap oleh 1 bidak lawan.',
            },
            stack_two_pair_shield: {
                title: '2 Bidak: Pasangan Aman',
                text: '2 bidak sama membentuk pasangan. 1 penyerang (1 vs 2) tak bisa makan.',
            },
            stack_two_pair_attack: {
                title: '2 vs 2: Pecah Pasangan',
                text: 'Bidak pertama tunggu, kedua menyusul — 2 vs 2 memakan keduanya!',
            },
            stack_three_odd_one_out: {
                title: '3 Bidak: Yang ke-3 Rentan',
                text: '2 tetap aman berpasangan, 1 penyerang hanya menangkap yang ke-3!',
            },
            stack_four_safe_vs_three: {
                title: '4 Bidak: Perisai Ganda',
                text: 'Membentuk 2 pasang penuh. 3 penyerang pun (3 vs 4) gagal makan.',
            },
            stack_four_need_four: {
                title: '4 vs 4: Tangkap Penuh',
                text: 'Penyerang ke-4 memecah 2 pasang — 4 lawan kembali ke markas!',
            },
        },
        rule_abandoned_pair: {
            aband_contested_pair: {
                title: 'Pasangan di Bawah Lawan',
                text: 'Merah menjaga pasangan di 15 bersama Hijau. Selama berdua, aman.',
            },
            aband_split_move: {
                title: 'Tinggalkan Satu Rekan',
                text: 'Merah pakai 4 dan 2 membawa 1 pergi. Rekan sisa hilang perisainya.',
            },
            aband_turn_end_forfeit: {
                title: 'Ditinggal Kembali ke Markas',
                text: 'Di akhir giliran, bidak sendirian di bawah lawan kembali (no bonus).',
            },
            aband_how_to_stay_safe: {
                title: 'Cara Tetap Aman',
                text: 'Pindahkan keduanya bersama (mis. 4 dan 4) atau tangkap lawan dulu.',
            },
        },
        rule_capture_quota_penalty: {
            quota_roll_obligations: {
                title: 'Kuota Tangkapan Wajib',
                text: 'Tiap tangkapan sah masuk kuota. Merah punya 2 wajib di 5 dan 2!',
            },
            quota_two_captures_needed: {
                title: 'Semua Peluang Dicatat',
                text: 'Keduanya (5 dan 2) mengancam Hijau. Melewati memicu penalti.',
            },
            quota_skip_warning: {
                title: 'Peringatan Tangkapan Lewat',
                text: 'Melewati membuka peringatan: Kembali makan atau Lanjutkan berisiko.',
            },
            quota_continue_miss: {
                title: 'Mengabaikan Kuota',
                text: 'Jika pilih Lanjutkan lalu akhiri giliran, langkah selesai dulu.',
            },
            quota_penalty_popup: {
                title: 'Penalti Balik ke Markas',
                text: 'Di akhir giliran, bidak pelanggar berkedip lalu pulang ke markas!',
            },
            quota_double_capture_win: {
                title: 'Tangkap & Dapat Bonus',
                text: 'Penuhi semua tangkapan agar bebas penalti dan dapat giliran bonus!',
            },
        },
        rule_save_your_token: {
            save_incoming_attack: {
                title: 'Serangan ke Merah',
                text: 'Hijau dapat 3 dan 1 di belakang Merah. Di Lokal/AI bisa pakai perisai!',
            },
            save_popup_frozen: {
                title: 'Selamatkan Bidak (12 dtk)',
                text: 'Tampil 2 / 2 perisai dan 12 dtk (dijeda). Ketuk gratis selamatkan.',
            },
            save_free_used: {
                title: 'Selamat dengan Perisai!',
                text: 'Sisa 1 / 2 perisai. Tangkapan diblokir, Hijau tanpa giliran bonus!',
            },
            save_no_bonus_turn: {
                title: 'Tanpa Giliran Bonus',
                text: 'Hijau memakai sisa 1 dan oper giliran. Merah tetap aman di 42.',
            },
        },
        rule_gul_or_pass: {
            gul_lone_runner: {
                title: 'Satu Bidak Aktif',
                text: 'Merah punya 1 bidak di 52 dan 3 di markas. 3 dan 1 mencapai 56.',
            },
            gul_prompt_open: {
                title: 'Gul atau Lewati?',
                text: 'Sebelum Pusat pilih: GUL (+1 giliran) atau LEWATI agar tetap di jalur.',
            },
            gul_pass_result: {
                title: 'Lewati & Auto-Lewati',
                text: 'LEWATI tetap di 52 dan habiskan dadu. Waktu habis juga otomatis lewat!',
            },
            gul_final_token_seed: {
                title: 'Bidak ke-4 Terakhir',
                text: '3 bidak sudah di Pusat, 1 di 52 dengan 3 dan 1 — langkah penentu!',
            },
            gul_final_no_prompt_win: {
                title: 'Terakhir Lewati Tanya',
                text: 'Bidak ke-4 menang langsung tanpa Gul atau Lewati! (pratinjau demo)',
            },
        },
        rule_lucky7_and_wish: {
            lucky7_eligible: {
                title: 'Syarat Lucky Seven',
                text: 'Tanpa bidak di jalur terbuka & ada di markas: jumlah 7 jadi 6+6!',
            },
            lucky7_convert_popup: {
                title: '4 + 3 Jadi 6 + 6!',
                text: 'Merah lempar 4 dan 3 (jumlah 7). Dadu langsung berubah jadi Doble 6!',
            },
            wish_pill_cooldown: {
                title: 'Harapan: Tunggu 4x',
                text: 'Pilih pasangan selain 6+6. Mengubah memicu tunggu 4 lemparan.',
            },
            wish_pill_ready: {
                title: 'Harapan Siap (1x)',
                text: 'Setelah 4 lemparan siap — hanya pratinjau tanpa iklan atau simpan.',
            },
            wish_pill_locked: {
                title: 'Terkunci: Habis',
                text: 'Setelah dipakai sekali, Harapan terkunci hingga laga berikutnya.',
            },
        },
        rule_colored_path_win: {
            colwin_almost_there: {
                title: 'Menang Jalur Berwarna',
                text: 'Tak perlu semua di 56 — semua 4 bidak di 51–56 langsung menang!',
            },
            colwin_enter_colored_path: {
                title: 'Bidak ke-4 Masuk Jalur',
                text: 'Merah gabung 2+3 dari 49 ke 54. Semua di 54, 52, 56, dan 56!',
            },
            colwin_instant_demo_win: {
                title: 'Perayaan Pratinjau',
                text: 'Semua capai 51+, Merah menang! Tidak mengubah peringkat atau data.',
            },
        },
        rule_rivalry: {
            rivalry_heat_tier: {
                title: 'Tahap Panas (58%+)',
                text: 'Di 58%+ (atau 35%+ unggul 15%+), rival mulai mengejar lebih ketat!',
            },
            rivalry_dethrone_tier: {
                title: 'Lengserkan (78%+)',
                text: 'Di 78%+ (atau 55%+ unggul 22%+), TARGET TERKUNCI memanggil lawan!',
            },
            rivalry_leader_hit: {
                title: 'Pemimpin Diserang',
                text: 'Hijau makan Merah dan memicu banner PEMIMPIN DILENGSERKAN!',
            },
            rivalry_grudge_payback: {
                title: 'Balas Dendam',
                text: 'Korban tangkapan menyimpan dendam. Membalas memicu banner BALASAN!',
            },
        },
        rule_turn_timer: {
            timer_colors_calm: {
                title: 'Cincin Waktu: Hijau',
                text: 'Dengan timer (60/90/120 dtk), waktu banyak hijau (demo tak terkunci).',
            },
            timer_warning_critical: {
                title: 'Kuning & Merah Kedip',
                text: 'Di bawah 25 dtk kuning, di bawah 10 dtk merah berkedip tanpa putus.',
            },
            timer_gul_autopass: {
                title: 'Auto-Lewat Saat Habis',
                text: 'Jika waktu habis di Gul atau Lewati, gim otomatis memilih LEWATI.',
            },
        },
    },
};
