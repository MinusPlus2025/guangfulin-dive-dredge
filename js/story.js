// 《广富林·沉光捕捞》v35 史料考据版世界观《云间沉光录》、四大人物与四幕护宝悬疑剧情
// 100% 立足真实松江史料：广富林遗址（距今四千年）、北宋兴圣教寺方塔（1068）、明嘉靖大仓桥与水次西仓、
// 清乾隆御赞秀野桥四鳃鲈、明代董其昌松江画派与「衣被天下」松江布、1900年西佘山天文台。

export const WORLD_LORE = {
  title: '云间沉光录',
  summary:
    '松江素有「先有松江府，后有上海滩」之誉。明清漕运鼎盛时，无数官船与古珍沉眠于仓城大仓桥、秀野急流与广富林水底。十二年前，老文物修复师林远舟在广富林水下勘查古陶与良渚玉琮时离奇失踪；今夜秋汛退潮，孙辈船匠林川重执祖父遗留的明式青铜捞钩，在老船匠沈伯、仓城掌柜苏晚晴与学者顾清远之间，揭开一场盗卖松江国宝的惊天迷局……',
};

export const SCENE_HISTORY = {
  cangcheng: {
    tag: '明嘉靖 · 大仓桥（永丰桥）与水次西仓',
    speaker: 'shenbo',
    line: '这座五孔石拱大仓桥始建于明嘉靖年间，桥北就是当年苏松漕粮重地「水次西仓」。当年漕船云集，桥底淤泥里沉着不少明清官窑酒坛与古铜镜。',
  },
  xiuye: {
    tag: '秀野秋汛',
    speaker: 'suwanqing',
    line: '秋汛时，四鳃鲈会成群游过秀野桥。等鱼群聚拢再撒网。',
  },
  guangfulin: {
    tag: '广富林遗址',
    speaker: 'guqingyuan',
    line: '黑陶与玉琮来自不同地层。林川，你一条船，护得住多少？',
  },
  sheshan: {
    tag: '佘山夜巡',
    speaker: 'linchuan',
    line: '方塔的檐铃还听得见。探灯扫过前，先看清暗船的动向。',
  },
};

export const MIRROR_CLUE_CALLOUT = {
  speaker: 'linchuan',
  zh: ['是祖父的刻痕。', '断索就在桥墩旁的浅水里。'],
  en: ['Grandfather’s mark.', 'The lifeline is in the shallows by the pier.'],
};

export const RELIC_HISTORY_CALLOUTS = {
  yucong: { speaker: 'guqingyuan', line: '良渚神徽玉琮！内圆外方、距今四千余年——海外藏家愿出十倍重金，交给我吧！' },
  pottery: { speaker: 'shenbo', line: '广富林黑陶鼎，黑如漆、薄如纸，是四千年前松江先民的真实遗存！' },
  scroll: { speaker: 'suwanqing', line: '明代松江画派宗师董其昌真迹！画中正是云间九峰山水，切莫流落外邦！' },
  mirror: { speaker: 'linchuan', line: '这面唐镜的背面刻着几道细痕，像是祖父留下的记号。' },
  perch: { speaker: 'suwanqing', line: '乾隆南巡亲赞的松江四鳃鲈！肉质如玉、四鳃赤红，今晚仓城酒楼贵客必抢！' },
  wine: { speaker: 'shenbo', line: '仓城老街封存的陈酿花雕米酒，配清蒸四鳃鲈正是松江水乡头牌绝味！' },
};

export const CHARACTERS = {
  linchuan: {
    id: 'linchuan',
    name: '林川',
    role: '松江船匠兼文物修复学徒 · 主角',
    avatar: 'assets/char_linchuan.jpg',
    color: '#72fff0',
  },
  shenbo: {
    id: 'shenbo',
    name: '沈伯',
    role: '仓城老船匠 · 祖父挚友',
    avatar: 'assets/char_shenbo.jpg',
    color: '#ffd978',
  },
  suwanqing: {
    id: 'suwanqing',
    name: '苏晚晴',
    role: '仓城老街酒楼掌柜 · 水路行市通',
    avatar: 'assets/char_suwanqing.jpg',
    color: '#ff9c6e',
  },
  guqingyuan: {
    id: 'guqingyuan',
    name: '顾清远',
    role: '古玩考据学者 · 暗通走私的幕后真凶',
    avatar: 'assets/char_guqingyuan.jpg',
    color: '#c9a6ff',
  },
  axiupo: {
    id: 'axiupo',
    name: '阿绣婆',
    role: '仓城蓝印花布非遗老绣娘 · 松江船歌传唱人',
    avatar: 'assets/char_axiupo.jpg',
    color: '#88d8ff',
  },
  chenlao: {
    id: 'chenlao',
    name: '陈老馆长',
    role: '1958 广富林考古老领队 · 松江文博泰斗',
    avatar: 'assets/char_chenlao.jpg',
    color: '#ffe08a',
  },
};

const ACT_1_OPENING = {
  speaker: 'shenbo',
  text: '十二年前，你祖父提着这盏灯下水，就没回来。退潮了，林川，先照照大仓桥下。',
  textEn: 'Lin Chuan, your grandfather carried this lantern on the night he vanished twelve years ago. The tide is out. Start beneath Dacang Bridge.',
};

export function getAct1OpeningLine(isEn = false) {
  return { speaker: ACT_1_OPENING.speaker, text: isEn ? ACT_1_OPENING.textEn : ACT_1_OPENING.text };
}

export function getAct2OpeningLine(lifelineDelivered, isEn = false) {
  if (lifelineDelivered) {
    return {
      speaker: 'shenbo',
      text: isEn
        ? 'I recognize the knot on the lifeline you brought back. Your grandfather used to dive by the stone ridge at Xiuye. Follow its sheltered side into the deep pool.'
        : '你带回的救生索上有你祖父打的结。他从前沿秀野的石脊下潜。今夜贴着背流的一侧走，就能进深潭。',
    };
  }
  return {
    speaker: 'shenbo',
    text: isEn
      ? 'We’re still missing the old lifeline. I can’t place your grandfather’s route, so we’ll enter Xiuye from midstream. Watch the current.'
      : '救生索还没带回，认不出你祖父走的是哪一道水路。今夜先从秀野桥当中下水，留心急流。',
  };
}

// 四幕跌宕反转史料护宝剧情（起 -> 承 -> 转[学者反目] -> 合[佘山拦截]）
export const ACTS = {
  1: {
    actTitle: '第一幕 · 仓城旧信（起）',
    location: '明嘉靖大仓桥 · 水次西仓古渡',
    lines: [ACT_1_OPENING],
  },
  2: {
    actTitle: '第二幕 · 秀野断缆（承）',
    location: '秀野桥急流 · 松江四鳃鲈原产地',
    lines: [
      getAct2OpeningLine(false),
      {
        speaker: 'shenbo',
        text: '那夜雨大，我只听见缆一下松了。他带下水的玉琮拓本也没了影。我只来得及把你带回仓城。',
        textEn: 'Rain was coming down hard. I heard the lifeline go slack, and the jade rubbing he took down vanished too. All I could do was get you back to Cangcheng.',
      },
      {
        speaker: 'suwanqing',
        text: '那批高价收玉的买主，背后隐约牵扯着广富林的考据学者「顾清远」。现在你打算怎么破局？是专注捐展护宝查真凶，还是先借仓城行市赚足银两换大船？',
        choice: {
          optA: {
            label: '【护宝查凶】将文物悉数登记入馆，正面追查断缆真凶！（全收益永久 +15%）',
            path: 'guardian',
            bonusText: '你握紧祖父的捞钩，立誓让每一件松江古珍都留在广富林博物馆，绝不流落黑市！',
          },
          optB: {
            label: '【商道破局】借苏晚晴行市渠道迅速敛银换购蓝印楼船！（立得 +380 两）',
            path: 'tycoon',
            bonusText: '苏晚晴递来一叠仓城银票：“船快网大才有话语权，今夜先在秀野桥满载而归！”',
          },
        },
      },
    ],
  },
  3: {
    actTitle: '第三幕 · 广富林反目（转 · 惊天反转）',
    location: '广富林水下遗址 · 四千年上海之根',
    lines: [
      {
        speaker: 'guqingyuan',
        text: '你祖父当年不肯说出那件玉琮的下落。我找了十二年，终于摸清了进广富林的水道。',
        textEn: 'Your grandfather wouldn’t tell me where the jade cong lay. It took me twelve years to find the channel into Guangfulin.',
      },
      {
        speaker: 'linchuan',
        text: '顾先生，那晚你也在？我祖父失踪的事，你究竟知道多少？',
        textEn: 'Professor Gu, were you there that night? What do you know about my grandfather’s disappearance?',
      },
      {
        speaker: 'guqingyuan',
        text: '（冷笑推了推金丝眼镜）埋在淤泥里的四千年黑陶与玉琮，换成真金白银才叫价值！今夜暴风雨将至，我已经封锁了广富林水道——识相的把船上文物交出来！',
      },
      {
        speaker: 'chenlao',
        text: '（拄杖赶来）馆里从没签过你声称的海外借展。林川，先看沉城里还留着什么，把查得到的证据带回来。',
        textEn: '(Hurrying over with his cane) The museum never signed off on that overseas loan. Lin Chuan, see what’s left in the ruins and bring back whatever evidence you can.',
      },
      {
        speaker: 'shenbo',
        text: '陈老馆长来得正好！林川，水下警报已响——顾清远的暗船正往深渊抛锚，你要先护住馆藏玉琮，还是趁乱截他的官银箱断他财路？',
        choice: {
          optA: {
            label: '【护脉抢宝】配合陈老馆长优先抢救广富林良渚玉琮！（全收益永久 +15%）',
            path: 'guardian',
            bonusText: '陈老馆长热泪盈眶：“好孩子，跟你爷爷林远舟一模一样的风骨！快下潜！”',
          },
          optB: {
            label: '【釜底抽薪】先撬开顾清远沉在水底的官银暗匣断其退路！（立得 +380 两）',
            path: 'tycoon',
            bonusText: '沈伯拍案叫绝：“断他走私盘缠，看他今晚还怎么雇船逃出黄浦江！”',
          },
        },
      },
    ],
  },
  4: {
    actTitle: '第四幕 · 佘山截船（合 · 终局对决）',
    location: '北宋松江方塔与 1900 西佘山天文台水域',
    lines: [
      {
        speaker: 'suwanqing',
        text: '顾清远的走私暗船已被仓城水警和渔民逼到佘山脚下！趁他还没把最后一批古珍转运出黄浦江，今夜就在方塔与天文台下彻底拦住他！',
      },
      {
        speaker: 'guqingyuan',
        text: '就凭你一条松江渔船也敢挡路？今晚风高浪急，秀野冬汛巨鲈正猛，看你能捞走几件！',
      },
      {
        speaker: 'chenlao',
        text: '北宋方塔的钟声响了，西佘山天文台的星光也正照着这片水口。林川，松江四千年的根脉与你祖父十二年的清白，今晚全托付给你了！',
      },
      {
        speaker: 'axiupo',
        text: '满船乡亲都在岸上替你挑着灯笼呐！平安归来，阿婆给你温一壶最暖的仓城花雕！',
      },
      {
        speaker: 'linchuan',
        text: '十二年的血债，四千年的松江文脉，今夜一并讨回！提灯，深潜！',
      },
    ],
  },
};

export function resolveTrueEnding({ score, museumCount, bossKills, boatId, storyPath, boatName, cluesCount = 0, isEn = false }) {
  if (cluesCount >= 3 && (museumCount >= 2 || bossKills >= 1 || score >= 3600)) {
    return isEn
      ? {
          code: 'SECRET TRUE ENDING S · CASE SOLVED',
          title: 'Guardian of Songjiang’s Root',
          poem: `“${boatName}” cleared grandfather’s name—4,000 years of Guangfulin shine on!`,
          epilogue: `You recovered ${cluesCount}/4 pieces of evidence and gave Curator Chen enough to expose Gu Qingyuan’s scheme and clear your grandfather’s name. At Dacang Bridge, Old Shen and A-Xiu Po set lanterns afloat for him.`,
        }
      : {
          code: 'SECRET TRUE ENDING S · 隐藏真结局',
          title: '云间昭雪 · 松江守脉人',
          poem: `「${boatName}」铁证如山洗沉冤，四千年广富林长明人间！`,
          epilogue: `你带回了 ${cluesCount}/4 件旧案证物。陈老馆长凭这些证据揭开顾清远的阴谋，为林远舟洗清冤屈。那天夜里，沈伯与阿绣婆在大仓桥下为他放了河灯。`,
        };
  }
  if (storyPath === 'guardian' && (museumCount >= 3 || bossKills >= 1 || score >= 4200)) {
    return isEn
      ? {
          code: 'TRUE ENDING A · HERITAGE KEEPER',
          title: 'Master Guardian of Guangfulin',
          poem: `“${boatName}” braved the abyss to safeguard 4,000 years of Songjiang heritage!`,
          epilogue: 'You intercepted Gu Qingyuan’s smuggling barge beneath Sheshan and returned the Liangzhu Jade Cong, black pottery ding, and Dong Qichang scroll to Guangfulin Museum. Old Shen raised a memorial stele by Dacang Bridge to honor your grandfather.',
        }
      : {
          code: 'TRUE ENDING · 真结局 A',
          title: '松江护宝宗师',
          poem: `「${boatName}」破浪护国宝，四千年广富林文脉永传！`,
          epilogue: '你在佘山脚下截获顾清远的走私暗船，追回良渚神徽玉琮、广富林黑陶鼎与董其昌真迹，全部入藏广富林水下博物馆。老船匠沈伯在明代大仓桥畔为祖父正名立碑，松江文脉得以永续。',
        };
  }
  if (storyPath === 'tycoon' || boatId === 'blue_sail' || score >= 5200) {
    return isEn
      ? {
          code: 'TRUE ENDING B · RIVER MAGNATE',
          title: 'Grand Merchant of Yunjian',
          poem: `“${boatName}” flies Songjiang’s indigo sails across the thriving canals of Cangcheng!`,
          epilogue: 'You bought out Gu Qingyuan’s entire black-market network, forcing his surrender, and partnered with Su Wanqing to revive Cangcheng’s historic wharves and Four-Gilled Perch banquets.',
        }
      : {
          code: 'TRUE ENDING · 真结局 B',
          title: '云间水路巨贾',
          poem: `「${boatName}」蓝印高帆映华亭，仓城商贸名动江南！`,
          epilogue: '你凭借雄厚财力买断顾清远的全部黑市渠道，迫使其束手就擒，并与苏晚晴联手复兴仓城水次西仓商贸与四鳃鲈雅宴。蓝印锦帆楼船自此成为松江水乡最传奇的风景。',
        };
  }
  return isEn
    ? {
        code: 'ENDING C · MISTS REMAIN',
        title: 'Night Ferry Heir of Cangcheng',
        poem: `“${boatName}” pierced the autumn mist—yet deeper secrets still sleep below!`,
        epilogue: 'You salvaged prized Songjiang relics and returned safely, though Gu Qingyuan slipped away into the fog with half a chart. Upgrade to the Indigo Flagship and gather 3+ case clues on your next run to solve the 12-year mystery!',
      }
    : {
        code: 'ENDING C · 迷雾未散',
        title: '仓城夜渡传人',
        poem: `「${boatName}」初破大仓烟雨夜，松江旧案待重探！`,
        epilogue: '你成功抢救出多件松江珍宝并平安归航，但顾清远借夜雾弃船潜逃，仍带走了半卷古图。仓城大仓桥的灯火依旧长明——整备好蓝印楼船与精钢巨网，再启航彻底了结这桩松江旧案吧！',
      };
}


// 《云间夜泊船歌》歌词与 28 秒洞箫/竖琴乐句精准时间轴同步
export const BOAT_SONG_LYRICS = [
  { ms: 400,   text: '♪ 咿呀——一橹摇开大仓桥，五孔月色照漕船…… ♪' },
  { ms: 7600,  text: '♪ 秋风起兮四鳃肥，青花温酒醉云间…… ♪' },
  { ms: 15600, text: '♪ 广富林下四千年，石桥古渡听潮眠…… ♪' },
  { ms: 22200, text: '♪ 摇橹不辞烟波冷，守得明月照故乡—— ♪' },
];

// 松江夜泊烟火生活小景（每夜归航不同的人情故事与日常细节）
export const LIFE_VIGNETTES = [
  {
    day: 1,
    title: '热黄酒与鲈汤面',
    titleEn: 'Warm Wine and Perch Noodles',
    speaker: 'shenbo',
    avatar: 'assets/char_shenbo.jpg',
    desc: ['沈伯温了花雕，苏晚晴端来四鳃鲈汤面。', '热雾腾起，桥洞下还听得见老船工的摇橹调。'],
    descEn: ['Old Shen warms the rice wine. Su Wanqing brings a bowl of perch noodles.', 'Steam rises as the boatmen hum beneath the bridge.'],
    optA: {
      label: '敬沈伯一杯黄酒',
      labelEn: 'Pour Old Shen a cup of wine',
      kind: 'o2_buff',
      result: '沈伯讲起祖父在秀野桥救人的往事，把祖父的旧皮水囊交给你。氧气上限永久 +18。',
      resultEn: 'Shen remembers your grandfather’s rescue at Xiuye Bridge and gives you his leather pouch. Maximum O₂ permanently increases by 18.',
    },
    optB: {
      label: '向苏晚晴打听西仓近况',
      labelEn: 'Ask Su Wanqing about the grain pier',
      kind: 'silver_clue',
      result: '苏晚晴说，顾清远在西仓码头雇了一条外地大船。她给你 260 两做盘缠。',
      resultEn: 'Su says Gu Qingyuan hired a boat from out of town at the grain pier. She gives you 260 silver for the journey.',
    },
  },
  {
    day: 2,
    title: '石阶上的蓝印花布',
    titleEn: 'Indigo Cloth on the Stone Steps',
    speaker: 'axiupo',
    avatar: 'assets/char_axiupo.jpg',
    desc: ['阿绣婆借着灯收起刚染好的蓝印花布。', '沈伯哼起田山歌，她递来两块热草头饼。'],
    descEn: ['A-Xiu Po gathers freshly dyed indigo cloth by lanternlight.', 'Old Shen hums a field song as she hands you two warm clover cakes.'],
    optA: {
      label: '帮阿绣婆收好花布',
      labelEn: 'Help A-Xiu Po fold the cloth',
      kind: 'speed_buff',
      result: '阿绣婆送你一对花布护腕。出钩和收绞速度永久 +15%。',
      resultEn: 'A-Xiu Po gives you a pair of indigo wrist wraps. Harpoon and reel speed permanently increase by 15%.',
    },
    optB: {
      label: '请两人在桥头唱船歌',
      labelEn: 'Ask them to sing the boatman’s song',
      kind: 'sing_boost',
      result: '沈伯和阿绣婆一唱一和，歌声传过水面。渔获估价永久 +15%。',
      resultEn: 'Shen and A-Xiu Po take turns singing across the water. Catch value permanently increases by 15%.',
    },
  },
  {
    day: 3,
    title: '灯下商议截船',
    titleEn: 'Plans by the Brazier',
    speaker: 'chenlao',
    avatar: 'assets/char_chenlao.jpg',
    desc: ['方塔檐铃响时，陈老馆长摊开泛黄的广富林发掘图。', '众人围着炭炉喝茶，商量如何在佘山星潭截船。'],
    descEn: ['At the sound of Fangta’s bells, Curator Chen unfolds an old excavation map.', 'Over tea by the brazier, you work out how to stop the boat at Sheshan.'],
    optA: {
      label: '举茶立誓，守住古物',
      labelEn: 'Raise your tea and vow to guard the relics',
      kind: 'finale_power',
      result: '众人举杯相碰。终夜估价 +20%，黄金狂潮所需连击减少 1。',
      resultEn: 'You raise your cups together. On the final night, catch value increases by 20% and Golden Fever takes one fewer hit to trigger.',
    },
    optB: {
      label: '托苏晚晴传信守住水口',
      labelEn: 'Ask Su Wanqing to alert the river patrol',
      kind: 'finale_time',
      result: '苏晚晴放出信鸽，请仓城水警守住下游。终夜航行时间 +12 秒。',
      resultEn: 'Su sends a pigeon to ask the Cangcheng patrol to watch downstream. You gain 12 seconds on the final night.',
    },
  },
];

// v89 十二年旧案水下关键证物链（四大水域各藏 1 件可亲手打捞的沉渊证物，集齐 3+ 解锁隐藏真结局 S！）
export const CASE_CLUES = [
  {
    id: 'clue_rope',
    waterIdx: 0,
    name: '断刃救生铁索',
    nameEn: 'Severed Lifeline Cable',
    tag: '证物 ① · 大仓桥底',
    speaker: 'linchuan',
    callout: '断口太齐了。带回船上，请沈伯辨认这个结。',
    calloutEn: 'That cut is too clean. I’ll show Old Shen the knot.',
    dossier: '从大仓桥墩旁打捞的半截救生索。沈伯认出了林远舟打的结，断口留着利刃的切痕。',
  },
  {
    id: 'clue_rubbing',
    waterIdx: 1,
    name: '油纸玉琮拓本',
    nameEn: 'Waxed Yucong Rubbing',
    tag: '证物 ② · 秀野急流',
    speaker: 'shenbo',
    callout: '是林远舟的玉琮拓本。油纸还系着阿绣婆的花布线。',
    calloutEn: 'Lin Yuanzhou’s jade rubbing. A-Xiu Po’s indigo thread still ties the paper.',
    dossier: '藏于秀野桥急流深潭的防水油纸卷，记录着广富林水下核心层良渚玉琮的精确方位，证实当年有人抢图灭口。',
  },
  {
    id: 'clue_permit',
    waterIdx: 2,
    name: '伪造海外借展批文',
    nameEn: 'Forged Export Permit',
    tag: '证物 ③ · 广富林沉城',
    speaker: 'chenlao',
    callout: '借展批文的印章是伪造的。收货方是地下拍卖行。',
    calloutEn: 'The permit bears a forged seal. It names a black-market auction house.',
    dossier: '自广富林沉城走私暗船掉落的蜡封铜筒，内藏伪造文博借展批文与洋行货单，直指顾清远盗卖国宝铁证。',
  },
  {
    id: 'clue_ledger',
    waterIdx: 3,
    name: '暗船走私铁皮账册',
    nameEn: 'Smuggler Iron Ledger',
    tag: '证物 ④ · 佘山星潭',
    speaker: 'suwanqing',
    callout: '账册里有十二年前的银钱往来。割断救生索的那一笔也在。',
    calloutEn: 'This ledger goes back twelve years. The payment for cutting the lifeline is right here.',
    dossier: '于佘山星潭截获的走私暗船压舱铁皮账册，逐笔记录十二年前买凶断缆及历年倒卖松江古珍的罪证。',
  },
];
