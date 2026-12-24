// Batch 2a translations (zh, pt, ru, de) for all 66 Demo lesson steps,
// Demo-only popup/HUD/Play-All UI strings, and Demo-only notice/toast/banner messages.

import type { ActiveDemoLessonId } from './demoLessonData';
import type { DemoLessonStepDict } from './demoLessonText';
import type { DemoNoticeEntry, DemoUiTextDict } from './demoLessonTextBatch1';

export type Batch2aLang = 'zh' | 'pt' | 'ru' | 'de';

export const DEMO_UI_TEXT_BATCH2A: Record<Batch2aLang, DemoUiTextDict> = {
    zh: {
        penaltyTokenCount: '{n} 枚棋子',
        saveSavedTitle: '棋子已保护！',
        saveSavedBody: '{victim} 已用免费护盾保住。{attacker} 不会获得额外回合！',
        gulPassedTitle: '已跳过',
        gulPassedBody: '{n} 跳过回合留在 52 格。计时归零也会自动跳过！',
        coloredWinTitle: '彩色赛道获胜！',
        coloredWinSub: '{n} • 全部 4 枚棋子在 51–56',
        coloredWinBody: '仅为演示预览 — 不会弹出结算画面、更新排名或保存战绩。',
        fourthWinTitle: '第 4 枚棋子完成！',
        fourthWinSub: '已跳过入宫/跳过提示',
        fourthWinBody: '最后一枚致胜棋子直接完成（仅为演示预览 — 不保存数据）。',
        gulAutoPassTitle: '入宫超时：自动跳过',
        gulAutoPassSub: '计时器已归零',
        gulAutoPassBody: '入宫或跳过弹窗期间计时结束，{n} 自动跳过并保住棋子。',
        bonusTurnReady: '⭐ 额外回合就绪',
        timerGreen: '绿灯',
        timerAmber: '黄灯',
        timerRed: '红灯闪烁',
        noMoreWish: '✓ 愿望已用完',
        wishReady: '✨ 愿望就绪: {a}+{b}',
        wishWait: '✨ 愿望: {a}+{b} • 等 {cd}',
        wishLabel: '🌠 愿望: {a} + {b}',
        tierDethrone: '拦截领跑',
        tierHeat: '焦灼',
        tierRace: '竞速',
        playlistTitleCard: '第 {n} / {total} 课：{title}',
        playlistBadgePrefix: '课程 {n}/{total}',
        playlistStepsSub: '{n} 步',
        playlistSkipLesson: '跳过本课',
    },
    pt: {
        penaltyTokenCount: '{n} peça(s)',
        saveSavedTitle: 'PEÇA SALVA!',
        saveSavedBody: '{victim} ficou protegido com escudo grátis. {attacker} não ganha turno extra!',
        gulPassedTitle: 'PASSOU',
        gulPassedBody: '{n} passou a vez e ficou na casa 52. Tempo esgotado também passa!',
        coloredWinTitle: 'VITÓRIA NA RETA COLORIDA!',
        coloredWinSub: '{n} • Todas as 4 peças em 51–56',
        coloredWinBody: 'Apenas prévia de demonstração — sem tela de vitória, ranking ou dados salvos.',
        fourthWinTitle: '4ª PEÇA FINALIZADA!',
        fourthWinSub: 'Aviso Gul ou Passar ignorado',
        fourthWinBody: 'A peça final vence direto (apenas demonstração — sem salvar nada).',
        gulAutoPassTitle: 'TEMPO ESGOTADO: PASSOU',
        gulAutoPassSub: 'O relógio chegou a 0s',
        gulAutoPassBody: 'O tempo acabou com Gul ou Passar aberto; {n} passou e salvou a peça.',
        bonusTurnReady: '⭐ Turno extra pronto',
        timerGreen: 'VERDE',
        timerAmber: 'ÂMBAR',
        timerRed: 'VERMELHO',
        noMoreWish: '✓ Sem mais desejos',
        wishReady: '✨ Desejo pronto: {a}+{b}',
        wishWait: '✨ Desejo: {a}+{b} • Espere {cd}',
        wishLabel: '🌠 Desejo: {a} + {b}',
        tierDethrone: 'DESTRONAR',
        tierHeat: 'PRESSÃO',
        tierRace: 'CORRIDA',
        playlistTitleCard: 'Lição {n} de {total}: {title}',
        playlistBadgePrefix: 'Lição {n}/{total}',
        playlistStepsSub: '{n} passos',
        playlistSkipLesson: 'Pular lição',
    },
    ru: {
        penaltyTokenCount: '{n} фиш.',
        saveSavedTitle: 'ФИШКА СПАСЕНА!',
        saveSavedBody: '{victim} защищён бесплатным щитом. {attacker} не получит доп. ход!',
        gulPassedTitle: 'ПАС',
        gulPassedBody: '{n} спасовал и остался на 52. По таймеру тоже срабатывает авто-пас!',
        coloredWinTitle: 'ПОБЕДА НА ЦВЕТНОМ ПУТИ!',
        coloredWinSub: '{n} • Все 4 фишки на 51–56',
        coloredWinBody: 'Только демо-просмотр — без экрана победы, рейтинга и сохранения.',
        fourthWinTitle: '4-Я ФИШКА ФИНИШИРОВАЛА!',
        fourthWinSub: 'Выбор В центр / Пас пропущен',
        fourthWinBody: 'Последняя победная фишка сразу завершает игру (только демо-просмотр).',
        gulAutoPassTitle: 'ТАЙМЕР: АВТО-ПАС',
        gulAutoPassSub: 'Время дошло до 0с',
        gulAutoPassBody: 'Время вышло при открытом окне входа в центр — {n} автоматически спасовал.',
        bonusTurnReady: '⭐ Доп. ход готов',
        timerGreen: 'ЗЕЛЁНЫЙ',
        timerAmber: 'ЖЁЛТЫЙ',
        timerRed: 'КРАСНЫЙ',
        noMoreWish: '✓ Желание исчерпано',
        wishReady: '✨ Желание готово: {a}+{b}',
        wishWait: '✨ Желание: {a}+{b} • Ждать {cd}',
        wishLabel: '🌠 Желание: {a} + {b}',
        tierDethrone: 'СВЕРГНУТЬ',
        tierHeat: 'НАКАЛ',
        tierRace: 'ГОНКА',
        playlistTitleCard: 'Урок {n} из {total}: {title}',
        playlistBadgePrefix: 'Урок {n}/{total}',
        playlistStepsSub: '{n} шагов',
        playlistSkipLesson: 'Пропустить урок',
    },
    de: {
        penaltyTokenCount: '{n} Figur(en)',
        saveSavedTitle: 'FIGUR GERETTET!',
        saveSavedBody: '{victim} blieb mit Gratis-Schild geschützt. {attacker} bekommt keinen Bonus!',
        gulPassedTitle: 'GEPASST',
        gulPassedBody: '{n} passte und blieb auf Feld 52. Bei Zeitablauf wird auch gepasst!',
        coloredWinTitle: 'FARBWEG-SIEG!',
        coloredWinSub: '{n} • Alle 4 Figuren auf 51–56',
        coloredWinBody: 'Nur Demo-Vorschau — kein echter Sieg, kein Ranglisten-Update, kein Speichern.',
        fourthWinTitle: '4. FIGUR IM ZIEL!',
        fourthWinSub: 'Gul oder Passen übersprungen',
        fourthWinBody: 'Die letzte Siegesfigur geht direkt ins Ziel (nur Demo-Vorschau).',
        gulAutoPassTitle: 'ZEITABLAUF: AUTO-PASSEN',
        gulAutoPassSub: 'Timer erreichte 0s',
        gulAutoPassBody: 'Die Zeit lief bei Gul oder Passen ab — {n} passte automatisch und blieb sicher.',
        bonusTurnReady: '⭐ Bonuszug bereit',
        timerGreen: 'GRÜN',
        timerAmber: 'ORANGE',
        timerRed: 'ROT BLINKT',
        noMoreWish: '✓ Kein Wunsch mehr',
        wishReady: '✨ Wunsch bereit: {a}+{b}',
        wishWait: '✨ Wunsch: {a}+{b} • Warte {cd}',
        wishLabel: '🌠 Wunsch: {a} + {b}',
        tierDethrone: 'ENTTHRONEN',
        tierHeat: 'HEISS',
        tierRace: 'RENNEN',
        playlistTitleCard: 'Lektion {n} von {total}: {title}',
        playlistBadgePrefix: 'Lektion {n}/{total}',
        playlistStepsSub: '{n} Schritte',
        playlistSkipLesson: 'Lektion überspr.',
    },
};

export const DEMO_NOTICE_TEXT_BATCH2A: Record<Batch2aLang, Record<string, DemoNoticeEntry>> = {
    zh: {
        basics_capture_enemy: { captureNotice: '⚔️ 红吃掉了绿！+1 额外回合' },
        exit_need_six: { toastMessage: '掷出 6 才能将棋子移出基地' },
        exit_unlimited_bonus: { toastMessage: '双 6！奖励额外掷骰（无次数上限）' },
        cap_roll_five: { captureNotice: '⚠️ 可吃子！必吃数量：1' },
        cap_land_and_return: { captureNotice: '⚔️ 红吃掉了绿！+1 额外掷骰' },
        cap_bonus_roll: { toastMessage: '吃子已解锁额外掷骰！' },
        poora_single_blocked: { toastMessage: '接近终点时，若单走会卡死另一颗骰子则禁止' },
        poora_combined_sprint: { toastMessage: '合并冲刺：4 + 2 = 6 稳稳进入彩色赛道！' },
        poora_spend_both: { toastMessage: '两骰用尽：3 到 55 + 2 进中心终点！' },
        safe_shared_landing: { toastMessage: '共享安全星格 — 双方棋子都受保护！' },
        safe_hostile_start: { toastMessage: '4 个彩色起点对所有玩家均安全' },
        stack_one_token: { captureNotice: '⚔️ 1 对 1：落单暴露的棋子会被立刻吃掉！' },
        stack_two_pair_attack: { captureNotice: '⚔️ 2 对 2！两子联手击破对子（+1 额外回合）' },
        stack_three_odd_one_out: { captureNotice: '⚔️ 3 子叠放：1 攻击子只吃掉多出的第 3 枚！' },
        stack_four_safe_vs_three: { toastMessage: '4 子叠放（双对）：3 子也无法吃掉 — 需 4 子！' },
        stack_four_need_four: { captureNotice: '⚔️ 4 对 4！整组 4 子全数打回基地（+1 奖励）' },
        aband_split_move: { toastMessage: '移走 1 个同伴会让留下的棋子失去保护！' },
        aband_how_to_stay_safe: { toastMessage: '双子一起离开 15 格 — 两枚都安全！' },
        quota_roll_obligations: { captureNotice: '⚠️ 有必吃机会：需完成 2 次' },
        quota_two_captures_needed: { captureNotice: '⚠️ 有必吃机会：需完成 2 次' },
        quota_skip_warning: { captureNotice: '⚠️ 有必吃机会：需完成 2 次' },
        quota_double_capture_win: { captureNotice: '⚔️ 2/2 吃子完成！+1 额外回合' },
        save_free_used: { toastMessage: '🛡️ 已保护！剩余 1 / 2 免费护盾 — 绿无额外回合。' },
        save_no_bonus_turn: { toastMessage: '绿走完剩余的 1 — 未获得额外回合！' },
        gul_pass_result: { toastMessage: '🛑 已跳过！红留在 52 格（超时也会自动跳过）。' },
        gul_final_no_prompt_win: { toastMessage: '🏁 第 4 枚棋子完成 — 无入宫提示！（演示预览）' },
        wish_pill_locked: { toastMessage: '✓ 愿望已用完 — 每局 1 次已使用（演示预览）。' },
        rivalry_dethrone_tier: {
            rivalryBanner: {
                title: '锁定目标 • 红 (88%)',
                message: '红已达 88%！快阻止领跑者获胜！',
            },
        },
        rivalry_leader_hit: {
            rivalryBanner: {
                title: '拉下领跑者 • 绿击中红',
                message: '绿将领跑者打回了基地！',
            },
        },
        rivalry_grudge_payback: {
            rivalryBanner: {
                title: '复仇成功！• 红对绿',
                message: '红成功反吃，报了一箭之仇！',
            },
        },
    },
    pt: {
        basics_capture_enemy: { captureNotice: '⚔️ Vermelho capturou Verde! +1 turno extra' },
        exit_need_six: { toastMessage: 'Tire um 6 para tirar uma peça da base' },
        exit_unlimited_bonus: { toastMessage: 'Duplo 6! Rolagem extra garantida (sem limite)' },
        cap_roll_five: { captureNotice: '⚠️ Captura disponível! Obrigatórias: 1' },
        cap_land_and_return: { captureNotice: '⚔️ Vermelho capturou Verde! +1 rolagem extra' },
        cap_bonus_roll: { toastMessage: 'Rolagem extra liberada pela captura!' },
        poora_single_blocked: { toastMessage: 'Perto do fim, usar 1 dado é bloqueado se prender o 2º' },
        poora_combined_sprint: { toastMessage: 'Corrida combinada: 4 + 2 = 6 na reta colorida!' },
        poora_spend_both: { toastMessage: 'Ambos usados: 3 até 55 + 2 ao Centro!' },
        safe_shared_landing: { toastMessage: 'Estrela segura compartilhada — ambas protegidas!' },
        safe_hostile_start: { toastMessage: 'As 4 casas de Início são seguras para todos' },
        stack_one_token: { captureNotice: '⚔️ 1 contra 1: peça isolada é capturada na hora!' },
        stack_two_pair_attack: { captureNotice: '⚔️ 2 contra 2! Quebram a dupla (+1 turno extra)' },
        stack_three_odd_one_out: { captureNotice: '⚔️ Pilha de 3: 1 atacante captura só a 3ª peça!' },
        stack_four_safe_vs_three: { toastMessage: 'Pilha de 4 (2 duplas): nem 3 atacam — precisa de 4!' },
        stack_four_need_four: { captureNotice: '⚔️ 4 contra 4! Toda a pilha volta à base (+1 extra)' },
        aband_split_move: { toastMessage: 'Mover 1 parceira deixa a outra exposta!' },
        aband_how_to_stay_safe: { toastMessage: 'As duas saíram juntas da 15 — ambas seguras!' },
        quota_roll_obligations: { captureNotice: '⚠️ Capturas obrigatórias: 2' },
        quota_two_captures_needed: { captureNotice: '⚠️ Capturas obrigatórias: 2' },
        quota_skip_warning: { captureNotice: '⚠️ Capturas obrigatórias: 2' },
        quota_double_capture_win: { captureNotice: '⚔️ 2/2 capturas feitas! +1 turno extra' },
        save_free_used: { toastMessage: '🛡️ Salva! 1 / 2 escudos grátis — Verde sem extra.' },
        save_no_bonus_turn: { toastMessage: 'Verde gastou o 1 restante — sem turno extra!' },
        gul_pass_result: { toastMessage: '🛑 Passou! Vermelho fica na 52 (tempo esgotado passa).' },
        gul_final_no_prompt_win: { toastMessage: '🏁 4ª peça no fim — sem aviso Gul! (prévia demo)' },
        wish_pill_locked: { toastMessage: '✓ Sem mais desejos — limite 1x usado (prévia).' },
        rivalry_dethrone_tier: {
            rivalryBanner: {
                title: 'ALVO TRAVADO • VERMELHO (88%)',
                message: 'Vermelho em 88%! Pare o líder antes que vença!',
            },
        },
        rivalry_leader_hit: {
            rivalryBanner: {
                title: 'LÍDER DESTRONADO • VERDE ATINGIU VERMELHO',
                message: 'Verde mandou o líder de volta à base!',
            },
        },
        rivalry_grudge_payback: {
            rivalryBanner: {
                title: 'REVANCHE! • VERMELHO VS VERDE',
                message: 'Vermelho acertou as contas com uma captura!',
            },
        },
    },
    ru: {
        basics_capture_enemy: { captureNotice: '⚔️ Красный сбил Зелёного! +1 доп. ход' },
        exit_need_six: { toastMessage: 'Выбросьте 6, чтобы вывести фишку с базы' },
        exit_unlimited_bonus: { toastMessage: 'Дубль 6! Доп. бросок без лимита' },
        cap_roll_five: { captureNotice: '⚠️ Доступно взятие! Обязательно: 1' },
        cap_land_and_return: { captureNotice: '⚔️ Красный сбил Зелёного! +1 доп. бросок' },
        cap_bonus_roll: { toastMessage: 'Взятие открыло дополнительный бросок!' },
        poora_single_blocked: { toastMessage: 'У финиша нельзя ходить одним кубиком, если застрянет 2-й' },
        poora_combined_sprint: { toastMessage: 'Сумма кубиков: 4 + 2 = 6 прямо на цветной путь!' },
        poora_spend_both: { toastMessage: 'Оба кубика: 3 на 55 + 2 в Центр!' },
        safe_shared_landing: { toastMessage: 'Общая звезда — обе фишки под защитой!' },
        safe_hostile_start: { toastMessage: 'Все 4 клетки старта безопасны для каждого' },
        stack_one_token: { captureNotice: '⚔️ 1 на 1: одинокая фишка сразу сбивается!' },
        stack_two_pair_attack: { captureNotice: '⚔️ 2 на 2! Двое пробивают пару (+1 доп. ход)' },
        stack_three_odd_one_out: { captureNotice: '⚔️ Стопка из 3: 1 бьёт только лишнюю 3-ю фишку!' },
        stack_four_safe_vs_three: { toastMessage: 'Стопка из 4 (2 пары): даже 3 не пробьют — нужно 4!' },
        stack_four_need_four: { captureNotice: '⚔️ 4 на 4! Вся четвёрка отправлена на базу (+1 ход)' },
        aband_split_move: { toastMessage: 'Уход одной фишки оставляет пару без защиты!' },
        aband_how_to_stay_safe: { toastMessage: 'Обе ушли с клетки 15 вместе — обе в безопасности!' },
        quota_roll_obligations: { captureNotice: '⚠️ Обязательных взятий: 2' },
        quota_two_captures_needed: { captureNotice: '⚠️ Обязательных взятий: 2' },
        quota_skip_warning: { captureNotice: '⚠️ Обязательных взятий: 2' },
        quota_double_capture_win: { captureNotice: '⚔️ Взятия 2/2 выполнены! +1 доп. ход' },
        save_free_used: { toastMessage: '🛡️ Спасена! Осталось 1 / 2 щитов — Зелёному без бонуса.' },
        save_no_bonus_turn: { toastMessage: 'Зелёный доходил единицу — доп. хода нет!' },
        gul_pass_result: { toastMessage: '🛑 Пас! Красный остался на 52 (по таймеру авто-пас).' },
        gul_final_no_prompt_win: { toastMessage: '🏁 4-я фишка в центре — без запроса Gul! (демо)' },
        wish_pill_locked: { toastMessage: '✓ Желание исчерпано — 1x за матч (демо).' },
        rivalry_dethrone_tier: {
            rivalryBanner: {
                title: 'ЦЕЛЬ ЗАХВАЧЕНА • КРАСНЫЙ (88%)',
                message: 'У Красного 88%! Остановите лидера до победы!',
            },
        },
        rivalry_leader_hit: {
            rivalryBanner: {
                title: 'ЛИДЕР СВЕРГНУТ • ЗЕЛЁНЫЙ СБИЛ КРАСНОГО',
                message: 'Зелёный отправил лидера обратно на базу!',
            },
        },
        rivalry_grudge_payback: {
            rivalryBanner: {
                title: 'РАСПЛАТА! • КРАСНЫЙ ПРОТИВ ЗЕЛЁНОГО',
                message: 'Красный отомстил ответным взятием!',
            },
        },
    },
    de: {
        basics_capture_enemy: { captureNotice: '⚔️ Rot schlug Grün! +1 Bonuszug' },
        exit_need_six: { toastMessage: 'Würfle eine 6, um eine Figur aus der Basis zu holen' },
        exit_unlimited_bonus: { toastMessage: 'Doppel-6! Bonuswurf garantiert (ohne Limit)' },
        cap_roll_five: { captureNotice: '⚠️ Schlag möglich! Pflicht: 1' },
        cap_land_and_return: { captureNotice: '⚔️ Rot schlug Grün! +1 Bonuswurf' },
        cap_bonus_roll: { toastMessage: 'Bonuswurf durch Schlag freigeschaltet!' },
        poora_single_blocked: { toastMessage: 'Einzelwürfel vor dem Ziel gesperrt, wenn der 2. verfällt' },
        poora_combined_sprint: { toastMessage: 'Kombi-Sprint: 4 + 2 = 6 sicher auf den Farbweg!' },
        poora_spend_both: { toastMessage: 'Beide genutzt: 3 auf 55 + 2 ins Zentrum!' },
        safe_shared_landing: { toastMessage: 'Geteilter Stern — beide Figuren sicher!' },
        safe_hostile_start: { toastMessage: 'Alle 4 Startfelder sind für jeden sicher' },
        stack_one_token: { captureNotice: '⚔️ 1 gegen 1: Einzelne Figur wird sofort geschlagen!' },
        stack_two_pair_attack: { captureNotice: '⚔️ 2 gegen 2! Paar gebrochen (+1 Bonuszug)' },
        stack_three_odd_one_out: { captureNotice: '⚔️ 3er-Stapel: 1 Angreifer schlägt nur die 3. Figur!' },
        stack_four_safe_vs_three: { toastMessage: '4er-Stapel (2 Paare): Selbst 3 schlagen nichts — nötig: 4!' },
        stack_four_need_four: { captureNotice: '⚔️ 4 gegen 4! Ganzer Stapel zur Basis (+1 Bonus)' },
        aband_split_move: { toastMessage: '1 Partner wegzuziehen lässt den anderen ungeschützt!' },
        aband_how_to_stay_safe: { toastMessage: 'Beide zusammen von Feld 15 gezogen — beide sicher!' },
        quota_roll_obligations: { captureNotice: '⚠️ Pflichtschläge verfügbar: 2' },
        quota_two_captures_needed: { captureNotice: '⚠️ Pflichtschläge verfügbar: 2' },
        quota_skip_warning: { captureNotice: '⚠️ Pflichtschläge verfügbar: 2' },
        quota_double_capture_win: { captureNotice: '⚔️ 2/2 Schläge erfüllt! +1 Bonuszug' },
        save_free_used: { toastMessage: '🛡️ Gerettet! 1 / 2 Schilde übrig — kein Bonus für Grün.' },
        save_no_bonus_turn: { toastMessage: 'Grün spielte die letzte 1 — kein Bonuswurf!' },
        gul_pass_result: { toastMessage: '🛑 Gepasst! Rot bleibt auf 52 (Zeitablauf passt auch).' },
        gul_final_no_prompt_win: { toastMessage: '🏁 4. Figur im Ziel — ohne Gul-Abfrage! (Demo)' },
        wish_pill_locked: { toastMessage: '✓ Kein Wunsch mehr — 1x pro Spiel genutzt (Demo).' },
        rivalry_dethrone_tier: {
            rivalryBanner: {
                title: 'ZIEL ERFASST • ROT (88%)',
                message: 'Rot steht bei 88%! Stoppt den Führenden vor dem Sieg!',
            },
        },
        rivalry_leader_hit: {
            rivalryBanner: {
                title: 'FÜHRENDEN ENTTHRONT • GRÜN SCHLÄGT ROT',
                message: 'Grün schickte den Führenden zurück in die Basis!',
            },
        },
        rivalry_grudge_payback: {
            rivalryBanner: {
                title: 'REVANCHE! • ROT GEGEN GRÜN',
                message: 'Rot zahlte es mit einem Gegenschlag heim!',
            },
        },
    },
};

export const DEMO_LESSON_TEXT_BATCH2A: Record<Batch2aLang, Partial<Record<ActiveDemoLessonId, DemoLessonStepDict>>> = {
    zh: {
        howto_basics: {
            basics_base_yard: {
                title: '你的基地',
                text: '每名玩家起点有 4 枚棋子在基地。掷出 6 即可出子。',
            },
            basics_roll_six: {
                title: '掷出两颗骰子',
                text: '回合内同时掷两骰。红掷出 6 和 3，可移出一枚棋子。',
            },
            basics_exit_base: {
                title: '部署到起点格',
                text: '用 6 将棋子移到你的彩色起点 — 这是安全格。',
            },
            basics_capture_enemy: {
                title: '吃子与额外回合',
                text: '用 3 踩到绿棋。吃子会将其送回基地并 +1 额外回合！',
            },
            basics_safe_star: {
                title: '星形安全格',
                text: '星格保护其上所有棋子，对手无法在这里吃掉你。',
            },
            basics_home_stretch: {
                title: '彩色回家赛道',
                text: '绕外圈一圈后进入彩色赛道，所有对手都无法进入。',
            },
            basics_center_home: {
                title: '中心终点与获胜',
                text: '将 4 枚棋子送入彩色赛道或中心终点 (56) 即可获胜！',
            },
        },
        rule_exit_double6: {
            exit_need_six: {
                title: '需要 6 才能出子',
                text: '掷出 4 和 2 没有 6。基地棋子必须至少掷出一个 6 才能出门。',
            },
            exit_single_six: {
                title: '单 6 出 1 枚棋子',
                text: '单 6 带 1 枚棋子上起点，再用 3 移动。单 6 没有额外掷骰。',
            },
            exit_roll_double6: {
                title: '掷出双 6！',
                text: '双 6 可一次出动两枚棋子，并必得一次额外回合。',
            },
            exit_deploy_two: {
                title: '同时出动两枚',
                text: '两颗 6 一起把另外两枚红棋带到起点格。',
            },
            exit_unlimited_bonus: {
                title: '双 6 无限奖励',
                text: '每次双 6 都奖一次额外掷骰 — 没有连掷三次作废限制！',
            },
        },
        rule_capture_bonus: {
            cap_safe_vs_open: {
                title: '安全星格与普通格',
                text: '黄在星格 (8) 上安全，而绿暴露在前方 9 格上。',
            },
            cap_roll_five: {
                title: '必吃骰点',
                text: '红掷出 5 和 2。绿就在前方 5 格普通格上，必须吃子！',
            },
            cap_land_and_return: {
                title: '吃子并送回基地',
                text: '红用 5 踩到绿，将绿送回基地并获得额外回合。',
            },
            cap_bonus_roll: {
                title: '用完余骰再奖励',
                text: '用完剩余的 2 后，红立刻执行吃子解锁的额外掷骰！',
            },
        },
        rule_poora_total: {
            poora_roll_4_2: {
                title: '全部用完规则',
                text: '红距终点 7 格并掷出 4 和 2。若能走完两骰，必须全部用上。',
            },
            poora_single_blocked: {
                title: '禁止卡死另一骰',
                text: '单走 4 到 53 会卡住 2；单走 2 到 51 会卡住 4，均被禁止！',
            },
            poora_combined_sprint: {
                title: '合并总和 (4 + 2 = 6)',
                text: '双击或选择合并冲刺，一口气走 6 格到 55，完整用完两骰。',
            },
            poora_pair_order: {
                title: '双子与精确点数',
                text: '红在 52 和 54 有棋子并掷出 3 和 2。只有一种顺序能用完两骰。',
            },
            poora_spend_both: {
                title: '配合用完两骰',
                text: '棋子 1 用 3 到 55，棋子 2 用 2 进中心 (56)。零浪费！',
            },
        },
        rule_safe_squares: {
            safe_start_squares: {
                title: '彩色起点格',
                text: '每位玩家的彩色起点都是安全格，任何棋子在上面都不可被吃。',
            },
            safe_star_squares: {
                title: '星形安全格 (★)',
                text: '赛道四周的 4 个星格保护所有停留其上的敌我棋子。',
            },
            safe_shared_landing: {
                title: '同格共存不吃子',
                text: '红走 4 格与绿同停星格。双方安全共享，不会发生吃子。',
            },
            safe_hostile_start: {
                title: '对手起点同样安全',
                text: '红停在绿的起点上！所有彩色起点保护任何颜色的棋子。',
            },
            safe_home_stretch: {
                title: '彩色回家赛道',
                text: '在自己的彩色赛道 (51–56) 内对手无法进入，绝对安全。',
            },
        },
        rule_pairs_stacks: {
            stack_one_token: {
                title: '1 枚：暴露目标',
                text: '普通格上的单子没有护盾，1 枚敌子即可吃掉送回基地。',
            },
            stack_two_pair_shield: {
                title: '2 枚：保护对子',
                text: '2 枚同色叠放构成对子。单敌 (1 对 2) 只能和平同格。',
            },
            stack_two_pair_attack: {
                title: '2 对 2：击破对子',
                text: '红的第一枚先占位，第二枚随后到达 — 2 对 2 双吃绿子！',
            },
            stack_three_odd_one_out: {
                title: '3 枚：仅第 3 枚暴露',
                text: '3 子叠放时 2 枚成对受保护，1 敌只吃掉多出的第 3 枚！',
            },
            stack_four_safe_vs_three: {
                title: '4 枚：双对护盾',
                text: '4 子组成两对。即便 3 敌联手 (3 对 4) 也无法吃掉任何一枚。',
            },
            stack_four_need_four: {
                title: '4 对 4：整组全吃',
                text: '第 4 枚攻击子抵达后同时破开两对，将 4 敌全数打回基地！',
            },
        },
        rule_abandoned_pair: {
            aband_contested_pair: {
                title: '敌旁的僵持对子',
                text: '红在 15 格与绿同格并保持对子。只要两枚红子都在就安全。',
            },
            aband_split_move: {
                title: '留下孤单同伴',
                text: '红用 4 和 2 跑走一枚。留在原地的同伴失去绿旁的护盾。',
            },
            aband_turn_end_forfeit: {
                title: '拆对弃子自动返家',
                text: '回合结束时，落在敌旁的孤子自动退回基地（敌方无奖励）。',
            },
            aband_how_to_stay_safe: {
                title: '如何避免弃子',
                text: '用如 4 和 4 将两子一起移开，或先吃掉敌子再分开。',
            },
        },
        rule_capture_quota_penalty: {
            quota_roll_obligations: {
                title: '必吃配额规则',
                text: '每掷出一个合法吃子机会都计入配额。红在 5 和 2 有 2 次必吃！',
            },
            quota_two_captures_needed: {
                title: '记录所有必吃子',
                text: '棋子 1 用 5、棋子 2 用 2 都能吃绿。漏掉任一都会触发处罚。',
            },
            quota_skip_warning: {
                title: '漏吃警告弹窗',
                text: '跳过必吃会弹出警告：返回吃子，或冒险继续移动。',
            },
            quota_continue_miss: {
                title: '忽略必吃配额',
                text: '若点继续移动并结束回合，跳过吃子的动作会先完成。',
            },
            quota_penalty_popup: {
                title: '处罚退回基地',
                text: '回合结束时，所有漏吃的违规棋子闪烁并直接退回基地！',
            },
            quota_double_capture_win: {
                title: '完成吃子拿奖励',
                text: '完成所有必吃可免罚，双吃敌子并获得额外回合！',
            },
        },
        rule_save_your_token: {
            save_incoming_attack: {
                title: '绿即将吃掉红',
                text: '绿掷出 3 和 1，距红仅 3 格。本地/人机局可开启护盾保护！',
            },
            save_popup_frozen: {
                title: '保护你的棋子 (12秒)',
                text: '弹窗显示 2 / 2 护盾与 12 秒倒计时（演示已冻结），点免费保护。',
            },
            save_free_used: {
                title: '免费护盾生效！',
                text: '红留在原格，剩余 1 / 2 护盾。吃子被拦下，绿无额外回合！',
            },
            save_no_bonus_turn: {
                title: '攻击方无额外回合',
                text: '绿走完剩余的 1 后交出回合，红安全留在 42 格。',
            },
        },
        rule_gul_or_pass: {
            gul_lone_runner: {
                title: '场上唯一棋子',
                text: '红只有 1 枚在 52 格、3 枚在基地。掷 3 和 1 可直达中心 (56)。',
            },
            gul_prompt_open: {
                title: '入宫还是跳过？',
                text: '孤子进中心前会询问：入宫 (+1 额外回合) 或跳过留在赛道。',
            },
            gul_pass_result: {
                title: '跳过与超时自动跳过',
                text: '选跳过会留在 52 并耗尽两骰。计时器归零也会自动跳过！',
            },
            gul_final_token_seed: {
                title: '第 4 枚致胜棋子',
                text: '已有 3 枚红棋进中心，只剩 1 枚在 52 且掷出 3 和 1！',
            },
            gul_final_no_prompt_win: {
                title: '最后一枚跳过询问',
                text: '第 4 枚直接完成获胜，不再询问入宫或跳过！（演示不结算）',
            },
        },
        rule_lucky7_and_wish: {
            lucky7_eligible: {
                title: '幸运七触发条件',
                text: '外圈没有棋子且基地至少有 1 枚时，总和为 7 会变为双 6！',
            },
            lucky7_convert_popup: {
                title: '4 + 3 变成 6 + 6！',
                text: '红掷出 4 和 3（和为 7），幸运七弹窗亮起并升级为双 6！',
            },
            wish_pill_cooldown: {
                title: '愿望按钮：4 次冷却',
                text: '愿望可选除 6+6 外的任意两点。设定或修改后进入 4 次掷骰冷却。',
            },
            wish_pill_ready: {
                title: '愿望就绪（每局 1 次）',
                text: '4 次掷骰后愿望解锁（此处仅预览，不会播放广告或改动存档）。',
            },
            wish_pill_locked: {
                title: '已锁定：愿望已用完',
                text: '本局使用过一次后，愿望锁定直至下一局开始。',
            },
        },
        rule_colored_path_win: {
            colwin_almost_there: {
                title: '彩色赛道获胜目标',
                text: '不必全部停在 56 格 — 4 枚都进入彩色赛道 (51–56) 即刻获胜！',
            },
            colwin_enter_colored_path: {
                title: '第 4 枚进入赛道',
                text: '红合并 2 和 3 从 49 冲上 54。全部 4 枚已在赛道 (54,52,56,56)！',
            },
            colwin_instant_demo_win: {
                title: '即时演示庆祝',
                text: '4 枚全部到达 51+，红立刻获胜！演示不改变战绩或排名。',
            },
        },
        rule_rivalry: {
            rivalry_heat_tier: {
                title: '领跑焦灼档 (58%+)',
                text: '进度达 58%+（或 35%+ 且领先 15%+）触发焦灼，对手加速追击！',
            },
            rivalry_dethrone_tier: {
                title: '拦截领跑档 (78%+)',
                text: '达 78%+（或 55%+ 领先 22%+）触发拦截！横幅号召全员狙击。',
            },
            rivalry_leader_hit: {
                title: '击落领跑者横幅',
                text: '绿吃掉领先的红棋，触发拉下领跑者横幅并提振对手士气！',
            },
            rivalry_grudge_payback: {
                title: '复仇反吃横幅',
                text: '被吃的一方会记住仇恨。反吃对手时将触发复仇成功横幅！',
            },
        },
        rule_turn_timer: {
            timer_colors_calm: {
                title: '计时环：绿灯（充裕）',
                text: '开启计时 (60s/90s/120s) 时，时间充足显示绿环（演示不锁定）。',
            },
            timer_warning_critical: {
                title: '黄灯与红灯闪烁',
                text: '低于 25s 变黄，低于 10s 闪红警告。演示倒计时不会中断步骤。',
            },
            timer_gul_autopass: {
                title: '入宫超时自动跳过',
                text: '入宫或跳过弹窗期间计时归零，会自动选择跳过以保住棋子。',
            },
        },
    },
    pt: {
        howto_basics: {
            basics_base_yard: {
                title: 'Sua Base',
                text: 'Cada jogador começa com 4 peças na base. Tire um 6 para sair.',
            },
            basics_roll_six: {
                title: 'Role Dois Dados',
                text: 'Role os dois dados na sua vez. Vermelho tirou 6 e 3 e liberou uma peça.',
            },
            basics_exit_base: {
                title: 'Saia no Início',
                text: 'Use o 6 para pôr sua peça na casa inicial colorida — ela é segura.',
            },
            basics_capture_enemy: {
                title: 'Captura e Turno Extra',
                text: 'Use o 3 para cair em Verde. Capturar manda à base e dá +1 turno extra!',
            },
            basics_safe_star: {
                title: 'Estrelas Seguras',
                text: 'Casas de Estrela protegem todas as peças. Rivais não capturam ali.',
            },
            basics_home_stretch: {
                title: 'Reta Final Colorida',
                text: 'Após dar a volta, entre na reta colorida — segura contra todos.',
            },
            basics_center_home: {
                title: 'Centro e Vitória',
                text: 'Pouse na reta colorida ou no Centro (56) com as 4 peças para vencer!',
            },
        },
        rule_exit_double6: {
            exit_need_six: {
                title: 'Precisa de 6 para Sair',
                text: 'Saiu 4 e 2, sem 6. Peças na base só saem com ao menos um 6.',
            },
            exit_single_six: {
                title: 'Um 6 Tira Uma Peça',
                text: 'Um 6 leva 1 peça ao Início e depois gasta o 3. Não dá turno extra.',
            },
            exit_roll_double6: {
                title: 'Rolagem de Duplo 6!',
                text: 'Duplo 6 permite tirar duas peças juntas e garante um turno extra.',
            },
            exit_deploy_two: {
                title: 'Tire Duas Peças',
                text: 'Os dois 6 colocam mais duas peças de Vermelho no Início juntas.',
            },
            exit_unlimited_bonus: {
                title: 'Duplo 6 Ilimitado',
                text: 'Duplo 6 sempre dá outra rolagem extra — sem limite de 3 seguidas!',
            },
        },
        rule_capture_bonus: {
            cap_safe_vs_open: {
                title: 'Estrelas vs Abertas',
                text: 'Amarelo está seguro na Estrela (8); Verde está exposto na casa 9.',
            },
            cap_roll_five: {
                title: 'Captura Obrigatória',
                text: 'Vermelho tirou 5 e 2. Verde está a 5 casas abertas: capturar é dever!',
            },
            cap_land_and_return: {
                title: 'Capturar e Voltar',
                text: 'Vermelho usa o 5 em Verde, manda à base e ganha um turno extra.',
            },
            cap_bonus_roll: {
                title: 'Use o Resto e o Bônus',
                text: 'Após gastar o 2 restante, Vermelho faz a rolagem extra liberada!',
            },
        },
        rule_poora_total: {
            poora_roll_4_2: {
                title: 'Regra de Total Completo',
                text: 'A 7 casas do Centro, Vermelho tirou 4 e 2. Use ambos se for possível.',
            },
            poora_single_blocked: {
                title: 'Não Prenda o Outro Dado',
                text: 'Usar só 4 para 53 prende o 2; usar só 2 para 51 prende o 4!',
            },
            poora_combined_sprint: {
                title: 'Soma Total (4 + 2 = 6)',
                text: 'Dê toque duplo para avançar 6 direto à casa 55 usando ambos os dados.',
            },
            poora_pair_order: {
                title: 'Duas Peças e Ordem',
                text: 'Vermelho tem peças em 52 e 54 e tirou 3 e 2. Só uma ordem gasta tudo.',
            },
            poora_spend_both: {
                title: 'Gaste os Dois Dados',
                text: 'A peça 1 usa 3 até 55, e a peça 2 usa 2 ao Centro (56). Sem sobra!',
            },
        },
        rule_safe_squares: {
            safe_start_squares: {
                title: 'Casas Iniciais Coloridas',
                text: 'Cada casa de Início colorida é segura — nenhuma peça pode ser capturada.',
            },
            safe_star_squares: {
                title: 'Estrelas Seguras (★)',
                text: 'As 4 Estrelas protegem todas as peças nelas, aliadas ou rivais.',
            },
            safe_shared_landing: {
                title: 'Dividir Sem Capturar',
                text: 'Vermelho anda 4 até a Estrela junto de Verde. Ambos dividem em paz.',
            },
            safe_hostile_start: {
                title: 'Início Rival é Seguro',
                text: 'Vermelho para no Início de Verde! Todo Início protege qualquer cor.',
            },
            safe_home_stretch: {
                title: 'Reta Final Colorida',
                text: 'Na sua reta final (51–56), rivais não entram — proteção total.',
            },
        },
        rule_pairs_stacks: {
            stack_one_token: {
                title: '1 Peça: Alvo Exposto',
                text: 'Uma peça só em casa aberta não tem escudo. 1 rival a captura.',
            },
            stack_two_pair_shield: {
                title: '2 Peças: Dupla Protegida',
                text: '2 peças iguais formam dupla. Um atacante (1 vs 2) não a quebra.',
            },
            stack_two_pair_attack: {
                title: '2 vs 2: Quebrando Dupla',
                text: 'A 1ª peça espera e a 2ª chega atrás — 2 vs 2 capturam ambas!',
            },
            stack_three_odd_one_out: {
                title: '3 Peças: Só a 3ª Cai',
                text: 'Em pilha de 3, 2 ficam em dupla e 1 atacante captura só a 3ª!',
            },
            stack_four_safe_vs_three: {
                title: '4 Peças: Escudo Duplo',
                text: '4 peças formam 2 duplas. Nem 3 atacantes (3 vs 4) capturam nada.',
            },
            stack_four_need_four: {
                title: '4 vs 4: Captura Total',
                text: 'Com a 4ª atacante, ambas as duplas caem e voltam para a base!',
            },
        },
        rule_abandoned_pair: {
            aband_contested_pair: {
                title: 'Dupla Sob um Rival',
                text: 'Vermelho mantém dupla na 15 junto de Verde. Juntas, estão protegidas.',
            },
            aband_split_move: {
                title: 'Deixar Parceira Sozinha',
                text: 'Vermelho usa 4 e 2 para afastar uma peça. A outra perde o escudo.',
            },
            aband_turn_end_forfeit: {
                title: 'Perda por Abandono',
                text: 'No fim do turno, a peça isolada sob rival volta à base (sem extra).',
            },
            aband_how_to_stay_safe: {
                title: 'Como Evitar a Perda',
                text: 'Tire ambas juntas (ex. 4 e 4) ou capture antes de separar a dupla.',
            },
        },
        rule_capture_quota_penalty: {
            quota_roll_obligations: {
                title: 'Cota de Captura',
                text: 'Cada captura legal entra na cota. Vermelho tem 2 capturas em 5 e 2!',
            },
            quota_two_captures_needed: {
                title: 'Todas Contam na Cota',
                text: 'Ambas (5 e 2) ameaçam Verde. Ignorar qualquer uma gera penalidade.',
            },
            quota_skip_warning: {
                title: 'Aviso de Captura Perdida',
                text: 'Ignorar uma captura abre aviso: Voltar ou Continuar por sua conta.',
            },
            quota_continue_miss: {
                title: 'Ignorando a Cota',
                text: 'Se tocar em Continuar e encerrar o turno, o lance pulado conclui antes.',
            },
            quota_penalty_popup: {
                title: 'Penalidade para a Base',
                text: 'No fim do turno, cada peça infratora pisca e volta direto à base!',
            },
            quota_double_capture_win: {
                title: 'Capture e Ganhe Bônus',
                text: 'Cumprir todas evita penalidade, captura ambas e dá turno extra!',
            },
        },
        rule_save_your_token: {
            save_incoming_attack: {
                title: 'Ataque em Vermelho',
                text: 'Verde tirou 3 e 1 e está 3 atrás. Em jogo local/IA, use o escudo!',
            },
            save_popup_frozen: {
                title: 'Salve Sua Peça (12s)',
                text: 'O aviso mostra 2 / 2 escudos e 12s (pausado). Toque em Salvar grátis.',
            },
            save_free_used: {
                title: 'Salva com Escudo Grátis!',
                text: 'Vermelho fica seguro (1 / 2 restante). Verde não ganha turno extra!',
            },
            save_no_bonus_turn: {
                title: 'Sem Turno Extra',
                text: 'Verde usa o 1 restante e passa a vez. Vermelho segue salvo na 42.',
            },
        },
        rule_gul_or_pass: {
            gul_lone_runner: {
                title: 'Única Peça Ativa',
                text: 'Vermelho tem 1 peça na 52 e 3 na base. Com 3 e 1 chega ao Centro (56).',
            },
            gul_prompt_open: {
                title: 'Aviso Gul ou Passar?',
                text: 'Antes do Centro, escolha GUL (+1 turno extra) ou PASSAR na pista.',
            },
            gul_pass_result: {
                title: 'Passar e Auto-Passe',
                text: 'PASSAR mantém na 52 e gasta os dados. Se o tempo zerar, passa só!',
            },
            gul_final_token_seed: {
                title: '4ª e Última Peça',
                text: 'Já há 3 no Centro e só 1 na 52 com 3 e 1 — é a peça da vitória!',
            },
            gul_final_no_prompt_win: {
                title: 'Última Pula o Aviso',
                text: 'A 4ª peça vence direto sem pedir Gul ou Passar! (prévia demo)',
            },
        },
        rule_lucky7_and_wish: {
            lucky7_eligible: {
                title: 'Quando Lucky 7 Abre',
                text: 'Sem peças na pista aberta e com base, soma 7 vira Duplo 6!',
            },
            lucky7_convert_popup: {
                title: '4 + 3 Vira 6 + 6!',
                text: 'Vermelho tirou 4 e 3 (soma 7). Os dados viram Duplo 6 na hora!',
            },
            wish_pill_cooldown: {
                title: 'Desejo: Espera de 4',
                text: 'Escolha qualquer par salvo 6+6. Mudar inicia espera de 4 jogadas.',
            },
            wish_pill_ready: {
                title: 'Desejo Pronto (1x)',
                text: 'Após 4 jogadas ele libera — só prévia aqui, sem anúncio ou saldo.',
            },
            wish_pill_locked: {
                title: 'Travado: Sem Mais Desejos',
                text: 'Depois de usado na partida, o Desejo trava até o próximo jogo.',
            },
        },
        rule_colored_path_win: {
            colwin_almost_there: {
                title: 'Vitória na Reta Colorida',
                text: 'Não precisa de tudo na 56 — pôr as 4 em 51–56 vence na hora!',
            },
            colwin_enter_colored_path: {
                title: '4ª Peça Entra na Reta',
                text: 'Vermelho soma 2 e 3 da 49 até 54. Todas em 54, 52, 56 e 56!',
            },
            colwin_instant_demo_win: {
                title: 'Celebração de Prévia',
                text: 'Todas passaram de 51, então Vermelho vence! Sem alterar o ranking.',
            },
        },
        rule_rivalry: {
            rivalry_heat_tier: {
                title: 'Pressão do Líder (58%+)',
                text: 'Com 58%+ (ou 35%+ e +15% à frente), os rivais apertam a disputa!',
            },
            rivalry_dethrone_tier: {
                title: 'Destronar (78%+)',
                text: 'Em 78%+ (ou 55%+ e +22%), ALVO TRAVADO convoca todos contra o líder!',
            },
            rivalry_leader_hit: {
                title: 'Líder Atingido',
                text: 'Verde captura o líder Vermelho e dispara LÍDER DESTRONADO!',
            },
            rivalry_grudge_payback: {
                title: 'Revanche da Rixa',
                text: 'Quem foi capturado guarda rixa. Capturar de volta aciona REVANCHE!',
            },
        },
        rule_turn_timer: {
            timer_colors_calm: {
                title: 'Anel do Tempo: Verde',
                text: 'Com timer (60s, 90s ou 120s), sobra tempo fica verde (sem travar).',
            },
            timer_warning_critical: {
                title: 'Âmbar e Vermelho',
                text: 'Abaixo de 25s fica âmbar; abaixo de 10s pisca vermelho nesta prévia.',
            },
            timer_gul_autopass: {
                title: 'Tempo Esgotado no Gul',
                text: 'Se o tempo acabar em Gul ou Passar, o jogo escolhe PASSAR sozinho.',
            },
        },
    },
    ru: {
        howto_basics: {
            basics_base_yard: {
                title: 'Ваша база',
                text: 'У каждого игрока 4 фишки на базе. Выбросьте 6, чтобы выйти.',
            },
            basics_roll_six: {
                title: 'Бросок двух кубиков',
                text: 'В свой ход бросайте оба. У Красного 6 и 3 — выход открыт.',
            },
            basics_exit_base: {
                title: 'Выход на старт',
                text: 'За 6 выведите фишку на цветной старт — это безопасная клетка.',
            },
            basics_capture_enemy: {
                title: 'Взятие и доп. ход',
                text: 'За 3 сбейте Зелёного: он вернётся на базу, а вы получите +1 ход!',
            },
            basics_safe_star: {
                title: 'Звёздные клетки',
                text: 'Звёзды защищают все фишки на них. Сбить вас здесь нельзя.',
            },
            basics_home_stretch: {
                title: 'Цветной путь домой',
                text: 'После круга войдите на цветной путь — врагам сюда вход закрыт.',
            },
            basics_center_home: {
                title: 'Центр и победа',
                text: 'Доведите все 4 фишки на цветной путь или в Центр (56) для победы!',
            },
        },
        rule_exit_double6: {
            exit_need_six: {
                title: 'Нужна 6 для выхода',
                text: 'Выпали 4 и 2 — шестёрки нет. Фишки на базе ждут хотя бы одну 6.',
            },
            exit_single_six: {
                title: 'Одна 6 — одна фишка',
                text: 'Одна 6 выводит 1 фишку на старт, затем тратится 3. Без доп. броска.',
            },
            exit_roll_double6: {
                title: 'Дубль 6!',
                text: 'Дубль 6 выводит сразу две фишки и даёт дополнительный ход.',
            },
            exit_deploy_two: {
                title: 'Вывод двух фишек',
                text: 'Обе шестёрки сразу выводят две фишки Красного на старт.',
            },
            exit_unlimited_bonus: {
                title: 'Безлимитный дубль 6',
                text: 'Каждый дубль 6 даёт ещё один бросок — без лимита в 3 раза подряд!',
            },
        },
        rule_capture_bonus: {
            cap_safe_vs_open: {
                title: 'Звёзды и открытые клетки',
                text: 'Жёлтый в безопасности на звезде (8), а Зелёный открыт на клетке 9.',
            },
            cap_roll_five: {
                title: 'Обязательное взятие',
                text: 'У Красного 5 и 2. Зелёный в 5 шагах на открытой клетке — бейте!',
            },
            cap_land_and_return: {
                title: 'Взятие и возврат',
                text: 'Красный бьёт Зелёного пятёркой, шлёт на базу и получает доп. ход.',
            },
            cap_bonus_roll: {
                title: 'Остаток и бонус-бросок',
                text: 'Потратив оставшуюся 2, Красный сразу делает бонусный бросок!',
            },
        },
        rule_poora_total: {
            poora_roll_4_2: {
                title: 'Правило полной суммы',
                text: 'До Центра 7 шагов, выпали 4 и 2. Нужно сыграть оба, если есть путь.',
            },
            poora_single_blocked: {
                title: 'Нельзя терять второй кубик',
                text: 'Ход на 4 (до 53) блокирует 2; ход на 2 (до 51) блокирует 4!',
            },
            poora_combined_sprint: {
                title: 'Сумма кубиков (4 + 2 = 6)',
                text: 'Двойной тап двинет фишку на 6 шагов до 55, потратив оба кубика.',
            },
            poora_pair_order: {
                title: 'Две фишки и порядок',
                text: 'Фишки на 52 и 54, выпали 3 и 2. Лишь один порядок потратит оба.',
            },
            poora_spend_both: {
                title: 'Используйте оба кубика',
                text: '1-я фишка идёт на 3 (55), 2-я — на 2 в Центр (56). Без потерь!',
            },
        },
        rule_safe_squares: {
            safe_start_squares: {
                title: 'Цветные клетки старта',
                text: 'Стартовая клетка каждого цвета безопасна — сбить на ней нельзя.',
            },
            safe_star_squares: {
                title: 'Звёзды защиты (★)',
                text: '4 звезды на трассе защищают все фишки — и свои, и чужие.',
            },
            safe_shared_landing: {
                title: 'Вместе без взятия',
                text: 'Красный идёт на 4 к Зелёному на звезду. Обе фишки стоят в мире.',
            },
            safe_hostile_start: {
                title: 'Чужой старт безопасен',
                text: 'Красный стал на старт Зелёного! Любой старт защищает всех.',
            },
            safe_home_stretch: {
                title: 'Цветной путь домой',
                text: 'На своём цветном пути (51–56) врагов нет — полная защита.',
            },
        },
        rule_pairs_stacks: {
            stack_one_token: {
                title: '1 фишка: открытая цель',
                text: 'Одинокая фишка без щита: 1 враг сразу сбивает её на базу.',
            },
            stack_two_pair_shield: {
                title: '2 фишки: защита парой',
                text: 'Две свои фишки образуют пару. Один враг (1 на 2) не собьёт их.',
            },
            stack_two_pair_attack: {
                title: '2 на 2: пробой пары',
                text: 'Первая ждёт на паре, вторая подходит — 2 на 2 сбивают обеих!',
            },
            stack_three_odd_one_out: {
                title: '3 фишки: уязвима 3-я',
                text: 'Пара защищена, а лишняя 3-я открыта — 1 враг собьёт только её!',
            },
            stack_four_safe_vs_three: {
                title: '4 фишки: двойной щит',
                text: 'Две пары сразу. Даже 3 атакующих (3 на 4) не собьют ни одной.',
            },
            stack_four_need_four: {
                title: '4 на 4: полное взятие',
                text: 'Четвёртая фишка пробивает обе пары — вся стопка летит на базу!',
            },
        },
        rule_abandoned_pair: {
            aband_contested_pair: {
                title: 'Спорная пара под врагом',
                text: 'Красный держит пару на 15 рядом с Зелёным. Пока вдвоём — щит.',
            },
            aband_split_move: {
                title: 'Партнёр остался один',
                text: 'Красный уводит одну фишку (4 и 2). Оставшаяся теряет защиту пары.',
            },
            aband_turn_end_forfeit: {
                title: 'Возврат брошенной фишки',
                text: 'В конце хода одинокая фишка под врагом уходит на базу (без бонуса).',
            },
            aband_how_to_stay_safe: {
                title: 'Как избежать потери',
                text: 'Уводите обе вместе (как 4 и 4) или сначала сбейте врага.',
            },
        },
        rule_capture_quota_penalty: {
            quota_roll_obligations: {
                title: 'Обязательная квота взятий',
                text: 'Каждое возможное взятие идёт в квоту. У Красного 2 на 5 и 2!',
            },
            quota_two_captures_needed: {
                title: 'Учитываются все шансы',
                text: 'Обе фишки (5 и 2) грозят Зелёному. Пропуск грозит штрафом.',
            },
            quota_skip_warning: {
                title: 'Предупреждение о пропуске',
                text: 'Обход взятия откроет окно: вернуться или продолжить на свой риск.',
            },
            quota_continue_miss: {
                title: 'Игнорирование квоты',
                text: 'Если нажать «Продолжить», пропущенный ход сначала завершится.',
            },
            quota_penalty_popup: {
                title: 'Штрафной возврат',
                text: 'В конце хода фишки-нарушители мигают и отправляются на базу!',
            },
            quota_double_capture_win: {
                title: 'Заберите оба и бонус',
                text: 'Выполнив квоту, вы избегаете штрафа и получаете доп. ход!',
            },
        },
        rule_save_your_token: {
            save_incoming_attack: {
                title: 'Угроза Красному',
                text: 'У Зелёного 3 и 1 — он рядом. В локальной игре и с ИИ есть щит!',
            },
            save_popup_frozen: {
                title: 'Спасите фишку (12с)',
                text: 'Окно даёт 2 / 2 щита и 12с (заморожено). Нажмите бесплатный щит.',
            },
            save_free_used: {
                title: 'Спасена щитом!',
                text: 'Осталось 1 / 2 щита. Взятие отменено, Зелёный без доп. хода!',
            },
            save_no_bonus_turn: {
                title: 'Атакующему без бонуса',
                text: 'Зелёный тратит оставшуюся 1 и передаёт ход. Красный цел на 42.',
            },
        },
        rule_gul_or_pass: {
            gul_lone_runner: {
                title: 'Одна активная фишка',
                text: 'У Красного 1 фишка на 52 и 3 на базе. С 3 и 1 она дойдёт до 56.',
            },
            gul_prompt_open: {
                title: 'В центр или пас?',
                text: 'Перед Центром выбор: в центр (+1 ход) или пас, чтобы остаться.',
            },
            gul_pass_result: {
                title: 'Пас и авто-пас',
                text: 'ПАС оставит Красного на 52 и потратит кубики. Таймер тоже пасует!',
            },
            gul_final_token_seed: {
                title: '4-я победная фишка',
                text: '3 фишки уже в Центре, одна на 52 с 3 и 1 — это финал игры!',
            },
            gul_final_no_prompt_win: {
                title: 'Финал без вопроса',
                text: '4-я фишка сразу побеждает без окна Gul / Пас! (демо-просмотр)',
            },
        },
        rule_lucky7_and_wish: {
            lucky7_eligible: {
                title: 'Когда активна Семёрка',
                text: 'Нет фишек на открытой трассе и есть на базе — сумма 7 станет 6+6!',
            },
            lucky7_convert_popup: {
                title: '4 + 3 стали 6 + 6!',
                text: 'Красный выбросил 4 и 3 (сумма 7). Кубики сразу стали дублем 6!',
            },
            wish_pill_cooldown: {
                title: 'Желание: пауза 4 броска',
                text: 'Любая пара кроме 6+6. Выбор запускает ожидание в 4 броска.',
            },
            wish_pill_ready: {
                title: 'Желание готово (1x)',
                text: 'Через 4 броска кнопка откроется (демо-просмотр без рекламы).',
            },
            wish_pill_locked: {
                title: 'Закрыто: исчерпано',
                text: 'После использования в матче Желание блокируется до новой игры.',
            },
        },
        rule_colored_path_win: {
            colwin_almost_there: {
                title: 'Победа на цветном пути',
                text: 'Не нужно все на 56 — все 4 фишки на 51–56 сразу дают победу!',
            },
            colwin_enter_colored_path: {
                title: '4-я фишка на пути',
                text: 'Красный объединяет 2 и 3 (49 → 54). Все 4 на пути: 54, 52, 56, 56!',
            },
            colwin_instant_demo_win: {
                title: 'Демо-поздравление',
                text: 'Все фишки на 51+, Красный победил! Статистика не меняется.',
            },
        },
        rule_rivalry: {
            rivalry_heat_tier: {
                title: 'Накал погони (58%+)',
                text: 'На 58%+ (или 35%+ с отрывом 15%+) включается накал — враги жмут!',
            },
            rivalry_dethrone_tier: {
                title: 'Свержение (78%+)',
                text: 'На 78%+ (или 55%+ с +22%) баннер зовёт всех остановить лидера!',
            },
            rivalry_leader_hit: {
                title: 'Удар по лидеру',
                text: 'Зелёный сбивает Красного — гремит баннер ЛИДЕР СВЕРГНУТ!',
            },
            rivalry_grudge_payback: {
                title: 'Месть за взятие',
                text: 'Сбитый запоминает обиду. Ответное взятие вызывает РАСПЛАТУ!',
            },
        },
        rule_turn_timer: {
            timer_colors_calm: {
                title: 'Кольцо таймера: зелёный',
                text: 'С таймером (60/90/120с) запас времени зелёный (в демо без пауз).',
            },
            timer_warning_critical: {
                title: 'Жёлтый и мигающий красный',
                text: 'Ниже 25с — жёлтый; ниже 10с мигает красный. В демо шаг не обрывается.',
            },
            timer_gul_autopass: {
                title: 'Авто-пас при таймере',
                text: 'Если время вышло в окне Gul / Пас, игра сама выберет ПАС.',
            },
        },
    },
    de: {
        howto_basics: {
            basics_base_yard: {
                title: 'Deine Basis',
                text: 'Jeder startet mit 4 Figuren in der Basis. Mit einer 6 kommst du raus.',
            },
            basics_roll_six: {
                title: 'Zwei Würfel werfen',
                text: 'Wirf beide Würfel. Rot hat 6 und 3 gewürfelt — eine Figur darf raus.',
            },
            basics_exit_base: {
                title: 'Auf das Startfeld',
                text: 'Die 6 setzt deine Figur aufs farbige Startfeld — ein sicheres Feld.',
            },
            basics_capture_enemy: {
                title: 'Schlagen & Bonuszug',
                text: 'Mit der 3 schlägst du Grün: zurück zur Basis und +1 Bonuszug!',
            },
            basics_safe_star: {
                title: 'Sichere Sternfelder',
                text: 'Sterne schützen jede Figur darauf. Gegner können dort nicht schlagen.',
            },
            basics_home_stretch: {
                title: 'Farbiger Zielweg',
                text: 'Nach einer Runde geht es auf deinen Farbweg — sicher vor Gegnern.',
            },
            basics_center_home: {
                title: 'Zentrum & Sieg',
                text: 'Bringe alle 4 Figuren auf den Farbweg oder ins Zentrum (56) zum Sieg!',
            },
        },
        rule_exit_double6: {
            exit_need_six: {
                title: '6 zum Verlassen nötig',
                text: 'Keine 6 gefallen (4 und 2). Figuren verlassen die Basis nur mit einer 6.',
            },
            exit_single_six: {
                title: 'Eine 6 holt eine raus',
                text: 'Eine 6 stellt 1 Figur auf Start, dann nutzt du die 3. Kein Bonuswurf.',
            },
            exit_roll_double6: {
                title: 'Doppel-6 gewürfelt!',
                text: 'Doppel-6 holt zwei Figuren zugleich raus und gibt einen Bonuszug.',
            },
            exit_deploy_two: {
                title: 'Zwei Figuren einsetzen',
                text: 'Beide 6er stellen zwei weitere rote Figuren gemeinsam aufs Startfeld.',
            },
            exit_unlimited_bonus: {
                title: 'Unbegrenzte Doppel-6er',
                text: 'Jede Doppel-6 gibt erneut einen Bonuswurf — ohne 3er-Strafgrenze!',
            },
        },
        rule_capture_bonus: {
            cap_safe_vs_open: {
                title: 'Sterne vs. offene Felder',
                text: 'Gelb steht sicher auf dem Stern (8), Grün offen auf Feld 9.',
            },
            cap_roll_five: {
                title: 'Pflichtschlag gewürfelt',
                text: 'Rot wirft 5 und 2. Grün ist 5 Felder weit offen — Schlagen ist Pflicht!',
            },
            cap_land_and_return: {
                title: 'Schlagen & Zurück',
                text: 'Rot schlägt Grün mit der 5, schickt ihn heim und bekommt Bonuszug.',
            },
            cap_bonus_roll: {
                title: 'Restzahl & Bonuswurf',
                text: 'Nach der übrigen 2 wirft Rot sofort seinen verdienten Bonuswurf!',
            },
        },
        rule_poora_total: {
            poora_roll_4_2: {
                title: 'Alle-Würfel-Regel',
                text: '7 Felder vorm Zentrum fallen 4 und 2. Spiele beide, wenn möglich.',
            },
            poora_single_blocked: {
                title: 'Restwürfel darf nicht verfallen',
                text: 'Nur 4 (auf 53) sperrt die 2; nur 2 (auf 51) sperrt die 4!',
            },
            poora_combined_sprint: {
                title: 'Summe nutzen (4 + 2 = 6)',
                text: 'Doppeltippen zieht 6 Felder auf 55 und verbraucht beide Würfel.',
            },
            poora_pair_order: {
                title: 'Zwei Figuren & Reihenfolge',
                text: 'Figuren auf 52 und 54 mit 3 und 2. Nur eine Reihenfolge nutzt beide.',
            },
            poora_spend_both: {
                title: 'Beide Würfel spielen',
                text: 'Figur 1 nutzt 3 auf 55, Figur 2 nutzt 2 ins Zentrum (56). Perfekt!',
            },
        },
        rule_safe_squares: {
            safe_start_squares: {
                title: 'Farbige Startfelder',
                text: 'Jedes farbige Startfeld ist sicher — niemand wird dort geschlagen.',
            },
            safe_star_squares: {
                title: 'Sichere Sternfelder (★)',
                text: 'Die 4 Sterne schützen alle Figuren — eigene wie gegnerische.',
            },
            safe_shared_landing: {
                title: 'Teilen ohne Schlagen',
                text: 'Rot zieht 4 auf den Stern zu Grün. Beide stehen friedlich zusammen.',
            },
            safe_hostile_start: {
                title: 'Gegner-Start ist sicher',
                text: 'Rot landet auf Grüns Start! Jeder Start schützt alle Farben.',
            },
            safe_home_stretch: {
                title: 'Farbiger Zielweg',
                text: 'Im eigenen Farbweg (51–56) darf kein Gegner hinein — 100 % sicher.',
            },
        },
        rule_pairs_stacks: {
            stack_one_token: {
                title: '1 Figur: ungeschützt',
                text: 'Eine einzelne Figur hat keinen Schild. 1 Gegner schlägt sie sofort.',
            },
            stack_two_pair_shield: {
                title: '2 Figuren: sicheres Paar',
                text: '2 gleiche Figuren bilden ein Paar. 1 Angreifer (1 vs 2) bricht es nicht.',
            },
            stack_two_pair_attack: {
                title: '2 vs 2: Paar brechen',
                text: 'Rots erste Figur steht schon da, die zweite kommt — beide Grün fallen!',
            },
            stack_three_odd_one_out: {
                title: '3 Figuren: nur 3. offen',
                text: '2 bleiben als Paar sicher, 1 Angreifer schlägt nur die 3. Figur!',
            },
            stack_four_safe_vs_three: {
                title: '4 Figuren: Doppelschild',
                text: '2 volle Paare. Selbst 3 Angreifer (3 vs 4) schlagen keine einzige.',
            },
            stack_four_need_four: {
                title: '4 vs 4: ganzer Stapel',
                text: 'Die 4. Figur bricht beide Paare — alle 4 Gegner müssen zur Basis!',
            },
        },
        rule_abandoned_pair: {
            aband_contested_pair: {
                title: 'Paar neben Gegner',
                text: 'Rot hält auf 15 ein Paar bei Grün. Zusammen bleiben beide geschützt.',
            },
            aband_split_move: {
                title: 'Partner allein lassen',
                text: 'Rot zieht eine Figur mit 4 und 2 weg. Die andere verliert den Schutz.',
            },
            aband_turn_end_forfeit: {
                title: 'Verlust am Zugende',
                text: 'Eine allein beim Gegner gelassene Figur geht zur Basis (kein Bonus).',
            },
            aband_how_to_stay_safe: {
                title: 'So bleibst du sicher',
                text: 'Zieh beide zusammen weg (etwa 4 und 4) oder schlag zuerst.',
            },
        },
        rule_capture_quota_penalty: {
            quota_roll_obligations: {
                title: 'Pflichtschlag-Quote',
                text: 'Jeder mögliche Schlag zählt. Rot hat 2 Pflichtschläge mit 5 und 2!',
            },
            quota_two_captures_needed: {
                title: 'Alle Chancen zählen',
                text: 'Beide (5 und 2) bedrohen Grün. Auslassen führt zu einer Strafe.',
            },
            quota_skip_warning: {
                title: 'Schlagpflicht-Warnung',
                text: 'Überspringen warnt: Zurück zum Schlag oder auf eigenes Risiko weiter.',
            },
            quota_continue_miss: {
                title: 'Quote ignoriert',
                text: 'Bei „Fortfahren“ endet erst der übersprungene Zug vor der Strafe.',
            },
            quota_penalty_popup: {
                title: 'Strafe zurück zur Basis',
                text: 'Am Zugende blinkt jede betroffene Figur und muss heim zur Basis!',
            },
            quota_double_capture_win: {
                title: 'Schlagen lohnt sich',
                text: 'Alle Pflichtschläge vermeiden Strafen und geben einen Bonuszug!',
            },
        },
        rule_save_your_token: {
            save_incoming_attack: {
                title: 'Schlag droht Rot',
                text: 'Grün würfelt 3 und 1 hinter Rot. Lokal/gegen KI schützt ein Schild!',
            },
            save_popup_frozen: {
                title: 'Figur retten (12s)',
                text: 'Fenster zeigt 2 / 2 Schilde und 12s (pausiert). Tippe gratis retten.',
            },
            save_free_used: {
                title: 'Gratis gerettet!',
                text: '1 / 2 Schilde übrig. Schlag blockiert, Grün erhält keinen Bonus!',
            },
            save_no_bonus_turn: {
                title: 'Kein Bonus für Grün',
                text: 'Grün spielt die letzte 1 und gibt ab. Rot bleibt sicher auf Feld 42.',
            },
        },
        rule_gul_or_pass: {
            gul_lone_runner: {
                title: 'Einzige aktive Figur',
                text: 'Rot hat 1 Figur auf 52 und 3 in der Basis. 3 und 1 erreichen 56.',
            },
            gul_prompt_open: {
                title: 'Gul oder Passen?',
                text: 'Vor dem Zentrum wählst du: GUL (+1 Zug) oder PASSEN auf der Bahn.',
            },
            gul_pass_result: {
                title: 'Passen & Auto-Passen',
                text: 'PASSEN bleibt auf 52 und nutzt beide Würfel. Zeitablauf passt auch!',
            },
            gul_final_token_seed: {
                title: '4. und letzte Figur',
                text: '3 Figuren sind schon im Zentrum, 1 auf 52 mit 3 und 1 — der Siegzug!',
            },
            gul_final_no_prompt_win: {
                title: 'Letzte ohne Abfrage',
                text: 'Die 4. Figur siegt direkt ohne Gul-Abfrage! (nur Demo-Vorschau)',
            },
        },
        rule_lucky7_and_wish: {
            lucky7_eligible: {
                title: 'Wann Glückssieben zählt',
                text: 'Keine Figur auf freier Bahn & mindestens 1 in Basis: 7 wird zu 6+6!',
            },
            lucky7_convert_popup: {
                title: '4 + 3 wird zu 6 + 6!',
                text: 'Rot wirft 4 und 3 (Summe 7). Die Würfel werden sofort zu Doppel-6!',
            },
            wish_pill_cooldown: {
                title: 'Wunsch: 4 Würfe warten',
                text: 'Wähle jedes Paar außer 6+6. Ändern startet 4 Würfe Wartezeit.',
            },
            wish_pill_ready: {
                title: 'Wunsch bereit (1x)',
                text: 'Nach 4 Würfen bereit — hier nur Vorschau ohne Werbung oder Kauf.',
            },
            wish_pill_locked: {
                title: 'Gesperrt: aufgebraucht',
                text: 'Nach einmaliger Nutzung bleibt Wunsch bis zur nächsten Partie zu.',
            },
        },
        rule_colored_path_win: {
            colwin_almost_there: {
                title: 'Ziel: Farbweg-Sieg',
                text: 'Alle 4 Figuren auf dem Farbweg (51–56) reichen sofort zum Sieg!',
            },
            colwin_enter_colored_path: {
                title: '4. Figur im Farbweg',
                text: 'Rot sprintet mit 2+3 von 49 auf 54. Alle 4 auf 54, 52, 56, 56!',
            },
            colwin_instant_demo_win: {
                title: 'Demo-Siegesvorschau',
                text: 'Alle 4 ab Feld 51 — Rot siegt sofort! Kein Ranglisten-Update.',
            },
        },
        rule_rivalry: {
            rivalry_heat_tier: {
                title: 'Druckphase (58%+)',
                text: 'Ab 58 % (oder 35 % + 15 % Vorsprung) machen Gegner richtig Druck!',
            },
            rivalry_dethrone_tier: {
                title: 'Entthronen (78%+)',
                text: 'Ab 78 % (oder 55 % + 22 %) ruft ZIEL ERFASST alle zum Konter auf!',
            },
            rivalry_leader_hit: {
                title: 'Führenden gestoppt',
                text: 'Grün schlägt Rot — FÜHRENDEN ENTTHRONT feuert alle Rivalen an!',
            },
            rivalry_grudge_payback: {
                title: 'Revanche-Treffer',
                text: 'Ein Schlag hinterlässt Groll. Der Gegenschlag zündet REVANCHE!',
            },
        },
        rule_turn_timer: {
            timer_colors_calm: {
                title: 'Timer-Ring: Grün',
                text: 'Mit Timer (60s/90s/120s) ist viel Zeit grün (in der Demo frei).',
            },
            timer_warning_critical: {
                title: 'Orange & rotes Blinken',
                text: 'Unter 25s orange, unter 10s blinkt es rot. In der Demo läuft nichts ab.',
            },
            timer_gul_autopass: {
                title: 'Auto-Passen bei Zeitende',
                text: 'Läuft die Zeit bei Gul oder Passen ab, wählt das Spiel PASSEN.',
            },
        },
    },
};
