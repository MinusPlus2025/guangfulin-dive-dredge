// 《广富林·沉光捕捞》核心数据：四大松江实景水域、六大传世文物、鱼群生态与 8 大肉鸽流派构筑卡

export const WATERS = [
  {
    id: 'cangcheng',
    name: '仓城古渡',
    subtitle: '大仓桥暮色 · 漕运沉船',
    image: 'assets/scene_cangcheng.jpg',
    waterTintTop: 'rgba(14, 48, 56, 0.86)',
    waterTintBot: 'rgba(5, 16, 24, 0.98)',
    rayColor: 'rgba(255, 214, 132, 0.13)',
    targetScore: 1800,
    relicPool: ['wine', 'mirror', 'pottery'],
  },
  {
    id: 'xiuye',
    name: '秀野秘潭',
    subtitle: '月下急流 · 四鳃鲈渊',
    image: 'assets/scene_xiuye.jpg',
    waterTintTop: 'rgba(10, 56, 58, 0.86)',
    waterTintBot: 'rgba(4, 18, 22, 0.98)',
    rayColor: 'rgba(116, 248, 224, 0.14)',
    targetScore: 3000,
    relicPool: ['perch', 'wine', 'scroll', 'mirror'],
  },
  {
    id: 'guangfulin',
    name: '广富林沉城',
    subtitle: '浮水遗址 · 上海之根',
    image: 'assets/scene_guangfulin.jpg',
    waterTintTop: 'rgba(12, 42, 62, 0.86)',
    waterTintBot: 'rgba(4, 12, 24, 0.98)',
    rayColor: 'rgba(124, 228, 255, 0.15)',
    targetScore: 4500,
    relicPool: ['yucong', 'pottery', 'scroll', 'mirror'],
  },
  {
    id: 'sheshan',
    name: '佘山星潭',
    subtitle: '九峰方塔 · 千年鲈王渊',
    image: 'assets/scene_sheshan.jpg',
    waterTintTop: 'rgba(22, 30, 58, 0.86)',
    waterTintBot: 'rgba(6, 8, 22, 0.98)',
    rayColor: 'rgba(208, 172, 255, 0.16)',
    targetScore: 6500,
    relicPool: ['yucong', 'scroll', 'pottery', 'perch'],
  },
];

export const RELICS = {
  wine: { id: 'wine', name: '仓城陈酿米酒', era: '明 · 仓城', value: 180, weight: 1.1, radius: 26, image: 'assets/item_wine.jpg', color: '#ffae52' },
  perch: { id: 'perch', name: '御贡松江四鳃鲈', era: '名物 · 秀野桥', value: 260, weight: 1.0, radius: 27, image: 'assets/item_perch.jpg', color: '#ff7048' },
  mirror: { id: 'mirror', name: '唐代云间铜镜', era: '唐 · 华亭', value: 290, weight: 1.25, radius: 28, image: 'assets/item_mirror.jpg', color: '#5ef2d6' },
  pottery: { id: 'pottery', name: '广富林黑陶鼎', era: '新石器 · 广富林', value: 380, weight: 1.45, radius: 31, image: 'assets/item_pottery.jpg', color: '#ffd978' },
  scroll: { id: 'scroll', name: '董其昌山水手卷', era: '明 · 松江画派', value: 420, weight: 1.2, radius: 29, image: 'assets/item_scroll.jpg', color: '#c9a6ff' },
  yucong: { id: 'yucong', name: '良渚神徽玉琮', era: '良渚 · 四千年', value: 560, weight: 1.5, radius: 32, image: 'assets/item_yucong.jpg', color: '#72fff0' },
};

// 肉鸽三选一流派构筑卡（真正改变玩法手感与爆分爽感！）
export const ROGUE_CARDS = [
  {
    id: 'twin_hook',
    name: '双钩并进',
    tag: '弹幕流',
    icon: '🔱',
    desc: '每次抛钩同时射出两枚分叉青铜钩爪，轻松一网双鱼、连击翻倍！',
    apply: (b) => { b.twinHook = true; },
  },
  {
    id: 'magnet_reel',
    name: '广富林磁光环',
    tag: '吸金流',
    icon: '🧲',
    desc: '钩爪收回沿途自动吸附 110px 内的所有四鳃鲈与散落沉银，爽感拉满！',
    apply: (b) => { b.magnetRadius += 110; },
  },
  {
    id: 'jade_thunder',
    name: '嘉靖水师铜锣',
    tag: '震波流',
    icon: '◈',
    desc: '每连击 3 次自动鸣响明代抗倭水师震水铜锣，声波惊晕周围鱼群并使其价值 ×2！',
    apply: (b) => { b.thunderEvery = 3; },
  },
  {
    id: 'turbo_winch',
    name: '明代神速绞盘',
    tag: '疾风流',
    icon: '⚙',
    desc: '抛钩速度 +45%、收钩速度 +65%，且沉重国宝不再拖慢拉回速度！',
    apply: (b) => { b.fireSpeed *= 1.45; b.reelSpeed *= 1.65; b.heavyResist = true; },
  },
  {
    id: 'shanghai_root',
    name: '上海之根共鸣',
    tag: '羁绊流',
    icon: '🏺',
    desc: '每打捞起 1 件松江传世文物，本局所有渔获与文物价值永久 +25%！',
    apply: (b) => { b.relicScaleBonus += 0.25; },
  },
  {
    id: 'pierce_timber',
    name: '破浪玄铁钩',
    tag: '霸体流',
    icon: '🗡',
    desc: '钩爪直接击碎挡路的沉木暗礁，反而炸出 +120 两沉船古钱！',
    apply: (b) => { b.smashTimber = true; },
  },
  {
    id: 'fever_master',
    name: '子时狂潮大师',
    tag: '狂暴流',
    icon: '🔥',
    desc: '只需 3 连击即可进入「黄金狂潮」，狂潮期间所有收益 ×2.5 并延长时限！',
    apply: (b) => { b.feverThreshold = Math.max(3, b.feverThreshold - 2); b.feverMult += 0.7; },
  },
  {
    id: 'extra_time',
    name: '长明宫灯阵',
    tag: '续航流',
    icon: '🏮',
    desc: '每夜航行时间 +15 秒，且水中额外刷新 2 条价值千两的「黄金四鳃鲈王」！',
    apply: (b) => { b.extraTime += 15; b.extraKingFish += 2; },
  },
  {
    id: 'jade_compass',
    name: '云间青玉罗盘',
    tag: '探案流',
    icon: '🧭',
    desc: 'F 键青玉声呐冷却减半，且打捞传世重宝与旧案证物估价永久 +35%！',
    apply: (b) => { b.sonarCdMult = (b.sonarCdMult || 1) * 0.5; b.goldMult = +(b.goldMult + 0.35).toFixed(2); },
  },
  {
    id: 'dash_surge',
    name: '沧澜破浪冲刺',
    tag: '疾走流',
    icon: '⚡',
    desc: '空格无敌冲刺冷却大幅缩短，冲刺瞬间自动回复 +8% 氧气，深渊穿梭如履平地！',
    apply: (b) => { b.dashCdMult = (b.dashCdMult || 1) * 0.6; b.dashO2Heal = (b.dashO2Heal || 0) + 8; },
  },
];

// 四夜松江主线剧情（林川寻找祖父十二年前失落的「广富林古玉星图」）
export const STORY_CHAPTERS = [
  {
    day: 1,
    speaker: '老船匠 · 沈伯',
    avatar: '👴',
    title: '第一章 · 大仓桥旧信',
    text: '“林川，你祖父十二年前夜探广富林沉城后音讯全无，只在大仓桥墩下留了这枚青铜钩爪。今晚暮色正好，先在仓城古渡试钩攒些纹银，换条好船再去深水！”',
  },
  {
    day: 2,
    speaker: '仓城酒楼 · 苏娘子',
    avatar: '🏮',
    title: '第二章 · 秀野鲈王异象',
    text: '“秀野桥下昨晚水光冲天，成群四鳃鲈竟绕着一块刻着星纹的古玉跃水！听说那尾千年赤鳃巨鲈王吞了祖父的半张星图，当心子时暗流漩涡！”',
  },
  {
    day: 3,
    speaker: '广富林博物 · 顾先生',
    avatar: '📜',
    title: '第三章 · 沉城星图初现',
    text: '“广富林水下明代石牌坊之间，每逢雷雨便会透出四千年前的良渚玉光！快备好精钢巨网与机关绞盘，今晚极可能捞出解开祖父去向的关键国宝。”',
  },
  {
    day: 4,
    speaker: '老船匠 · 沈伯',
    avatar: '⭐',
    title: '终章 · 佘山星潭之约',
    text: '“九峰齐明、方塔钟响！所有线索都指向今夜的佘山星潭。扬起松江蓝印锦帆，斩获千年赤鳃鲈王，完成祖父未竟的云间沉光传奇吧！”',
  },
];

// 可用纹银直接购买升级的真实船只（屏幕上的船外观与性能实时蜕变！）
export const BOATS = [
  {
    id: 'wupeng',
    name: '木质乌篷舟',
    cost: 0,
    speedMul: 1.0,
    incomeMul: 1.0,
    desc: '祖传江南乌篷小舟，轻巧灵动。',
  },
  {
    id: 'bronze_barge',
    name: '青铜雕花漕船',
    cost: 900,
    speedMul: 1.35,
    incomeMul: 1.2,
    desc: '仓城船坊精造：航速 +35%，全渔获收益 +20%，船首镶青铜兽首！',
  },
  {
    id: 'blue_sail',
    name: '松江蓝印锦帆楼船',
    cost: 2100,
    speedMul: 1.6,
    incomeMul: 1.45,
    desc: '松江绝艺蓝印花布高帆：航速 +60%，全收益 +45%，尽显云间王者气派！',
  },
];

// 可用纹银购买的捕捞神兵工具
export const TOOLS = [
  {
    id: 'steel_net',
    name: '精钢广口巨网',
    icon: '🕸',
    cost: 650,
    desc: '江南撒网半径 +45%，一网最多横扫 5 条四鳃鲈！',
    apply: (b) => { b.netRadiusBonus += 42; },
  },
  {
    id: 'ming_winch',
    name: '明代机关神绞盘',
    icon: '⚙',
    cost: 800,
    desc: '蓄力穿刺速度翻倍，黄金穿刺钩可一箭穿 5 鱼！',
    apply: (b) => { b.chargeRateMul *= 1.85; b.pierceBonus += 2; },
  },
  {
    id: 'jade_compass',
    name: '明式水罗盘',
    icon: '🧭',
    cost: 950,
    desc: '「凝神慢镜」冷却减半（4 秒），精准狙击巨型四鳃鲈皇与沉水国宝！',
    apply: (b) => { b.skillCdMul *= 0.52; },
  },
];

// 码头随机剧情奇遇与意外抉择（风险与趣味博弈！）
export const PIER_EVENTS = [
  {
    id: 'antique_box',
    title: '泥封木匣',
    titleEn: 'The Mud-Sealed Box',
    desc: ['一名笠帽客递来一只漆木匣，开价 320 两。', '匣中可能是良渚玉琮，也可能只有碎陶。'],
    descEn: ['A stranger in a straw hat offers you a lacquered box for 320 silver.', 'It could hold a Liangzhu jade cong, or a few shards of pottery.'],
    optA: { label: '付 320 两开匣', labelEn: 'Open the box for 320 silver', cost: 320, kind: 'gamble_box' },
    optB: { label: '谢绝，收下 120 两路费', labelEn: 'Decline and take 120 silver', cost: 0, kind: 'safe_silver' },
  },
  {
    id: 'scholar_help',
    title: '渡口书生',
    titleEn: 'A Scholar at the Crossing',
    desc: ['一名书生落水，丢了盘缠。', '若借他 200 两，他愿以董其昌藏画的线索相报。'],
    descEn: ['A scholar fell into the river and lost his travelling money.', 'For 200 silver, he offers a lead on Dong Qichang’s paintings.'],
    optA: { label: '借他 200 两 · 收益永久 +20%', labelEn: 'Lend 200 silver · Permanent return +20%', cost: 200, kind: 'scholar_buff' },
    optB: { label: '请他喝碗热酒', labelEn: 'Offer a bowl of warm rice wine', cost: 0, kind: 'safe_silver' },
  },
  {
    id: 'storm_bet',
    title: '沈伯的夜潮密报',
    titleEn: 'Shen’s Tide Report',
    desc: ['沈伯算得明夜暗流会冲出沉船的官银箱。', '船坊备有夜航灯，装上便能多争取些时间。'],
    descEn: ['Shen expects tomorrow’s current to uncover a silver chest from a wreck.', 'The shipyard has a night lamp that can buy you more time.'],
    optA: { label: '付 260 两装灯 · 航时 +10 秒 · 鲈王 +1', labelEn: 'Fit the lamp for 260 silver · +10 sec · +1 king perch', cost: 260, kind: 'storm_lamp' },
    optB: { label: '照常出航，留着盘缠', labelEn: 'Sail as planned and keep your silver', cost: 0, kind: 'safe_silver' },
  },
];

