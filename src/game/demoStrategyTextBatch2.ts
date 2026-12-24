// Strategy lesson captions and menu metadata for zh, pt, ru, de, it, tr, id (4-Way only).

import type { DemoStrategySeedId } from './demoLessonData';
import type { DemoLessonStepDict } from './demoLessonText';
import type { DemoStrategyMetaText } from './demoStrategyTextEn';

export type StrategyBatch2Lang = 'zh' | 'pt' | 'ru' | 'de' | 'it' | 'tr' | 'id';

export const DEMO_STRATEGY_TEXT_BATCH2: Record<
    StrategyBatch2Lang,
    Record<DemoStrategySeedId, DemoLessonStepDict>
> = {
    zh: {
        strat_safe_opening: {
            strat_safe_starts_stars: { title: '停在安全格', text: '起点格和星格保护棋子不被吃。危险时尽量停在这些格上。' },
            strat_safe_home_path: { title: '彩色终点道避险', text: '进入彩色道(51–56)后无人能吃你，是最安全区域。' },
            strat_open_deploy_fast: { title: '掷出6快出子', text: '开局每逢6立即出子，棋子越多选择与额外回合越多。' },
            strat_open_spread_vs_stack: { title: '分散或组对子', text: '分散方便吃子进攻，或两子同格组成安全对子。' },
        },
        strat_two_dice_poora: {
            strat_dice_split_move: { title: '合理分配两骰', text: '把两颗骰子分给两子，一子推进、一子避险。' },
            strat_dice_double_tap_sprint: { title: '双击合骰冲刺', text: '双击棋子合并两骰步数，越过危险或直落星格。' },
            strat_dice_poora_plan: { title: '规划 Poora-Total', text: 'Poora-Total 要求尽量用完两骰，先核对两种顺序。' },
            strat_dice_poora_execute: { title: '合骰稳进安全道', text: '合并4+2稳稳进入彩色道，不浪费任何一颗骰子。' },
        },
        strat_captures_targets: {
            strat_cap_scan_first: { title: '先扫瞄可吃目标', text: '先查看所有必吃机会再求稳，漏吃会触发罚回。' },
            strat_cap_pick_furthest: { title: '优先吃最远对手', text: '只需吃一子时，优先吃进度最远的对手，损失最大。' },
            strat_cap_two_in_one: { title: '单回合双吃', text: '若两骰可分别吃两子，必须都吃，注意分配顺序。' },
            strat_cap_local_shield: { title: '留意本地2x护盾', text: '本地/VS AI 对局对手有2次 Save Your Token 可挡吃。' },
        },
        strat_defence_stacks: {
            strat_def_pair_shield: { title: '对子挡单敌', text: '两枚己方棋子同格成对子，单枚敌子无法吃掉。' },
            strat_def_avoid_three_stack: { title: '避开3子堆叠', text: '3子堆叠多出一枚落单子，单敌可将其踢回基地。' },
            strat_def_four_stack_wall: { title: '4子铁壁防守', text: '4子构成两对护盾，即使3枚敌子合击也难突破。' },
            strat_def_contested_escape: { title: '别拆开争抢对子', text: '有敌子共格时应双子同撤，单拆会罚回落单子。' },
        },
        strat_leader_dethrone: {
            strat_lead_play_safe: { title: '领先时减少冒进', text: '大领先时别贪吃，将棋子藏进起点、星格与彩色道。' },
            strat_lead_heat_tier: { title: '留意 Heat (58%+)', text: '58%+(或领先15%+时35%+)触发 Heat，对手集火追击。' },
            strat_lead_dethrone_tier: { title: '防备 Dethrone (78%+)', text: '78%+(或领先22%+时55%+)触发 Dethrone，各对手都会各自优先阻击你。' },
            strat_lead_strike_leader: { title: '打击领先者', text: '落后时先打暴露的领先者棋子，再顾及远敌。各自单打独斗，没有队伍。' },
        },
        strat_penalty_purpose: {
            strat_pen_cost_check: { title: '衡量漏吃惩罚', text: '跳过必吃会把违规棋子送回基地，通常吃子更赚。' },
            strat_pen_warning_shield: { title: '看清警示弹窗', text: '受罚前会弹出提示，继续前先复核哪颗骰子必吃。' },
            strat_pen_when_forfeit: { title: '极少数主动放弃', text: '仅当牺牲新子能保住冲线主子时，才考虑主动吃罚。' },
        },
        strat_lucky7_wish: {
            strat_lucky7_setup: { title: '保留 Lucky 7 机会', text: '外圈无子且基地有1+子时，点数和7会自动变成6+6。' },
            strat_wish_plan_cooldown: { title: '提前启动4轮冷却', text: '设定或修改 Lucky Wish 触发4轮冷却，需提前锁定。' },
            strat_wish_timing_ready: { title: '把心愿留给关键刻', text: '每局仅一次 Lucky Wish，留给关键吃子或终点56。' },
        },
        strat_endgame_gul: {
            strat_end_fourth_guard: { title: '守护最后一枚棋子', text: '用星格和精准双击规划护送第4子安全冲刺终点。' },
            strat_end_gul_vs_pass: { title: 'Gul or Pass 抉择', text: 'GUL 让单子进56并获额外回合；PASS 留在彩道保稳。' },
            strat_end_win_skips_gul: { title: '夺冠跳过弹窗', text: '第4子恰好落入56时跳过询问，直接判定获胜。' },
        },
        strat_timer_guide_t20: {
            strat_timer_pause_tip: { title: '掌控回合计时', text: '60s/90s/120s 计时下先定吃子与防守，避免超时自动过。' },
            strat_common_mistakes: { title: '避开常见失误', text: '别留3子堆、别拆争抢对子、别忘 Poora-Total 与领跑者。' },
            strat_quick_decision: { title: '快速决策清单', text: '1)必吃 2)护主与对子 3)Poora-Total 4)冲刺进家。' },
            strat_think_t20: { title: '用 T20 节奏打法', text: '4-Way(红→绿→黄→青，终点56)重节奏：快出子、快收官。' },
        },
    },

    pt: {
        strat_safe_opening: {
            strat_safe_starts_stars: { title: 'Use casas seguras', text: 'Partidas e estrelas protegem todas as peças. Termine jogadas expostas nelas.' },
            strat_safe_home_path: { title: 'Abrigo do caminho final', text: 'No seu caminho colorido (51–56), nenhum rival pode capturar você.' },
            strat_open_deploy_fast: { title: 'Saia rápido com 6', text: 'Use cada 6 inicial para sair da base. Mais peças geram bloqueios e bônus.' },
            strat_open_spread_vs_stack: { title: 'Espalhe ou forme Par', text: 'Espalhe para buscar capturas, ou junte duas peças num Par protegido.' },
        },
        strat_two_dice_poora: {
            strat_dice_split_move: { title: 'Divida os dois dados', text: 'Separe os dados entre duas peças para avançar uma e proteger outra.' },
            strat_dice_double_tap_sprint: { title: 'Arrancada de toque duplo', text: 'Dê toque duplo para somar os dados e saltar direto para uma estrela.' },
            strat_dice_poora_plan: { title: 'Planeje o Poora-Total', text: 'Poora-Total exige usar os dois dados quando possível. Teste as ordens antes.' },
            strat_dice_poora_execute: { title: 'Entre em segurança', text: 'A soma 4+2 leva esta peça ao caminho colorido sem desperdiçar dados.' },
        },
        strat_captures_targets: {
            strat_cap_scan_first: { title: 'Busque capturas primeiro', text: 'Antes de jogar seguro, confira toda captura obrigatória para evitar pena.' },
            strat_cap_pick_furthest: { title: 'Capture o mais avançado', text: 'Com uma captura exigida, derrube o rival mais à frente para tirar mais progresso.' },
            strat_cap_two_in_one: { title: 'Duas capturas no turno', text: 'Se houver duas capturas separadas, faça ambas dividindo os dados.' },
            strat_cap_local_shield: { title: 'Conte com escudo 2x', text: 'No Local / VS AI, o rival pode bloquear 2 capturas com Save Your Token.' },
        },
        strat_defence_stacks: {
            strat_def_pair_shield: { title: 'Par barra peça solta', text: 'Duas peças amigas formam um Par que um único atacante não captura.' },
            strat_def_avoid_three_stack: { title: 'Evite pilha de 3', text: 'Uma pilha de 3 deixa uma peça exposta que um atacante envia à base.' },
            strat_def_four_stack_wall: { title: 'Muralha de 4 peças', text: 'Quatro peças formam dois Pares. Nem três atacantes juntos conseguem quebrar.' },
            strat_def_contested_escape: { title: 'Não quebre Par disputado', text: 'Com rival junto, mova as duas peças juntas; separar perde a isolada.' },
        },
        strat_leader_dethrone: {
            strat_lead_play_safe: { title: 'Na frente? Jogue seguro', text: 'Com boa vantagem evite riscos e proteja peças em estrelas, Pares e reta.' },
            strat_lead_heat_tier: { title: 'Atenção ao Heat (58%+)', text: 'Heat ativa em 58%+ (ou 35%+ com +15%). Rivais passam a caçar você.' },
            strat_lead_dethrone_tier: { title: 'Prepare-se: Dethrone (78%+)', text: 'Dethrone ativa em 78%+ (ou 55%+ com +22%). Cada rival mira você de forma independente.' },
            strat_lead_strike_leader: { title: 'Ataque o líder', text: 'Se estiver atrás, ataque as peças expostas do líder antes de rivais distantes. Todos jogam só; não há times.' },
        },
        strat_penalty_purpose: {
            strat_pen_cost_check: { title: 'Meça a penalidade', text: 'Pular captura obrigatória devolve sua peça à base. Capturar costuma compensar.' },
            strat_pen_warning_shield: { title: 'Leia o aviso antes', text: 'O aviso aparece antes da pena. Confira qual dado cumpre a cota.' },
            strat_pen_when_forfeit: { title: 'Sacrifício raro', text: 'Só aceite a pena se perder peça nova salvar outra perto da chegada.' },
        },
        strat_lucky7_wish: {
            strat_lucky7_setup: { title: 'Mantenha o Lucky 7 vivo', text: 'Sem peças na pista aberta e 1+ na base, soma 7 vira 6+6 na hora.' },
            strat_wish_plan_cooldown: { title: 'Inicie a espera de 4 turnos', text: 'Definir ou mudar Lucky Wish inicia espera de 4 jogadas. Planeje cedo.' },
            strat_wish_timing_ready: { title: 'Guarde para o auge', text: 'Um Lucky Wish por jogo: use numa captura decisiva ou na meta 56.' },
        },
        strat_endgame_gul: {
            strat_end_fourth_guard: { title: 'Proteja a 4ª peça', text: 'Use estrelas e toque duplo exato para fechar a partida com segurança.' },
            strat_end_gul_vs_pass: { title: 'Estratégia Gul or Pass', text: 'GUL fecha a peça só em 56 (+1 turno). PASS mantém ela segura na reta.' },
            strat_end_win_skips_gul: { title: 'Vitória pula o aviso', text: 'Quando a 4ª peça chega exatamente em 56, você vence imediatamente.' },
        },
        strat_timer_guide_t20: {
            strat_timer_pause_tip: { title: 'Respeite o relógio', text: 'Com 60s, 90s ou 120s defina captura e defesa primeiro contra auto-PASS.' },
            strat_common_mistakes: { title: 'Erros comuns', text: 'Evite pilha de 3, quebrar Par disputado, esquecer Poora-Total e o líder.' },
            strat_quick_decision: { title: 'Checklist rápido', text: '1) Capturas. 2) Líder e Pares. 3) Poora-Total. 4) Arrancar ou entrar.' },
            strat_think_t20: { title: 'Pense T20, não Test', text: 'No 4-Way (Vermelho→Verde→Amarelo→Ciano, meta 56), ritmo forte vence.' },
        },
    },

    ru: {
        strat_safe_opening: {
            strat_safe_starts_stars: { title: 'Занимайте безопасные клетки', text: 'Старты и звёзды защищают фишки от взятия. Заканчивайте ход там.' },
            strat_safe_home_path: { title: 'Укрытие цветной дорожки', text: 'На цветной дорожке (51–56) соперники не могут срубить ваши фишки.' },
            strat_open_deploy_fast: { title: 'Выходите на 6 сразу', text: 'Тратьте ранние шестёрки на вывод фишек: больше вариантов и блоков.' },
            strat_open_spread_vs_stack: { title: 'Разведите или ставьте Пару', text: 'Разводите для атак или держите две фишки вместе под щитом Пары.' },
        },
        strat_two_dice_poora: {
            strat_dice_split_move: { title: 'Делите оба кубика с умом', text: 'Отдайте один кубик передовой фишке, второй — чтобы увести угрозу.' },
            strat_dice_double_tap_sprint: { title: 'Рывок двойным тапом', text: 'Двойной тап складывает кубики: перепрыгните опасность или зайдите на звезду.' },
            strat_dice_poora_plan: { title: 'Думайте о Poora-Total', text: 'Poora-Total требует использовать оба кубика. Проверьте оба порядка хода.' },
            strat_dice_poora_execute: { title: 'Вход в безопасность (4+2)', text: 'Сумма 4+2 выводит фишку на цветную дорожку без потери кубика.' },
        },
        strat_captures_targets: {
            strat_cap_scan_first: { title: 'Сначала ищите взятия', text: 'До безопасных ходов проверьте обязательные взятия, чтобы не получить штраф.' },
            strat_cap_pick_furthest: { title: 'Бейте самого дальнего', text: 'При одном обязательном взятии рубите самую продвинутую фишку врага.' },
            strat_cap_two_in_one: { title: 'Два взятия за ход', text: 'Если доступны два разных взятия, выполните оба, разделив кубики.' },
            strat_cap_local_shield: { title: 'Учитывайте щит 2x', text: 'В Local / VS AI соперник может 2 раза спасти фишку через Save Your Token.' },
        },
        strat_defence_stacks: {
            strat_def_pair_shield: { title: 'Пара держит одиночку', text: 'Две свои фишки образуют щит: одиночный враг не сможет их срубить.' },
            strat_def_avoid_three_stack: { title: 'Избегайте тройки', text: 'В тройке одна фишка без пары — одиночный враг отправит её на базу.' },
            strat_def_four_stack_wall: { title: 'Стена из 4 фишек', text: 'Четыре фишки — это две Пары. Даже трое врагов не пробьют стену.' },
            strat_def_contested_escape: { title: 'Не бросайте спорную Пару', text: 'Под врагом уводите обе фишки сразу, иначе одиночка сгорит на базе.' },
        },
        strat_leader_dethrone: {
            strat_lead_play_safe: { title: 'Лидируете? Меньше риска', text: 'При большом отрыве прячьте фишки на стартах, звёздах, в Парах и дорожке.' },
            strat_lead_heat_tier: { title: 'Следите за Heat (58%+)', text: 'Heat включается на 58%+ (или 35%+ при +15%). Враги начинают охоту.' },
            strat_lead_dethrone_tier: { title: 'Ждите Dethrone (78%+)', text: 'Dethrone включается на 78%+ (или 55%+ при +22%). Каждый соперник сам нацелен на вас.' },
            strat_lead_strike_leader: { title: 'Бейте лидера', text: 'Отставая, бейте открытые фишки лидера раньше дальних соперников. Каждый играет сам; команд нет.' },
        },
        strat_penalty_purpose: {
            strat_pen_cost_check: { title: 'Оцените цену штрафа', text: 'Пропуск обязательного взятия возвращает фишку на базу. Обычно лучше бить.' },
            strat_pen_warning_shield: { title: 'Читайте предупреждение', text: 'Окно предупредит перед штрафом. Проверьте, какой кубик нужен.' },
            strat_pen_when_forfeit: { title: 'Редкий осознанный штраф', text: 'Теряйте свежую фишку лишь ради спасения почти финиширующей.' },
        },
        strat_lucky7_wish: {
            strat_lucky7_setup: { title: 'Берегите шанс Lucky 7', text: 'Без фишек на открытой дорожке и с 1+ на базе сумма 7 даст 6+6.' },
            strat_wish_plan_cooldown: { title: 'Заранее ставьте паузу 4 хода', text: 'Выбор или смена Lucky Wish даёт перезарядку 4 броска. Ставьте заранее.' },
            strat_wish_timing_ready: { title: 'Берегите для ключевого хода', text: 'Один Lucky Wish за матч: оставьте под важное взятие или финиш 56.' },
        },
        strat_endgame_gul: {
            strat_end_fourth_guard: { title: 'Берегите 4-ю фишку', text: 'Используйте звёзды и точный двойной тап, чтобы безопасно закончить.' },
            strat_end_gul_vs_pass: { title: 'Выбор Gul or Pass', text: 'GUL ставит одиночку в 56 с бонусом. PASS оставляет её на дорожке.' },
            strat_end_win_skips_gul: { title: 'Победа без вопроса', text: 'Точный вход 4-й фишки в 56 пропускает окно и сразу приносит победу.' },
        },
        strat_timer_guide_t20: {
            strat_timer_pause_tip: { title: 'Следите за таймером', text: 'При 60/90/120 с сначала ищите взятие и защиту, избегая авто-PASS.' },
            strat_common_mistakes: { title: 'Частые ошибки', text: 'Не стройте тройки, не рвите спорные Пары, помните Poora-Total и лидера.' },
            strat_quick_decision: { title: 'Быстрый чеклист', text: '1) Взятия. 2) Защита и Пары. 3) Poora-Total. 4) Рывок или финиш.' },
            strat_think_t20: { title: 'Играйте как T20', text: 'В 4-Way (Красный→Зелёный→Жёлтый→Голубой, финиш 56) решает высокий темп.' },
        },
    },

    de: {
        strat_safe_opening: {
            strat_safe_starts_stars: { title: 'Sichere Felder nutzen', text: 'Start- und Sternfelder schützen jeden Stein. Beende offene Züge dort.' },
            strat_safe_home_path: { title: 'Schutz im Farbpfad', text: 'Auf deinem Farbpfad (51–56) kann dich kein Gegner schlagen.' },
            strat_open_deploy_fast: { title: 'Bei 6 sofort raus', text: 'Nutze jede frühe 6 zum Start. Mehr Steine bringen Blocks und Bonuswürfe.' },
            strat_open_spread_vs_stack: { title: 'Verteilen oder Paar bauen', text: 'Verteile Steine für Schläge oder schütze zwei als sicheres Paar.' },
        },
        strat_two_dice_poora: {
            strat_dice_split_move: { title: 'Beide Würfel klug teilen', text: 'Teile beide Würfel auf zwei Steine: einer zieht vor, einer sichert ab.' },
            strat_dice_double_tap_sprint: { title: 'Doppeltipp-Sprint', text: 'Doppeltippe zum Addieren beider Würfel und springe sicher auf einen Stern.' },
            strat_dice_poora_plan: { title: 'Poora-Total planen', text: 'Poora-Total verlangt beide Würfel, wenn möglich. Prüfe beide Zugfolgen.' },
            strat_dice_poora_execute: { title: 'Sicher in den Pfad', text: 'Zusammen 4+2 ziehen diesen Stein sicher in den Farbpfad ohne Restwürfel.' },
        },
        strat_captures_targets: {
            strat_cap_scan_first: { title: 'Erst Schläge prüfen', text: 'Prüfe vor sicheren Zügen jede Schlagpflicht, sonst droht Strafe.' },
            strat_cap_pick_furthest: { title: 'Weitesten Gegner schlagen', text: 'Bei einem Pflichtschlag wähle den weitesten Gegner für maximalen Verlust.' },
            strat_cap_two_in_one: { title: 'Zwei Schläge in einem Zug', text: 'Gibt es zwei Einzelschläge, musst du beide durch kluges Teilen nehmen.' },
            strat_cap_local_shield: { title: 'Lokalen 2x-Schild einplanen', text: 'In Lokal / VS AI blockt Save Your Token bis zu 2x pro Partie.' },
        },
        strat_defence_stacks: {
            strat_def_pair_shield: { title: 'Paar blockt Einzeltäter', text: 'Zwei eigene Steine bilden ein Paar. Ein einzelner Gegner schlägt es nicht.' },
            strat_def_avoid_three_stack: { title: '3er-Stapel meiden', text: 'Ein 3er lässt einen Stein ungeschützt! Ein Gegner wirft ihn heim.' },
            strat_def_four_stack_wall: { title: '4er-Mauer hält stand', text: 'Vier Steine bilden zwei Paare. Selbst drei Angreifer scheitern.' },
            strat_def_contested_escape: { title: 'Umkämpftes Paar halten', text: 'Steht ein Gegner dabei, bewege beide zusammen — Teilen kostet den Einzelnen.' },
        },
        strat_leader_dethrone: {
            strat_lead_play_safe: { title: 'Vorn? Risiko senken', text: 'Vermeide unnötige Risiken. Parke auf Start, Stern, Paar oder Farbpfad.' },
            strat_lead_heat_tier: { title: 'Heat beachten (58%+)', text: 'Heat startet bei 58%+ (oder 35%+ mit +15%). Gegner jagen dich.' },
            strat_lead_dethrone_tier: { title: 'Dethrone einplanen (78%+)', text: 'Dethrone startet bei 78%+ (oder 55%+ mit +22%). Jeder Gegner jagt dich unabhängig.' },
            strat_lead_strike_leader: { title: 'Spitzenreiter treffen', text: 'Hinten? Greife offene Leader-Steine vor fernen Gegnern an. Jeder spielt allein; es gibt keine Teams.' },
        },
        strat_penalty_purpose: {
            strat_pen_cost_check: { title: 'Strafkosten abwägen', text: 'Ein versäumter Pflichtschlag kostet den Stein. Schlagen ist meist stärker.' },
            strat_pen_warning_shield: { title: 'Warnung genau lesen', text: 'Vor dem Verlust erscheint eine Warnung. Prüfe erst den Pflichtwürfel.' },
            strat_pen_when_forfeit: { title: 'Seltenes Opfer', text: 'Nimm Strafe nur in Kauf, wenn ein neuer Stein einen Zielstein rettet.' },
        },
        strat_lucky7_wish: {
            strat_lucky7_setup: { title: 'Lucky 7 offen halten', text: 'Ohne Steine auf offener Bahn und 1+ in Basis wird Summe 7 zu 6+6.' },
            strat_wish_plan_cooldown: { title: '4-Wurf-Cooldown früh starten', text: 'Lucky Wish ändern löst 4 Würfe Cooldown aus. Stelle früh ein.' },
            strat_wish_timing_ready: { title: 'Für Schlüsselmoment sparen', text: 'Einmal pro Match: nutze Lucky Wish für Top-Schlag oder Ziel 56.' },
        },
        strat_endgame_gul: {
            strat_end_fourth_guard: { title: '4. Stein beschützen', text: 'Schütze den letzten Stein mit Sternen und präzisem Doppeltipp.' },
            strat_end_gul_vs_pass: { title: 'Gul or Pass wählen', text: 'GUL bringt den Einzelstein auf 56 (+Bonus). PASS hält ihn sicher.' },
            strat_end_win_skips_gul: { title: 'Sieg ohne Nachfrage', text: 'Erreicht der 4. Stein genau 56, entfällt die Abfrage — sofortiger Sieg.' },
        },
        strat_timer_guide_t20: {
            strat_timer_pause_tip: { title: 'Zuguhr beachten', text: 'Bei 60s/90s/120s zuerst Schlag & Schutz wählen statt Auto-PASS riskieren.' },
            strat_common_mistakes: { title: 'Typische Fehler meiden', text: 'Keine 3er, kein Paar teilen, Poora-Total und Leader nie vergessen.' },
            strat_quick_decision: { title: 'Schnelle Checkliste', text: '1) Schläge. 2) Schutz & Paare. 3) Poora-Total. 4) Sprint ins Ziel.' },
            strat_think_t20: { title: 'T20 denken, nicht Test', text: 'Im 4-Way (Rot→Grün→Gelb→Cyan, Ziel 56) siegt Tempo: schnell raus & zu.' },
        },
    },

    it: {
        strat_safe_opening: {
            strat_safe_starts_stars: { title: 'Usa caselle sicure', text: 'Partenze e stelle proteggono ogni pedina. Chiudi i turni esposti lì.' },
            strat_safe_home_path: { title: 'Rifugio del percorso colorato', text: 'Nel tuo percorso (51–56) nessun avversario può catturarti.' },
            strat_open_deploy_fast: { title: 'Esci subito con un 6', text: 'Usa ogni 6 iniziale per uscire. Più pedine creano blocchi e bonus.' },
            strat_open_spread_vs_stack: { title: 'Distribuisci o fai Coppia', text: 'Distribuisci per catturare, o tieni due pedine in Coppia sicura.' },
        },
        strat_two_dice_poora: {
            strat_dice_split_move: { title: 'Dividi i due dadi', text: 'Assegna un dado a una pedina per avanzare e l’altro per proteggerne una.' },
            strat_dice_double_tap_sprint: { title: 'Scatto doppio tocco', text: 'Doppio tocco per sommare i dadi e saltare al sicuro su una stella.' },
            strat_dice_poora_plan: { title: 'Pianifica Poora-Total', text: 'Poora-Total richiede di usare entrambi i dadi. Controlla prima gli ordini.' },
            strat_dice_poora_execute: { title: 'Entra sicuro con 4+2', text: 'La somma 4+2 porta la pedina nel percorso senza sprecare dadi.' },
        },
        strat_captures_targets: {
            strat_cap_scan_first: { title: 'Cerca catture prima', text: 'Prima di giocare sicuro controlla ogni cattura obbligatoria per evitare pena.' },
            strat_cap_pick_furthest: { title: 'Colpisci il più avanzato', text: 'Con una cattura richiesta prendi il rivale più avanti per togliere più strada.' },
            strat_cap_two_in_one: { title: 'Doppia cattura in un turno', text: 'Se ci sono due catture separate, esegui entrambe dividendo i dadi.' },
            strat_cap_local_shield: { title: 'Prevedi scudo locale 2x', text: 'In Locale / VS AI il rivale può bloccare 2 catture con Save Your Token.' },
        },
        strat_defence_stacks: {
            strat_def_pair_shield: { title: 'La Coppia ferma i singoli', text: 'Due pedine amiche formano una Coppia che un attaccante solo non prende.' },
            strat_def_avoid_three_stack: { title: 'Evita pile da 3', text: 'Una pila da 3 lascia una pedina scoperta: un solo rivale la rimanda in base.' },
            strat_def_four_stack_wall: { title: 'Muro da 4 pedine', text: 'Quattro pedine formano due Coppie. Neanche tre attaccanti lo rompono.' },
            strat_def_contested_escape: { title: 'Non spezzare Coppia contesa', text: 'Con un rivale sopra muovi entrambe: separare perde la pedina sola.' },
        },
        strat_leader_dethrone: {
            strat_lead_play_safe: { title: 'In testa? Riduci i rischi', text: 'Con ampio margine ripara le pedine su stelle, Coppie e percorso finale.' },
            strat_lead_heat_tier: { title: 'Attento a Heat (58%+)', text: 'Heat scatta al 58%+ (o 35%+ con +15%). I rivali ti prendono di mira.' },
            strat_lead_dethrone_tier: { title: 'Preparati: Dethrone (78%+)', text: 'Dethrone scatta al 78%+ (o 55%+ con +22%). Ogni rivale punta a te autonomamente.' },
            strat_lead_strike_leader: { title: 'Colpisci il leader', text: 'Se sei indietro colpisci le pedine esposte del leader prima dei rivali lontani. Ognuno gioca da solo; niente squadre.' },
        },
        strat_penalty_purpose: {
            strat_pen_cost_check: { title: 'Valuta la penalità', text: 'Saltare una cattura obbligatoria rimanda la pedina in base. Meglio catturare.' },
            strat_pen_warning_shield: { title: 'Leggi l’avviso prima', text: 'Un avviso appare prima della perdita. Ricontrolla il dado obbligatorio.' },
            strat_pen_when_forfeit: { title: 'Sacrificio rarissimo', text: 'Accetta la pena solo se perdere una nuova pedina ne salva una quasi in meta.' },
        },
        strat_lucky7_wish: {
            strat_lucky7_setup: { title: 'Tieni vivo Lucky 7', text: 'Senza pedine sul tracciato aperto e 1+ in base, somma 7 diventa 6+6.' },
            strat_wish_plan_cooldown: { title: 'Avvia prima attesa 4 turni', text: 'Impostare o cambiare Lucky Wish avvia 4 tiri d’attesa. Decidi presto.' },
            strat_wish_timing_ready: { title: 'Tienilo per il momento clou', text: 'Un Lucky Wish a partita: usalo per cattura chiave o traguardo 56.' },
        },
        strat_endgame_gul: {
            strat_end_fourth_guard: { title: 'Proteggi la 4ª pedina', text: 'Usa stelle e doppio tocco esatto per chiudere in sicurezza.' },
            strat_end_gul_vs_pass: { title: 'Scelta Gul or Pass', text: 'GUL porta la pedina sola in 56 (+bonus). PASS la tiene sicura in corsia.' },
            strat_end_win_skips_gul: { title: 'Vittoria senza finestra', text: 'Quando la 4ª pedina arriva esattamente a 56 vinci immediatamente.' },
        },
        strat_timer_guide_t20: {
            strat_timer_pause_tip: { title: 'Rispetta il timer', text: 'Con 60s/90s/120s valuta prima cattura e difesa per evitare auto-PASS.' },
            strat_common_mistakes: { title: 'Errori comuni', text: 'Evita pile da 3, Coppie contese rotte, oblio Poora-Total e leader.' },
            strat_quick_decision: { title: 'Checklist rapida', text: '1) Catture. 2) Leader e Coppie. 3) Poora-Total. 4) Scatto finale.' },
            strat_think_t20: { title: 'Pensa T20, non Test', text: 'In 4-Way (Rosso→Verde→Giallo→Ciano, meta 56) vince il ritmo rapido.' },
        },
    },

    tr: {
        strat_safe_opening: {
            strat_safe_starts_stars: { title: 'Güvenli kareleri kullan', text: 'Başlangıç ve yıldız kareler taşları korur. Açık hamleleri burada bitir.' },
            strat_safe_home_path: { title: 'Renkli yol sığınağı', text: 'Renkli yolunda (51–56) hiçbir rakip seni yakalayamaz.' },
            strat_open_deploy_fast: { title: '6 ile hızla çık', text: 'İlk 6’larda hemen taş çıkar. Daha çok taş engel ve bonus getirir.' },
            strat_open_spread_vs_stack: { title: 'Yay veya Çift kur', text: 'Avlanmak için taşları yay ya da güvenli bir Çift kalkanı kur.' },
        },
        strat_two_dice_poora: {
            strat_dice_split_move: { title: 'İki zarı akıllıca böl', text: 'Bir zarı öndeki taşa, diğerini tehdit altındaki taşı korumaya ayır.' },
            strat_dice_double_tap_sprint: { title: 'Çift dokunuş deparı', text: 'Taşa çift dokunup zarları birleştir; tehlikeyi aş veya yıldıza kon.' },
            strat_dice_poora_plan: { title: 'Poora-Total planla', text: 'Poora-Total mümkünse iki zarı da kullanmanı ister. Sırayı önce kontrol et.' },
            strat_dice_poora_execute: { title: 'Toplamla güvene gir', text: '4+2 toplamı bu taşı tek zar boşa gitmeden renkli yola taşır.' },
        },
        strat_captures_targets: {
            strat_cap_scan_first: { title: 'Önce yakalamalara bak', text: 'Güvenli hamleden önce zorunlu yakalamaları tara; kaçırmak ceza getirir.' },
            strat_cap_pick_furthest: { title: 'En öndekini yakala', text: 'Tek yakalama zorunluysa en çok ilerlemiş rakibi düşür.' },
            strat_cap_two_in_one: { title: 'Tek turda iki yakalama', text: 'İki ayrı yakalama varsa zarları doğru bölüp ikisini de almalısın.' },
            strat_cap_local_shield: { title: 'Yerel 2x kalkanı hesaba kat', text: 'Yerel / VS AI maçında rakip 2 kez Save Your Token ile avı engelleyebilir.' },
        },
        strat_defence_stacks: {
            strat_def_pair_shield: { title: 'Çift tek rakibi durdurur', text: 'Aynı karedeki 2 taş kalkan olur; tek saldırgan onları alamaz.' },
            strat_def_avoid_three_stack: { title: '3’lü yığından kaçın', text: '3’lü yığında bir taş açıkta kalır ve tek rakip onu üsse yollar.' },
            strat_def_four_stack_wall: { title: '4’lü duvar sağlam durur', text: 'Dört taş iki Çift kurar; üç saldırgan birlikte bile kıramaz.' },
            strat_def_contested_escape: { title: 'Çekişmeli Çifti bölme', text: 'Rakip üstündeyse ikisini birlikte çek; bölmek tek kalanı yakar.' },
        },
        strat_leader_dethrone: {
            strat_lead_play_safe: { title: 'Öndeysen riski azalt', text: 'Büyük farkta riskten kaçın; taşları yıldız, Çift ve yola sakla.' },
            strat_lead_heat_tier: { title: 'Heat’e dikkat (58%+)', text: '58%+ (ya da +%15 farkla 35%+) düzeyinde Heat açılır, rakipler yüklenir.' },
            strat_lead_dethrone_tier: { title: 'Dethrone’a hazırlan (78%+)', text: '78%+ (ya da +%22 farkla 55%+) düzeyinde her rakip seni bağımsız olarak kovalar.' },
            strat_lead_strike_leader: { title: 'Lideri vur', text: 'Gerideysen uzak rakiplerden önce liderin açık taşlarını hedefle. Herkes tek oynar; takım yoktur.' },
        },
        strat_penalty_purpose: {
            strat_pen_cost_check: { title: 'Ceza maliyetini ölç', text: 'Zorunlu yakalamayı atlamak taşı üsse yollar. Genelde almak daha iyidir.' },
            strat_pen_warning_shield: { title: 'Uyarı penceresini oku', text: 'Kayıptan önce uyarı açılır. Hangi zarın şart olduğunu doğrula.' },
            strat_pen_when_forfeit: { title: 'Nadir taktik ceza', text: 'Yalnızca yeni taş feda etmek eve yakın taşı kurtarırsa cezayı kabul et.' },
        },
        strat_lucky7_wish: {
            strat_lucky7_setup: { title: 'Lucky 7 şansını koru', text: 'Açık yolda taş yokken üste 1+ varsa toplam 7 otomatik 6+6 olur.' },
            strat_wish_plan_cooldown: { title: '4 atış beklemesini erken aç', text: 'Lucky Wish ayarlamak/değiştirmek 4 atış bekleme başlatır. Erken seç.' },
            strat_wish_timing_ready: { title: 'Büyük ana sakla', text: 'Maçta 1 Lucky Wish hakkın var: kritik av veya 56 girişi için tut.' },
        },
        strat_endgame_gul: {
            strat_end_fourth_guard: { title: '4. taşı koru', text: 'Son taşını yıldızlar ve doğru çift dokunuş planıyla güvenle bitir.' },
            strat_end_gul_vs_pass: { title: 'Gul or Pass seçimi', text: 'GUL tek taşı 56’ya sokar (+bonus); PASS yolda güvenle tutar.' },
            strat_end_win_skips_gul: { title: 'Zaferde pencere atlanır', text: '4. taş tam 56’ya ulaşırsa pencere açılmadan hemen kazanırsın.' },
        },
        strat_timer_guide_t20: {
            strat_timer_pause_tip: { title: 'Sıra sayacını yönet', text: '60s/90s/120s saatte önce av ve güvenliği seç ki otomatik PASS olmasın.' },
            strat_common_mistakes: { title: 'Yaygın hatalar', text: '3’lü yığın, çekişmeli Çift bölme, Poora-Total ve lideri unutma.' },
            strat_quick_decision: { title: 'Hızlı kontrol listesi', text: '1) Avlar. 2) Lider ve Çiftler. 3) Poora-Total. 4) Bitiş deparı.' },
            strat_think_t20: { title: 'Test değil T20 düşün', text: '4-Way’de (Kırmızı→Yeşil→Sarı→Camgöbeği, hedef 56) hızlı tempo kazanır.' },
        },
    },

    id: {
        strat_safe_opening: {
            strat_safe_starts_stars: { title: 'Gunakan petak aman', text: 'Petak start dan bintang melindungi semua bidak. Akhiri langkah terbuka di sana.' },
            strat_safe_home_path: { title: 'Perlindungan jalur warna', text: 'Di jalur warna (51–56), tidak ada lawan yang bisa menangkap bidakmu.' },
            strat_open_deploy_fast: { title: 'Keluar cepat saat 6', text: 'Gunakan tiap angka 6 awal untuk keluar. Lebih banyak bidak berarti opsi.' },
            strat_open_spread_vs_stack: { title: 'Sebar atau buat Pasangan', text: 'Sebar untuk memburu tangkapan, atau bentuk Pasangan aman di satu petak.' },
        },
        strat_two_dice_poora: {
            strat_dice_split_move: { title: 'Bagi dua dadu dengan tepat', text: 'Bagi dadu ke dua bidak: satu maju, satu lagi menjauh dari bahaya.' },
            strat_dice_double_tap_sprint: { title: 'Sprint ketuk ganda', text: 'Ketuk ganda untuk gabung dua dadu, lewati bahaya atau mendarat di bintang.' },
            strat_dice_poora_plan: { title: 'Rencanakan Poora-Total', text: 'Poora-Total mewajibkan pakai kedua dadu bila mungkin. Cek urutannya dulu.' },
            strat_dice_poora_execute: { title: 'Masuk aman dengan 4+2', text: 'Gabungan 4+2 membawa bidak ke jalur warna tanpa menyisakan dadu.' },
        },
        strat_captures_targets: {
            strat_cap_scan_first: { title: 'Cari tangkapan dulu', text: 'Sebelum langkah aman, cek semua tangkapan wajib agar terhindar penalti.' },
            strat_cap_pick_furthest: { title: 'Tangkap lawan terjauh', text: 'Saat satu tangkapan wajib, pilih lawan paling maju agar ruginya besar.' },
            strat_cap_two_in_one: { title: 'Dua tangkapan sekaligus', text: 'Bila ada dua tangkapan terpisah, wajib ambil keduanya dengan urutan tepat.' },
            strat_cap_local_shield: { title: 'Antisipasi perisai lokal 2x', text: 'Di Lokal / VS AI lawan bisa memblokir 2 tangkapan lewat Save Your Token.' },
        },
        strat_defence_stacks: {
            strat_def_pair_shield: { title: 'Pasangan tahan penyerang tunggal', text: 'Dua bidak kawan jadi perisai. Satu penyerang tak bisa menangkapnya.' },
            strat_def_avoid_three_stack: { title: 'Hindari tumpukan 3', text: 'Tumpukan 3 menyisakan 1 bidak terbuka yang mudah dipulangkan ke markas.' },
            strat_def_four_stack_wall: { title: 'Tembok 4 bidak kuat', text: 'Empat bidak jadi dua Pasangan; tiga penyerang pun tak mampu menembus.' },
            strat_def_contested_escape: { title: 'Jangan pecah Pasangan sengketa', text: 'Bila lawan menumpang, pindahkan keduanya bersama agar tak hilang satu.' },
        },
        strat_leader_dethrone: {
            strat_lead_play_safe: { title: 'Memimpin? Kurangi risiko', text: 'Saat unggul jauh, hindari risiko dan amankan bidak di bintang atau jalur.' },
            strat_lead_heat_tier: { title: 'Waspadai Heat (58%+)', text: 'Heat aktif di 58%+ (atau 35%+ unggul +15%). Lawan fokus memburumu.' },
            strat_lead_dethrone_tier: { title: 'Siaga Dethrone (78%+)', text: 'Dethrone aktif di 78%+ (atau 55%+ unggul +22%). Tiap lawan memburumu secara mandiri.' },
            strat_lead_strike_leader: { title: 'Serang pemimpin', text: 'Saat tertinggal, sasar bidak terbuka pemimpin lebih dulu dari lawan jauh. Semua bermain sendiri; tidak ada tim.' },
        },
        strat_penalty_purpose: {
            strat_pen_cost_check: { title: 'Hitung biaya penalti', text: 'Melewatkan tangkapan wajib memulangkan bidak ke markas. Tangkap lebih baik.' },
            strat_pen_warning_shield: { title: 'Baca peringatan dulu', text: 'Peringatan muncul sebelum hukuman. Periksa ulang dadu yang wajib.' },
            strat_pen_when_forfeit: { title: 'Pengorbanan langka', text: 'Terima penalti hanya jika bidak baru menyelamatkan bidak dekat finis.' },
        },
        strat_lucky7_wish: {
            strat_lucky7_setup: { title: 'Jaga peluang Lucky 7', text: 'Tanpa bidak di jalur terbuka dan 1+ di markas, jumlah 7 jadi 6+6.' },
            strat_wish_plan_cooldown: { title: 'Mulai jeda 4 lemparan awal', text: 'Atur atau ubah Lucky Wish memicu jeda 4 lemparan. Tentukan lebih awal.' },
            strat_wish_timing_ready: { title: 'Simpan untuk momen kunci', text: 'Satu Lucky Wish per laga: simpan untuk tangkapan penting atau finis 56.' },
        },
        strat_endgame_gul: {
            strat_end_fourth_guard: { title: 'Jaga bidak ke-4', text: 'Lindungi bidak terakhir dengan bintang dan ketuk ganda tepat sasaran.' },
            strat_end_gul_vs_pass: { title: 'Pilihan Gul or Pass', text: 'GUL memasukkan bidak tunggal ke 56 (+bonus). PASS tetap aman di jalur.' },
            strat_end_win_skips_gul: { title: 'Menang langsung tanpa tanya', text: 'Bila bidak ke-4 tepat mendarat di 56, kamu langsung menang seketika.' },
        },
        strat_timer_guide_t20: {
            strat_timer_pause_tip: { title: 'Patuhi jam giliran', text: 'Di timer 60/90/120 dtk pilih tangkapan dan aman dulu agar tak auto-PASS.' },
            strat_common_mistakes: { title: 'Kesalahan umum', text: 'Hindari tumpukan 3, pecah Pasangan sengketa, lupa Poora-Total dan pemimpin.' },
            strat_quick_decision: { title: 'Daftar cek cepat', text: '1) Tangkapan. 2) Lindungi & Pasangan. 3) Poora-Total. 4) Finis.' },
            strat_think_t20: { title: 'Pikir T20, bukan Test', text: 'Di 4-Way (Merah→Hijau→Kuning→Sian, finis 56), tempo cepat membawa menang.' },
        },
    },
};

export const DEMO_STRATEGY_META_BATCH2: Record<
    StrategyBatch2Lang,
    Record<DemoStrategySeedId, DemoStrategyMetaText>
> = {
    zh: {
        strat_safe_opening: { title: '安全格与开局', desc: '起点、星格、彩色道安全，快出6与组对子。' },
        strat_two_dice_poora: { title: '两骰与 Poora-Total', desc: '分骰、双击冲刺及 Poora-Total 完整规划。' },
        strat_captures_targets: { title: '吃子与目标选择', desc: '扫瞄必吃、优先远敌并留意本地2x护盾。' },
        strat_defence_stacks: { title: '防守：对子与堆叠', desc: '用对子与4子防守，避开3子与拆对。' },
        strat_leader_dethrone: { title: '领先、Heat 与 Dethrone', desc: '守住优势，应对 Heat(58%+) 与 Dethrone(78%+)。' },
        strat_penalty_purpose: { title: '漏吃惩罚策略', desc: '衡量代价、阅读提示及极少数主动牺牲。' },
        strat_lucky7_wish: { title: 'Lucky 7 与心愿', desc: '利用 Lucky 7 并把握4轮冷却心愿时机。' },
        strat_endgame_gul: { title: '残局与 Gul or Pass', desc: '守护第4子、Gul 与 Pass 取舍及56直胜。' },
        strat_timer_guide_t20: { title: '计时、清单与 T20', desc: '控时避误，用 T20 快节奏拿下胜利。' },
    },
    pt: {
        strat_safe_opening: { title: 'Casas seguras e abertura', desc: 'Partidas, estrelas, reta final, 6 rápido e Pares.' },
        strat_two_dice_poora: { title: 'Dois dados e Poora-Total', desc: 'Divisão, toque duplo e plano Poora-Total.' },
        strat_captures_targets: { title: 'Capturas e alvos', desc: 'Capturas obrigatórias, líder e escudo local 2x.' },
        strat_defence_stacks: { title: 'Defesa: Pares e pilhas', desc: 'Pares e 4 peças; evite 3 e cortes.' },
        strat_leader_dethrone: { title: 'Líder, Heat e Dethrone', desc: 'Proteja liderança e freie Heat (58%+) / Dethrone.' },
        strat_penalty_purpose: { title: 'Penalidade por omissão', desc: 'Custos, aviso prévio e sacrifícios raros.' },
        strat_lucky7_wish: { title: 'Lucky 7 e Lucky Wish', desc: 'Lucky 7 e hora certa da espera de 4 jogadas.' },
        strat_endgame_gul: { title: 'Final e Gul or Pass', desc: 'Guarde a 4ª peça, Gul vs Pass e meta 56.' },
        strat_timer_guide_t20: { title: 'Relógio, guia e T20', desc: 'Domine o tempo, evite erros e jogue T20.' },
    },
    ru: {
        strat_safe_opening: { title: 'Безопасные места и старт', desc: 'Старты, звёзды, дорожка, быстрый выход на 6.' },
        strat_two_dice_poora: { title: 'Два кубика и Poora-Total', desc: 'Деление, двойной тап и план Poora-Total.' },
        strat_captures_targets: { title: 'Взятия и выбор целей', desc: 'Поиск взятий, дальний враг и щит 2x.' },
        strat_defence_stacks: { title: 'Защита: Пары и стопки', desc: 'Пары и 4 фишки; избегайте троек и разрывов.' },
        strat_leader_dethrone: { title: 'Лидер, Heat и Dethrone', desc: 'Держите отрыв и гасите Heat (58%+) / Dethrone.' },
        strat_penalty_purpose: { title: 'Штраф за пропуск взятия', desc: 'Оценка цены, окно предупреждения и жертвы.' },
        strat_lucky7_wish: { title: 'Lucky 7 и Lucky Wish', desc: 'План Lucky 7 и тайминг перезарядки 4 хода.' },
        strat_endgame_gul: { title: 'Эндшпиль и Gul or Pass', desc: 'Берегите 4-ю фишку, Gul vs Pass и 56.' },
        strat_timer_guide_t20: { title: 'Таймер, чеклист и T20', desc: 'Держите темп, избегайте ошибок и играйте T20.' },
    },
    de: {
        strat_safe_opening: { title: 'Sichere Felder & Start', desc: 'Starts, Sterne, Farbpfad, schnelle 6 & Paare.' },
        strat_two_dice_poora: { title: 'Zwei Würfel & Poora-Total', desc: 'Teilen, Doppeltipp-Sprint & Poora-Total-Plan.' },
        strat_captures_targets: { title: 'Schläge & Zielwahl', desc: 'Pflichtschläge, weitester Gegner & 2x-Schild.' },
        strat_defence_stacks: { title: 'Abwehr: Paare & Stapel', desc: 'Paare & 4er-Mauer; 3er & Teilen meiden.' },
        strat_leader_dethrone: { title: 'Leader, Heat & Dethrone', desc: 'Führung sichern & Heat (58%+) / Dethrone kontern.' },
        strat_penalty_purpose: { title: 'Strafe bei Fehlschlag', desc: 'Kosten prüfen, Warnung lesen & seltene Opfer.' },
        strat_lucky7_wish: { title: 'Lucky 7 & Lucky Wish', desc: 'Lucky 7 planen & 4-Wurf-Cooldown timen.' },
        strat_endgame_gul: { title: 'Endspiel & Gul or Pass', desc: '4. Stein schützen, Gul vs Pass & Ziel 56.' },
        strat_timer_guide_t20: { title: 'Timer, Leitfaden & T20', desc: 'Uhr nutzen, Fehler meiden & T20-Tempo.' },
    },
    it: {
        strat_safe_opening: { title: 'Caselle sicure e avvio', desc: 'Partenze, stelle, corsia, 6 rapido e Coppie.' },
        strat_two_dice_poora: { title: 'Due dadi e Poora-Total', desc: 'Divisione, doppio tocco e piano Poora-Total.' },
        strat_captures_targets: { title: 'Catture e bersagli', desc: 'Catture obbligatorie, leader e scudo locale 2x.' },
        strat_defence_stacks: { title: 'Difesa: Coppie e pile', desc: 'Coppie e muri da 4; evita pile da 3.' },
        strat_leader_dethrone: { title: 'Leader, Heat e Dethrone', desc: 'Proteggi la testa e frena Heat (58%+) / Dethrone.' },
        strat_penalty_purpose: { title: 'Penalità mancata cattura', desc: 'Valuta i costi, avviso e sacrifici rari.' },
        strat_lucky7_wish: { title: 'Lucky 7 e Lucky Wish', desc: 'Lucky 7 e tempismo dell’attesa di 4 tiri.' },
        strat_endgame_gul: { title: 'Finale e Gul or Pass', desc: 'Proteggi la 4ª pedina, Gul vs Pass e meta 56.' },
        strat_timer_guide_t20: { title: 'Timer, guida e T20', desc: 'Gestisci l’orologio, evita errori e gioca T20.' },
    },
    tr: {
        strat_safe_opening: { title: 'Güvenli yerler & açılış', desc: 'Başlangıç, yıldız, yol, hızlı 6 ve Çift.' },
        strat_two_dice_poora: { title: 'İki zar & Poora-Total', desc: 'Bölme, çift dokunuş ve Poora-Total planı.' },
        strat_captures_targets: { title: 'Yakalama & hedef seçimi', desc: 'Zorunlu av, en öndeki ve yerel 2x kalkan.' },
        strat_defence_stacks: { title: 'Savunma: Çift & yığın', desc: 'Çift ve 4’lü duvar; 3’lüden ve bölmeden kaçın.' },
        strat_leader_dethrone: { title: 'Lider, Heat & Dethrone', desc: 'Farkı koru; Heat (58%+) / Dethrone durdur.' },
        strat_penalty_purpose: { title: 'Kaçırılan yakalama cezası', desc: 'Maliyet, uyarı ve nadir taktik fedalar.' },
        strat_lucky7_wish: { title: 'Lucky 7 & Lucky Wish', desc: 'Lucky 7 ve 4 atış bekleme zamanlaması.' },
        strat_endgame_gul: { title: 'Oyun sonu & Gul or Pass', desc: '4. taşı koru, Gul vs Pass ve 56 zaferi.' },
        strat_timer_guide_t20: { title: 'Sayaç, rehber & T20', desc: 'Süreyi yönet, hatadan kaçın ve T20 oyna.' },
    },
    id: {
        strat_safe_opening: { title: 'Petak aman & pembukaan', desc: 'Start, bintang, jalur, keluar 6 & Pasangan.' },
        strat_two_dice_poora: { title: 'Dua dadu & Poora-Total', desc: 'Bagi dadu, ketuk ganda & rencana Poora-Total.' },
        strat_captures_targets: { title: 'Tangkapan & pilih target', desc: 'Cek tangkapan wajib, terjauh & perisai 2x.' },
        strat_defence_stacks: { title: 'Bertahan: Pasangan & tumpuk', desc: 'Pasangan & 4 bidak; hindari 3 & pecah.' },
        strat_leader_dethrone: { title: 'Pemimpin, Heat & Dethrone', desc: 'Jaga unggul & lawan Heat (58%+) / Dethrone.' },
        strat_penalty_purpose: { title: 'Penalti lewat tangkapan', desc: 'Biaya, peringatan & pengorbanan langka.' },
        strat_lucky7_wish: { title: 'Lucky 7 & Lucky Wish', desc: 'Rencana Lucky 7 & waktu jeda 4 lemparan.' },
        strat_endgame_gul: { title: 'Akhir laga & Gul or Pass', desc: 'Jaga bidak ke-4, Gul vs Pass & finis 56.' },
        strat_timer_guide_t20: { title: 'Timer, panduan & T20', desc: 'Kelola waktu, hindari salah & tempo T20.' },
    },
};
