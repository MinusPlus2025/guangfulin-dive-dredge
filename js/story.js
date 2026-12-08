// 《广富林·沉光捕捞》的虚构旧案。大仓桥、秀野桥、广富林与佘山是故事的地方参照。

export const WORLD_LORE = {
  title: '云间沉光录',
  summary:
    '松江素有「先有松江府，后有上海滩」之誉。明清漕运鼎盛时，无数官船与古珍沉眠于仓城大仓桥、秀野急流与广富林水底。十二年前，老文物修复师林远舟在广富林水下勘查古陶与良渚玉琮时离奇失踪；今夜秋汛退潮，孙辈船匠林川重执祖父遗留的明式青铜捞钩，在老船匠沈伯、仓城掌柜苏晚晴与学者顾清远之间，揭开一场盗卖松江国宝的惊天迷局……',
};

export const SCENE_HISTORY = {
  cangcheng: {
    tag: '仓城旧渡 · 大仓桥',
    speaker: 'shenbo',
    line: '从前漕船穿过五孔桥去仓城卸粮。退潮时，沿桥墩照一照，淤泥里有东西反光。',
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
    line: '盯住暗船的灯柱。等它从身前扫过，再从阴影里下潜。',
  },
};

export const MIRROR_CLUE_CALLOUT = {
  speaker: 'linchuan',
  zh: ['是祖父的刻痕。断索就在桥墩旁的浅水里。', '带回船底，沈伯认得他打的结。'],
  en: ['Grandfather’s mark. The lifeline is in the shallows by the pier.', 'Bring it to the boat. Shen will recognize his knot.'],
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
    role: '古玩考据学者',
    revealedRole: '暗船货主',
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
  text: ['十二年前，你祖父提着这盏灯下水，再没回来。', '林川，退潮了。先看看大仓桥下那面铜镜。'],
  textEn: ['Twelve years ago, your grandfather took this lantern down. He never came back.', 'Tide’s out, Lin Chuan. Look for the bronze mirror under Dacang Bridge.'],
};

const ACT_2_MIDSTREAM = {
  speaker: 'shenbo',
  text: ['没带回断索，我还认不出你祖父走的水路。', '今夜从秀野桥当中下水，留心急流。'],
  textEn: ['Without the lifeline, I can’t place your grandfather’s route.', 'We’ll go in midstream at Xiuye Bridge. Watch the current.'],
};

const ACT_2_RIDGE = {
  speaker: 'shenbo',
  text: ['断索上的结，是你祖父惯用的打法。', '他总沿着秀野石脊下潜，半途的气眼能补氧。'],
  textEn: ['I know that knot. Your grandfather always tied his line that way.', 'He used to dive along Xiuye’s stone ridge. There’s an air vent partway down.'],
};

export function getAct1OpeningLine(isEn = false) {
  return { speaker: ACT_1_OPENING.speaker, text: isEn ? ACT_1_OPENING.textEn : ACT_1_OPENING.text };
}

export function getAct2OpeningLine(lifelineDelivered, isEn = false) {
  const line = lifelineDelivered ? ACT_2_RIDGE : ACT_2_MIDSTREAM;
  return { speaker: line.speaker, text: isEn ? line.textEn : line.text };
}

export const ACTS = {
  1: {
    actTitle: '第一幕 · 仓城旧事',
    location: '大仓桥 · 旧漕渡',
    lines: [ACT_1_OPENING],
  },
  2: {
    actTitle: '第二幕 · 秀野急流',
    location: '秀野桥 · 深潭',
    lines: [
      ACT_2_MIDSTREAM,
      {
        speaker: 'shenbo',
        text: ['那夜雨大，缆忽然松了。我只来得及把你拽回船上。', '你祖父带着玉琮拓本下的水。到深潭里找找，说不定还在。'],
        textEn: ['The rain was coming down hard when the line went slack. I had just enough time to pull you aboard.', 'Your grandfather took a jade rubbing down with him. Look for it in the deep pool.'],
      },
      {
        speaker: 'suwanqing',
        text: ['西仓来了一拨高价收玉的人。我见他们进过顾先生的门。', '你要是愿替馆里留意古物，我替你抬抬估价。要现银，我手上也有。'],
        textEn: ['Some buyers came to West Wharf offering a fortune for jade. I saw them call on Professor Gu.', 'Look out for the museum’s relics, and I’ll raise your salvage rates. I can offer silver up front, too.'],
        choice: {
          optA: {
            label: '接下馆里的委托 · 估价倍率 +0.15',
            labelEn: 'Take the museum’s commission · Value multiplier +0.15',
            path: 'guardian',
            bonusText: '苏晚晴在册上改了估价。“我去跟馆里谈。你专心找东西，起了钩就稳稳带上来。”',
            bonusTextEn: 'Su changes a number in her ledger. “I’ll talk to the museum. You find what’s down there and bring it back in one piece.”',
          },
          optB: {
            label: '收下苏晚晴的盘缠 · +380 两',
            labelEn: 'Take Su’s advance · +380 silver',
            path: 'tycoon',
            bonusText: '苏晚晴把银子推过来。“三百八十两。归航后去找沈伯，买船还是置网，由你拿主意。”',
            bonusTextEn: 'Su slides the silver across. “Three hundred and eighty. See Shen when you get back. Boat or net, it’s your call.”',
          },
        },
      },
    ],
  },
  3: {
    actTitle: '第三幕 · 沉城借展书',
    location: '广富林 · 沉城水道',
    lines: [
      {
        speaker: 'guqingyuan',
        text: ['你祖父当年不肯说出那件玉琮的下落。', '十二年了，我总算摸清了进沉城的水道。'],
        textEn: ['Your grandfather never told me where the jade cong lay.', 'Twelve years on, I finally know the channel into the ruins.'],
      },
      {
        speaker: 'linchuan',
        text: '顾先生，你亲口问过他？那夜船上还有谁？',
        textEn: 'You asked him yourself, Professor Gu? Who else was on the boat that night?',
      },
      {
        speaker: 'guqingyuan',
        text: ['埋在淤泥里的四千年玉琮，换成真金白银才叫价值。', '“水道是我的人守着。把船上的古物交出来，我放你过去。”'],
        textEn: ['A four-thousand-year-old jade cong buried in silt is worth something when it turns into hard silver.', 'My people watch the channel. Hand over what’s on your boat, and I’ll let you through.'],
      },
      {
        speaker: 'chenlao',
        text: ['馆里从没签过那份海外借展。', '林川，下水找批文。我要看上面的印和收货人的名字。'],
        textEn: ['The museum never signed an overseas loan.', 'Lin Chuan, find that permit. I need the seal and the name of the consignee.'],
      },
      {
        speaker: 'shenbo',
        text: ['沈伯握住舵柄。“暗船已经往沉城下锚了。”', '“陈馆长能给你加估价。我这边还备着些银子。你要哪样？”'],
        textEn: ['Shen grips the tiller. “Gu’s boat is dropping anchor over the ruins.”', '“Chen can raise your salvage rates. I’ve put some silver aside. Take whichever helps.”'],
        choice: {
          optA: {
            label: '接下陈馆长的委托 · 估价倍率 +0.15',
            labelEn: 'Take Chen’s commission · Value multiplier +0.15',
            path: 'guardian',
            bonusText: '陈老馆长合上册子。“照你祖父的规矩，东西从哪儿起的，一件一件记下来。”',
            bonusTextEn: 'Chen closes his ledger. “Do it your grandfather’s way. Mark the place you bring each piece up from.”',
          },
          optB: {
            label: '收下沈伯的银子 · +380 两',
            labelEn: 'Take Shen’s silver · +380 silver',
            path: 'tycoon',
            bonusText: '沈伯解开银袋。“三百八十两，先收着。船底的灯我会留到最后。”',
            bonusTextEn: 'Shen unties the purse. “Three hundred and eighty. Take it. I’ll leave the lamp burning over the boat.”',
          },
        },
      },
    ],
  },
  4: {
    actTitle: '第四幕 · 佘山截船',
    location: '佘山 · 星潭水口',
    lines: [
      {
        speaker: 'suwanqing',
        text: ['乡亲们把顾清远的暗船堵在佘山水口。', '那条船上有本铁皮账册。找到账，才知道谁付了那夜的银子。'],
        textEn: ['The boatmen have Gu’s barge blocked in the channel below Sheshan.', 'There’s an ironbound ledger aboard. Find out who paid for what happened that night.'],
      },
      {
        speaker: 'guqingyuan',
        text: '就凭你这一条船？把探灯打亮。照着水口，别放人下去。',
        textEn: 'Just one boat? Light the searchlamp. Keep it on the channel. Let nobody down.',
      },
      {
        speaker: 'chenlao',
        text: '看到铁皮账册就捞起来。拿到手，记得顺着船灯回来。',
        textEn: 'Raise the ledger if you see it. Once you have it, follow your boat’s lamp back.',
      },
      {
        speaker: 'axiupo',
        text: '阿婆替你温着酒呢。灯还亮着，船还在，慢些回来。',
        textEn: 'I’ve put the wine on to warm. The lamp will be lit and the boat will be here. Take your time coming home.',
      },
      {
        speaker: 'linchuan',
        text: '我去找那本账。沈伯，替我看住船灯。',
        textEn: 'I’m going after the ledger. Shen, keep an eye on that lamp for me.',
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
          poem: `“${boatName}” came to rest beneath Dacang Bridge. Twelve years on, lanterns floated downriver for Lin Yuanzhou.`,
          epilogue: [
            `You brought back ${cluesCount}/4 pieces of evidence. With them, Curator Chen uncovered Gu’s scheme and cleared Lin Yuanzhou’s name.`,
            'Shen and A-Xiu Po set the lanterns on the water. As they drifted through the bridge arches, the boatmen began to sing.',
          ],
        }
      : {
          code: 'SECRET TRUE ENDING S · 隐藏真结局',
          title: '云间昭雪 · 松江守脉人',
          poem: `「${boatName}」泊在大仓桥下。隔了十二年，河灯终于为林远舟亮起。`,
          epilogue: [
            `你带回了 ${cluesCount}/4 件旧案证物。陈老馆长把这些证据串起来，查清了顾清远的买卖，也为林远舟洗清冤屈。`,
            '沈伯与阿绣婆把河灯放进水里。灯漂过桥洞时，老船工们轻轻唱了起来。',
          ],
        };
  }
  if (storyPath === 'guardian' && (museumCount >= 3 || bossKills >= 1 || score >= 4200)) {
    return isEn
      ? {
          code: 'TRUE ENDING A · HERITAGE KEEPER',
          title: 'Keeper of Guangfulin',
          poem: `At dawn, “${boatName}” crossed the bridge’s reflection once more.`,
          epilogue: [
            museumCount
              ? `Curator Chen catalogued ${museumCount} kinds of finds from your dives, with the locations you noted.`
              : 'Curator Chen took your dive notes and marked the channels for the next survey.',
            'Shen hung your grandfather’s lantern on the rail. The old case still has loose ends.',
          ],
        }
      : {
          code: 'TRUE ENDING · 真结局 A',
          title: '广富林护宝人',
          poem: `天亮时，「${boatName}」又划过大仓桥的倒影。`,
          epilogue: [
            museumCount
              ? `陈老馆长把你打捞的 ${museumCount} 种名物录入馆册，连同各自出水的位置一并记下。`
              : '陈老馆长收下你的潜游笔记，准备按你标出的水道再去勘查。',
            '沈伯把你祖父的灯挂回船舷。那桩旧案，还有几处没能查明。',
          ],
        };
  }
  if (storyPath === 'tycoon' || boatId === 'blue_sail' || score >= 5200) {
    return isEn
      ? {
          code: 'TRUE ENDING B · RIVER MAGNATE',
          title: 'Merchant of Yunjian',
          poem: boatId === 'blue_sail'
            ? `The indigo sail of “${boatName}” caught the morning wind over West Wharf.`
            : `“${boatName}” tied up at West Wharf as the stalls opened for morning trade.`,
          epilogue: ['Su Wanqing set out a bowl of perch soup and sat down to talk through the next cargo.', 'Across the bridge, Curator Chen is still looking for the missing evidence.'],
        }
      : {
          code: 'TRUE ENDING · 真结局 B',
          title: '云间水路商人',
          poem: boatId === 'blue_sail'
            ? `西仓开市时，「${boatName}」的蓝印帆正好吃上晨风。`
            : `「${boatName}」在西仓靠岸，行市刚开张。`,
          epilogue: ['苏晚晴端来一碗鲈汤，坐下和你盘算下一趟货。', '桥那头，陈老馆长还在找散落的证物。'],
        };
  }
  return isEn
    ? {
        code: 'ENDING C · MISTS REMAIN',
        title: 'Night Ferry Heir of Cangcheng',
        poem: `“${boatName}” made it back through the mist to Cangcheng.`,
        epilogue: ['Shen keeps the lantern lit for the next low tide.', 'Bring the severed lifeline back to him to open the Xiuye ridge route. The old case needs at least three pieces of evidence.'],
      }
    : {
        code: 'ENDING C · 迷雾未散',
        title: '仓城夜渡传人',
        poem: `「${boatName}」穿过夜雾，回到了仓城。`,
        epilogue: ['沈伯把灯留着，等下一次退潮。', '把断索带回交给沈伯，就能从秀野石脊下水。旧案至少需要三件证物。'],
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
    speaker: 'shenbo',
    callout: ['这结是你祖父打的。断口齐得像用刀割过。', '明夜我把船停在秀野石脊上方。'],
    calloutEn: ['Your grandfather tied this knot. The end looks cleanly cut.', 'Tomorrow night I’ll moor above the ridge at Xiuye.'],
    dossier: '从大仓桥墩旁打捞的半截救生索。沈伯认出了林远舟打的结，断口留着利刃的切痕。',
    dossierEn: 'Half a lifeline recovered beside a Dacang Bridge pier. Shen recognized Lin Yuanzhou’s knot. A blade left a clean cut.',
    tagEn: 'Evidence 1 · Dacang Bridge',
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
    dossier: '从秀野急流里捞出的油纸卷，用蓝印花布线扎着。拓本的页角画有一条通往广富林沉城的水路。',
    dossierEn: 'An oilskin roll from the Xiuye rapids, tied with indigo thread. The corner of the rubbing shows a route into the Guangfulin ruins.',
    tagEn: 'Evidence 2 · Xiuye Rapids',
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
    dossier: '蜡封铜筒里装着一份借展批文。印章与馆里留存的不同，收货一栏写的是一家地下拍卖行。',
    dossierEn: 'A loan permit from a wax-sealed copper tube. The seal differs from the museum’s, and the consignee is a black-market auction house.',
    tagEn: 'Evidence 3 · Guangfulin Ruins',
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
    dossier: '佘山暗船的铁皮账册上，有一笔十二年前风雨夜的支出。付款旁注写着那根救生索。',
    dossierEn: 'An ironbound ledger from the barge at Sheshan. A payment dated to the storm twelve years ago carries a note about the lifeline.',
    tagEn: 'Evidence 4 · Sheshan',
  },
];
