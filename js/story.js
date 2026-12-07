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
    tag: '《松江府志》· 秀野桥四鳃鲈原产地',
    speaker: 'suwanqing',
    line: '《松江府志》记载「松江鲈鱼，唯秀野桥下最佳」，其实两道真鳃旁生着两道赤红褶皱，才称四鳃鲈！秋末冬初正是洄游汛期，撒网最易得手。',
  },
  guangfulin: {
    tag: '距今四千年 · 广富林文化遗址（上海之根）',
    speaker: 'guqingyuan',
    line: '广富林叠压着崧泽、良渚与广富林三代文化层，出土黑陶与玉琮皆是无价国宝。林川，你一个年轻船匠，真护得住这片水下遗址？',
  },
  sheshan: {
    tag: '北宋方塔（1068）与 1900 西佘山天文台',
    speaker: 'linchuan',
    line: '北宋熙宁年间建成的九层松江方塔，与光绪二十六年建成的西佘山天文台遥遥相望。今夜就在这片水域拦下顾清远的走私暗船！',
  },
};

export const RELIC_HISTORY_CALLOUTS = {
  yucong: { speaker: 'guqingyuan', line: '良渚神徽玉琮！内圆外方、距今四千余年——海外藏家愿出十倍重金，交给我吧！' },
  pottery: { speaker: 'shenbo', line: '广富林黑陶鼎，黑如漆、薄如纸，是四千年前松江先民的真实遗存！' },
  scroll: { speaker: 'suwanqing', line: '明代松江画派宗师董其昌真迹！画中正是云间九峰山水，切莫流落外邦！' },
  mirror: { speaker: 'linchuan', line: '唐代华亭县云间铜镜……镜背竟刻着祖父当年记录广富林沉船位置的暗记！' },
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

// 四幕跌宕反转史料护宝剧情（起 -> 承 -> 转[学者反目] -> 合[佘山拦截]）
export const ACTS = {
  1: {
    actTitle: '第一幕 · 仓城旧信（起）',
    location: '明嘉靖大仓桥 · 水次西仓古渡',
    lines: [
      {
        speaker: 'shenbo',
        text: '林川，今夜秋汛退潮，大仓桥底的明代漕运古河床露出来了。这是你祖父当年留下的青铜捞钩——十二年前他在广富林勘查古玉后失踪，线索或许就在这些沉水旧物里。',
      },
      {
        speaker: 'axiupo',
        text: '（提着竹篮缓步走下石阶）川伢子，十二年前那个暴雨夜，你爷爷下水前曾把一块包着防水油纸的蓝印花布托给我——他说若他回不来，就等你长大认得大仓桥底的古碑时再交给你。',
      },
      {
        speaker: 'suwanqing',
        text: '阿绣婆记性最好！林小哥，仓城行市最近来了批高价收广富林黑陶与良渚玉琮的神秘买主。今晚先攒够纹银换条快船，水下暗流多，岸上人心更险。',
      },
      {
        speaker: 'linchuan',
        text: '谢谢阿绣婆、沈伯、晚晴姐……祖父一生守护松江文物，绝不会私卖国宝。今夜我提灯入水，一步步把当年的真相捞出水面！',
      },
    ],
  },
  2: {
    actTitle: '第二幕 · 秀野断缆（承）',
    location: '秀野桥急流 · 松江四鳃鲈原产地',
    lines: [
      {
        speaker: 'linchuan',
        text: '刚才在大仓桥捞起的唐代铜镜背面，竟刻着祖父的绝笔小字——「秀野急流，救生缆非暗礁磨断，乃利刃所割」！十二年前根本不是失足落水！',
      },
      {
        speaker: 'shenbo',
        text: '（眼眶发红）……是我没用。当夜暴雨倾盆，黑暗里有人割断了林兄的救生铁索，抢走了他刚出水的广富林玉琮拓本！我拼死才把年幼的你带回仓城……',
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
        text: '林川小友，多谢你替我把大仓桥与秀野桥的几处沉船定位都摸清了。你祖父当年宁死不肯交出广富林玉琮的水下坐标，如今倒让你替我找全了。',
      },
      {
        speaker: 'linchuan',
        text: '顾先生？！……十二年前割断祖父缆绳、勾结外商倒卖松江文物的黑手，竟然是你这个满口礼义的考据学者！',
      },
      {
        speaker: 'guqingyuan',
        text: '（冷笑推了推金丝眼镜）埋在淤泥里的四千年黑陶与玉琮，换成真金白银才叫价值！今夜暴风雨将至，我已经封锁了广富林水道——识相的把船上文物交出来！',
      },
      {
        speaker: 'chenlao',
        text: '（拄杖疾步赶来，怒目直指）顾清远！你伪造的海外文博借展批文早已被我查穿！1958 年我们在广富林一铲一铲挖出来的上海之根，岂容你这斯文败类盗卖外邦！',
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
          epilogue: `With ${cluesCount}/4 ironclad underwater clues recovered—from the severed lifeline to Gu Qingyuan’s smuggling ledger—you exposed the conspiracy in full. Curator Chen welcomed every treasure home to Guangfulin Underwater Museum as a hundred lotus lanterns lit Dacang Bridge.`,
        }
      : {
          code: 'SECRET TRUE ENDING S · 隐藏真结局',
          title: '云间昭雪 · 松江守脉人',
          poem: `「${boatName}」铁证如山洗沉冤，四千年广富林长明人间！`,
          epilogue: `你集齐了 ${cluesCount}/4 件十二年旧案水下铁证——从断刃救生铁索到顾清远走私账册，当众戳穿其勾结外商、害死祖父的惊天罪行！陈老馆长将全部国宝迎回广富林水下博物馆，沈伯与阿绣婆在大仓桥畔燃起百盏河灯，为祖父林远舟彻底昭雪！`,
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
    title: '大仓桥头 · 一碗热黄酒与葱油面',
    speaker: 'shenbo',
    avatar: 'assets/char_shenbo.jpg',
    desc: '林川浑身湿透爬回乌篷船，沈伯从炭炉上提起一壶温得发烫的仓城十年花雕，苏晚晴也顺手端来一碗刚出锅的四鳃鲈鲜汤葱油面。雾气腾腾里，桥洞下传来远处老船工低哼的松江摇橹调。',
    optA: {
      label: '敬沈伯第一杯热黄酒（听祖父当年在秀野桥救人的往事）',
      kind: 'o2_buff',
      result: '沈伯红着眼眶喝干半碗酒，把祖父留下的老皮水囊塞给你：下夜潜航氧气上限永久 +18，船底接应更稳当！',
    },
    optB: {
      label: '趁热吃面，向苏晚晴打听仓城布庄近况',
      kind: 'silver_clue',
      result: '苏晚晴压低声音告诉你顾清远近日在西仓码头暗雇了外地大船，并塞给你 260 两茶饭盘缠！',
    },
  },
  {
    day: 2,
    title: '石阶灯下 · 阿绣婆与松江蓝印花布',
    speaker: 'axiupo',
    avatar: 'assets/char_axiupo.jpg',
    desc: '大仓桥石阶旁，阿绣婆正借着暖黄灯笼收起刚染好的松江蓝印花布，靛青染料混着晚风散发淡淡草木香。听见沈伯摇橹哼起松江田山歌，阿绣婆笑眯眯地递来两块刚烤热的松江草头饼。',
    optA: {
      label: '帮阿婆收好蓝印花布，听她讲松江织布老手艺',
      kind: 'speed_buff',
      result: '阿婆赞你手脚麻利，赠你一对蓝印花布防寒护腕：下夜出钩与收绞速度永久提升 +15%！',
    },
    optB: {
      label: '请沈伯和阿婆对唱一曲《云间夜泊船歌》',
      kind: 'sing_boost',
      result: '清亮的江南船歌在水面上荡开，整座古渡灯火仿佛都暖了几分——士气大振，全水域渔获估价永久 +15%！',
    },
  },
  {
    day: 3,
    title: '方塔钟声 · 陈老馆长与深夜炭炉茶摊',
    speaker: 'chenlao',
    avatar: 'assets/char_chenlao.jpg',
    desc: '顾清远撕破脸皮后的深夜，松江老城静得只剩北宋方塔檐角的风铃声。陈老馆长展开 1958 年泛黄的广富林发掘手绘图，与林川、沈伯、苏晚晴围坐炭炉边分喝佘山兰笋茶、吃叶榭软糕，定下明日佘山星潭截船部署。',
    optA: {
      label: '以茶代酒，立誓守住广富林四千年文脉',
      kind: 'finale_power',
      result: '三人举杯相碰！林川心境如水：终夜全水域估价 +20%，且黄金狂潮门槛再降一档！',
    },
    optB: {
      label: '托苏晚晴连夜知会松江文博老友守住水口',
      kind: 'finale_time',
      result: '苏晚晴立刻放飞信鸽联络仓城水警与文博馆长：终夜决战航行时间额外 +12 秒！',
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
    callout: '这截青铜救生铁索断口齐整如刀削！绝不是暗礁磨断——十二年前，真有人在暴雨夜对祖父下了黑手！',
    calloutEn: 'Clean blade cut on this bronze lifeline—not reef wear! Someone severed grandfather’s rope 12 years ago!',
    dossier: '在大仓桥五孔石拱底淤泥中打捞出半截青铜救生索，金属断口呈斜向利刃切痕，彻底推翻“失足落水”旧说。',
  },
  {
    id: 'clue_rubbing',
    waterIdx: 1,
    name: '油纸玉琮拓本',
    nameEn: 'Waxed Yucong Rubbing',
    tag: '证物 ② · 秀野急流',
    speaker: 'shenbo',
    callout: '这是林兄当年亲手拓下的良渚玉琮密图！边角还缠着阿绣婆的蓝印花布线头——他到最后都在拼命藏住国宝坐标！',
    calloutEn: 'Grandfather’s waxed Yucong coordinate rubbing—still tied with A-Xiu’s indigo thread!',
    dossier: '藏于秀野桥急流深潭的防水油纸卷，记录着广富林水下核心层良渚玉琮的精确方位，证实当年有人抢图灭口。',
  },
  {
    id: 'clue_permit',
    waterIdx: 2,
    name: '伪造海外借展批文',
    nameEn: 'Forged Export Permit',
    tag: '证物 ③ · 广富林沉城',
    speaker: 'chenlao',
    callout: '好个顾清远！这份铜筒里的“海外借展批文”印章全是伪造的，签收方竟是境外地下拍卖行！',
    calloutEn: 'Gu Qingyuan’s sealed bronze tube holds forged museum export permits bound for an overseas auction house!',
    dossier: '自广富林沉城走私暗船掉落的蜡封铜筒，内藏伪造文博借展批文与洋行货单，直指顾清远盗卖国宝铁证。',
  },
  {
    id: 'clue_ledger',
    waterIdx: 3,
    name: '暗船走私铁皮账册',
    nameEn: 'Smuggler Iron Ledger',
    tag: '证物 ④ · 佘山星潭',
    speaker: 'suwanqing',
    callout: '抓到死穴了！这本压舱铁皮账册清清楚楚记着十二年前雇凶割缆的银两去向——顾清远这次插翅难飞！',
    calloutEn: 'Got him! This ballast ledger records every silver payment for the severed rope 12 years ago!',
    dossier: '于佘山星潭截获的走私暗船压舱铁皮账册，逐笔记录十二年前买凶断缆及历年倒卖松江古珍的罪证。',
  },
];
