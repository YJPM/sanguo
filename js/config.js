/**
 * 三国志14风格大战略游戏 - 核心配置与常数
 */

export const CONFIG = {
  // 地图尺寸（六角格坐标）
  MAP_COLS: 84, // 东西跨度
  MAP_ROWS: 56, // 南北跨度
  HEX_SIZE: 32, // 六角格外接圆半径（像素）

  // 时间与回合系统
  TICKS_PER_DECA: 30, // 每旬 30 步（模拟 10 天，每日一步）
  DEFAULT_SPEED: 1, // 推进速度倍率

  // 兵站断粮常数
  SUPPLY_CUT_DEF_PENALTY: 0.65, // 断粮防御力降低 65%
  SUPPLY_CUT_ATK_PENALTY: 0.60, // 断粮攻击力降低 60%
  SUPPLY_CUT_MORALE_DROP: 1.5, // 每日士气掉落
  SUPPLY_CUT_SOLDIER_DROP: 0.03, // 每日兵力饥饿损耗 3%

  // 资源消耗
  FOOD_PER_1000_SOLDIER_DAY: 1.2, // 每千人每日耗粮
};

// 势力定义（颜色、象征、旗帜）
export const FACTIONS = {
  wei: {
    id: 'wei',
    name: '曹操',
    shortName: '魏',
    leader: '曹操',
    color: '#2563eb', // 霸气深蓝
    lightColor: 'rgba(37, 99, 235, 0.42)',
    borderColor: '#60a5fa',
    badge: '魏',
    desc: '奉天子以令不臣，兵多将广，智谋之士如云。',
  },
  shu: {
    id: 'shu',
    name: '刘备',
    shortName: '蜀',
    leader: '刘备',
    color: '#16a34a', // 正统竹青绿
    lightColor: 'rgba(22, 163, 74, 0.42)',
    borderColor: '#4ade80',
    badge: '蜀',
    desc: '汉室胄裔，仁德昭著，五虎神将冠绝天下。',
  },
  wu: {
    id: 'wu',
    name: '孙权',
    shortName: '吴',
    leader: '孙权',
    color: '#dc2626', // 江东烈火红
    lightColor: 'rgba(220, 38, 38, 0.42)',
    borderColor: '#f87171',
    badge: '吴',
    desc: '据江东六郡，水军天下无敌，父兄基业人才济济。',
  },
  yuan: {
    id: 'yuan',
    name: '袁绍',
    shortName: '袁',
    leader: '袁绍',
    color: '#d97706', // 名门高贵琥珀金
    lightColor: 'rgba(217, 119, 6, 0.42)',
    borderColor: '#fbbf24',
    badge: '袁',
    desc: '四世三公，河北霸主，带甲百万，粮草无算。',
  },
  lvbu: {
    id: 'lvbu',
    name: '吕布',
    shortName: '吕',
    leader: '吕布',
    color: '#9333ea', // 乱世魔王紫
    lightColor: 'rgba(147, 51, 234, 0.42)',
    borderColor: '#c084fc',
    badge: '吕',
    desc: '人中吕布，马中赤兔，勇冠三军，无人可撄其锋。',
  },
  neutral: {
    id: 'neutral',
    name: '在野/中立',
    shortName: '野',
    leader: '无',
    color: '#64748b', // 荒芜中性灰
    lightColor: 'rgba(100, 116, 139, 0.18)',
    borderColor: '#94a3b8',
    badge: '无',
    desc: '无主之地。',
  }
};

// 地形类型定义
export const TERRAIN = {
  PLAINS: {
    id: 'plains',
    name: '平原',
    color: '#4f772d',
    bgColor: '#31572c',
    moveCost: 1.0,
    defBonus: 0.0,
    canBuild: true,
    desc: '平坦旷野，行军便捷，适合大兵团野战。'
  },
  GRASS: {
    id: 'grass',
    name: '草地',
    color: '#6b9080',
    bgColor: '#4d7c0f',
    moveCost: 1.1,
    defBonus: 0.05,
    canBuild: true,
    desc: '起伏草野，骑步兵皆宜。'
  },
  FOREST: {
    id: 'forest',
    name: '密林',
    color: '#132a13',
    bgColor: '#1b4332',
    moveCost: 1.7,
    defBonus: 0.25,
    canBuild: false,
    desc: '丛林幽深，行军迟缓，防御与伏击极佳。'
  },
  MOUNTAIN: {
    id: 'mountain',
    name: '崇山',
    color: '#3d3429',
    bgColor: '#2b231a',
    moveCost: 99.0, // 无法直接通行，需绕道关隘要道
    defBonus: 0.50,
    canBuild: false,
    desc: '高山耸峙，大军无法翻越，天然险阻。'
  },
  HILLS: {
    id: 'hills',
    name: '丘陵',
    color: '#58493b',
    bgColor: '#443627',
    moveCost: 1.9,
    defBonus: 0.30,
    canBuild: false,
    desc: '山峦起伏，地势险阻，易守难攻。'
  },
  RIVER: {
    id: 'river',
    name: '大江大河',
    color: '#1d4e89',
    bgColor: '#00296b',
    moveCost: 2.2, // 水战阵型移速正常，陆战阵型变慢
    defBonus: -0.1,
    canBuild: false,
    desc: '黄河长江天险，水军如鱼得水，陆军迟滞。'
  },
  PASS: {
    id: 'pass',
    name: '关隘',
    color: '#78350f',
    bgColor: '#451a03',
    moveCost: 1.0,
    defBonus: 0.60,
    canBuild: false,
    desc: '天下雄关，一夫当关，万夫莫开！'
  }
};

// 阵型定义（三14核心精髓）
export const FORMATIONS = {
  YULIN: {
    id: 'yulin',
    name: '鱼鳞阵',
    icon: '🛡️',
    type: 'balanced',
    atkMult: 1.2,
    defMult: 1.25,
    mobility: 13, // 基础移动点数
    range: 1, // 近战
    paintRadius: 1, // 涂色半径（1格）
    siegeMult: 0.8,
    desc: '攻防兼备的王道阵型，野战对抗平稳，不易被突破。'
  },
  FENGSHI: {
    id: 'fengshi',
    name: '锋矢阵',
    icon: '⚡',
    type: 'assault',
    atkMult: 1.45,
    defMult: 0.85,
    mobility: 19, // 高速
    range: 1,
    paintRadius: 1,
    siegeMult: 0.7,
    desc: '锥形突击阵型，机动力与攻击极高，擅长奔袭敌后截断粮道！'
  },
  YANXING: {
    id: 'yanxing',
    name: '雁行阵',
    icon: '🏹',
    type: 'ranged',
    atkMult: 1.1,
    defMult: 0.75,
    mobility: 12,
    range: 2, // 远程射程 2 格！不吃近战反击
    paintRadius: 1,
    siegeMult: 0.5,
    desc: '远程弓弩阵型，隔格倾泻箭雨，自身不承受近战反伤。'
  },
  FANGYUAN: {
    id: 'fangyuan',
    name: '方圆阵',
    icon: '🏰',
    type: 'defense',
    atkMult: 0.85,
    defMult: 1.85, // 铁壁防御
    mobility: 10,
    range: 1,
    paintRadius: 1,
    siegeMult: 0.6,
    desc: '铁桶重装防御，坚如磐石，极度克制暴击，扼守要塞必选。'
  },
  HEYI: {
    id: 'heyi',
    name: '鹤翼阵',
    icon: '🦅',
    type: 'spread',
    atkMult: 1.0,
    defMult: 0.95,
    mobility: 14,
    range: 1,
    paintRadius: 2, // 宽幅涂色！
    siegeMult: 0.7,
    desc: '两翼展开大范围占领，涂色范围极宽，开疆拓土与包抄神器。'
  },
  CHONGCHE: {
    id: 'chongche',
    name: '冲车队',
    icon: '🪵',
    type: 'siege',
    atkMult: 0.5,
    defMult: 0.7,
    mobility: 8,
    range: 1,
    paintRadius: 1,
    siegeMult: 3.5, // 对城池耐久造成毁灭性打击！
    desc: '攻城巨械，野战脆弱，但对城墙关隘耐久有摧枯拉朽之威。'
  }
};

// 武将战法定义
export const TACTICS = {
  WEIWU: {
    id: 'weiwu',
    name: '魏武之强',
    type: 'buff',
    quote: '山不厌高，海不厌深！周公吐哺，天下归心！',
    effectDesc: '周围己方全军攻击+40%，机动力大幅上升！',
    cooldown: 5,
    color: '#3b82f6'
  },
  JUNSHEN: {
    id: 'junshen',
    name: '军神降临',
    type: 'damage_morale',
    quote: '关某刀下，不斩无名之辈！鼠辈受死！',
    effectDesc: '对敌军造成毁灭性重创，敌军士气狂泄35点！',
    cooldown: 6,
    color: '#22c55e'
  },
  WANREN: {
    id: 'wanren',
    name: '万人之敌',
    type: 'damage_chaos',
    quote: '燕人张翼德在此！谁敢与我决一死战？！',
    effectDesc: '爆烈咆哮震撼全场，重创敌军并陷入混乱状态！',
    cooldown: 5,
    color: '#eab308'
  },
  TIANXIA: {
    id: 'tianxia',
    name: '天下无双',
    type: 'execute',
    quote: '尔等宵小，也配与某争锋？看某画戟翻飞！',
    effectDesc: '绝顶单体秒杀爆发，敌军死伤过半，陷入动摇！',
    cooldown: 6,
    color: '#a855f7'
  },
  SHENSUAN: {
    id: 'shensuan',
    name: '神算鬼谋',
    type: 'chaos_all',
    quote: '运筹于帷幄之中，决胜于千里之外！',
    effectDesc: '敌军全员陷入大混乱、足止，全能力大幅暴跌！',
    cooldown: 6,
    color: '#06b6d4'
  },
  SHENHUO: {
    id: 'shenhuo',
    name: '神火烈焰',
    type: 'burn',
    quote: '谈笑间，樯橹灰飞烟灭！大火起兮！',
    effectDesc: '漫天火雨焚烧敌阵，持续灼烧兵力与防御设施！',
    cooldown: 5,
    color: '#ef4444'
  },
  DANQI: {
    id: 'danqi',
    name: '单骑突破',
    type: 'penetrate',
    quote: '吾乃常山赵子龙也！百万军中如入无人之境！',
    effectDesc: '攻防暴涨，无视反击突破敌阵，己方士气大振！',
    cooldown: 4,
    color: '#38bdf8'
  },
  DADE: {
    id: 'dade',
    name: '大德仁泽',
    type: 'heal',
    quote: '汉室危殆，备虽不才，誓与天下共讨国贼！',
    effectDesc: '全军伤兵迅速恢复，全员士气恢复满值！',
    cooldown: 6,
    color: '#10b981'
  }
};
