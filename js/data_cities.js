/**
 * 三国志14风格大战略 - 城池与战略“府”数据
 * 包含核心名城与下辖战略府（据点），构成涂色与兵站网络核心
 */

export const CITIES = [
  // 1. 曹魏大本营：许昌
  {
    id: 'xuchang',
    name: '许昌',
    faction: 'wei',
    col: 46, row: 28,
    soldiers: 35000,
    maxSoldiers: 100000,
    gold: 15000,
    food: 65000,
    durability: 4200,
    maxDurability: 5000,
    officers: ['caocao', 'guojia', 'xunyu', 'xiahoudun', 'xiahouyuan', 'xuchu', 'dianwei'],
    governor: 'caocao',
    fiefs: ['xuchang_core', 'guandu', 'baima', 'yanling']
  },
  // 2. 曹魏旧都洛阳（天下中心）
  {
    id: 'luoyang',
    name: '洛阳',
    faction: 'wei',
    col: 39, row: 24,
    soldiers: 28000,
    maxSoldiers: 100000,
    gold: 12000,
    food: 50000,
    durability: 4500,
    maxDurability: 6000,
    officers: ['simayi', 'jiaxu'],
    governor: 'simayi',
    fiefs: ['luoyang_core', 'hulaoguan', 'hanguguan']
  },
  // 3. 西北雄关：长安
  {
    id: 'changan',
    name: '长安',
    faction: 'wei',
    col: 28, row: 25,
    soldiers: 25000,
    maxSoldiers: 80000,
    gold: 9000,
    food: 42000,
    durability: 4800,
    maxDurability: 6000,
    officers: ['zhangliao'],
    governor: 'zhangliao',
    fiefs: ['changan_core', 'tongguan', 'chencang']
  },

  // 4. 蜀汉基业：江陵（赤壁之后刘备立足点）
  {
    id: 'jiangling',
    name: '江陵',
    faction: 'shu',
    col: 38, row: 38,
    soldiers: 30000,
    maxSoldiers: 80000,
    gold: 10000,
    food: 55000,
    durability: 3800,
    maxDurability: 5000,
    officers: ['liubei', 'guanyu', 'zhangfei', 'zhugeliang', 'zhaoyun'],
    governor: 'liubei',
    fiefs: ['jiangling_core', 'dangyang', 'huarong', 'chibi']
  },
  // 5. 蜀汉天府：成都
  {
    id: 'chengdu',
    name: '成都',
    faction: 'shu',
    col: 15, row: 38,
    soldiers: 26000,
    maxSoldiers: 90000,
    gold: 13000,
    food: 70000,
    durability: 4000,
    maxDurability: 5000,
    officers: ['machao', 'huangzhong', 'weiyan', 'pangtong'],
    governor: 'machao',
    fiefs: ['chengdu_core', 'jiange', 'mianzhu']
  },

  // 6. 孙吴帝都：建业
  {
    id: 'jianye',
    name: '建业',
    faction: 'wu',
    col: 62, row: 34,
    soldiers: 32000,
    maxSoldiers: 90000,
    gold: 14000,
    food: 60000,
    durability: 4200,
    maxDurability: 5000,
    officers: ['sunquan', 'sunce', 'zhouyu', 'luxun', 'lvmeng', 'taishici', 'ganning'],
    governor: 'sunquan',
    fiefs: ['jianye_core', 'ruxukou', 'moling', 'wuhu']
  },

  // 7. 河北霸主：邺城
  {
    id: 'yecheng',
    name: '邺城',
    faction: 'yuan',
    col: 48, row: 17,
    soldiers: 40000,
    maxSoldiers: 100000,
    gold: 18000,
    food: 80000,
    durability: 4200,
    maxDurability: 5000,
    officers: ['yuanshao', 'yanliang', 'wenchou', 'tianfeng'],
    governor: 'yuanshao',
    fiefs: ['yecheng_core', 'nanpi', 'guangzong']
  },

  // 8. 徐州争霸：下邳（吕布驻地）
  {
    id: 'xiapi',
    name: '下邳',
    faction: 'lvbu',
    col: 57, row: 25,
    soldiers: 22000,
    maxSoldiers: 70000,
    gold: 8000,
    food: 35000,
    durability: 3500,
    maxDurability: 4500,
    officers: ['lvbu', 'chenggong', 'gaoshun', 'diaochan'],
    governor: 'lvbu',
    fiefs: ['xiapi_core', 'xiaopei', 'pengcheng']
  },

  // 9. 荆楚锁钥：襄阳
  {
    id: 'xiangyang',
    name: '襄阳',
    faction: 'neutral',
    col: 39, row: 32,
    soldiers: 18000,
    maxSoldiers: 70000,
    gold: 6000,
    food: 30000,
    durability: 4000,
    maxDurability: 5000,
    officers: [],
    governor: null,
    fiefs: ['xiangyang_core', 'fancheng', 'bowang']
  }
];

// 战略“府”（Fiefs/Counties/Passes） - 兵站中继与区域内政
export const FIEFS = [
  // 许昌周边
  { id: 'xuchang_core', name: '颍川', cityId: 'xuchang', col: 45, row: 27, faction: 'wei', goldPerTurn: 450, foodPerTurn: 1600, overseer: null, level: 3 },
  { id: 'guandu', name: '官渡', cityId: 'xuchang', col: 46, row: 23, faction: 'wei', goldPerTurn: 300, foodPerTurn: 1200, overseer: null, level: 2 },
  { id: 'baima', name: '白马', cityId: 'xuchang', col: 49, row: 22, faction: 'wei', goldPerTurn: 260, foodPerTurn: 1000, overseer: null, level: 2 },
  { id: 'yanling', name: '鄢陵', cityId: 'xuchang', col: 47, row: 30, faction: 'wei', goldPerTurn: 220, foodPerTurn: 900, overseer: null, level: 1 },

  // 洛阳周边与关隘
  { id: 'luoyang_core', name: '洛阳府', cityId: 'luoyang', col: 38, row: 23, faction: 'wei', goldPerTurn: 500, foodPerTurn: 1500, overseer: null, level: 3 },
  { id: 'hulaoguan', name: '虎牢关', cityId: 'luoyang', col: 42, row: 25, faction: 'wei', isPass: true, goldPerTurn: 200, foodPerTurn: 800, overseer: null, level: 3 },
  { id: 'hanguguan', name: '函谷关', cityId: 'luoyang', col: 34, row: 24, faction: 'wei', isPass: true, goldPerTurn: 180, foodPerTurn: 750, overseer: null, level: 3 },

  // 长安周边
  { id: 'changan_core', name: '长安府', cityId: 'changan', col: 27, row: 24, faction: 'wei', goldPerTurn: 420, foodPerTurn: 1400, overseer: null, level: 3 },
  { id: 'tongguan', name: '潼关', cityId: 'changan', col: 32, row: 25, faction: 'wei', isPass: true, goldPerTurn: 210, foodPerTurn: 800, overseer: null, level: 3 },
  { id: 'chencang', name: '陈仓', cityId: 'changan', col: 23, row: 26, faction: 'wei', goldPerTurn: 200, foodPerTurn: 850, overseer: null, level: 2 },

  // 邺城周边（河北）
  { id: 'yecheng_core', name: '魏郡', cityId: 'yecheng', col: 47, row: 16, faction: 'yuan', goldPerTurn: 550, foodPerTurn: 2000, overseer: null, level: 3 },
  { id: 'nanpi', name: '南皮', cityId: 'yecheng', col: 54, row: 14, faction: 'yuan', goldPerTurn: 350, foodPerTurn: 1400, overseer: null, level: 2 },
  { id: 'guangzong', name: '广宗', cityId: 'yecheng', col: 49, row: 13, faction: 'yuan', goldPerTurn: 280, foodPerTurn: 1100, overseer: null, level: 2 },

  // 江陵周边（荆楚）
  { id: 'jiangling_core', name: '南郡', cityId: 'jiangling', col: 37, row: 37, faction: 'shu', goldPerTurn: 450, foodPerTurn: 1700, overseer: null, level: 3 },
  { id: 'dangyang', name: '当阳', cityId: 'jiangling', col: 36, row: 35, faction: 'shu', goldPerTurn: 260, foodPerTurn: 1050, overseer: null, level: 2 },
  { id: 'huarong', name: '华容', cityId: 'jiangling', col: 41, row: 38, faction: 'shu', goldPerTurn: 240, foodPerTurn: 980, overseer: null, level: 2 },
  { id: 'chibi', name: '赤壁', cityId: 'jiangling', col: 45, row: 40, faction: 'shu', goldPerTurn: 300, foodPerTurn: 1100, overseer: null, level: 2 },

  // 成都周边（巴蜀）
  { id: 'chengdu_core', name: '蜀郡', cityId: 'chengdu', col: 14, row: 37, faction: 'shu', goldPerTurn: 500, foodPerTurn: 2100, overseer: null, level: 3 },
  { id: 'jiange', name: '剑阁', cityId: 'chengdu', col: 19, row: 31, faction: 'shu', isPass: true, goldPerTurn: 180, foodPerTurn: 750, overseer: null, level: 3 },
  { id: 'mianzhu', name: '绵竹', cityId: 'chengdu', col: 16, row: 34, faction: 'shu', goldPerTurn: 250, foodPerTurn: 1000, overseer: null, level: 2 },

  // 建业周边（江东）
  { id: 'jianye_core', name: '丹阳', cityId: 'jianye', col: 61, row: 33, faction: 'wu', goldPerTurn: 520, foodPerTurn: 1800, overseer: null, level: 3 },
  { id: 'ruxukou', name: '濡须口', cityId: 'jianye', col: 56, row: 36, faction: 'wu', goldPerTurn: 280, foodPerTurn: 1100, overseer: null, level: 2 },
  { id: 'moling', name: '秣陵', cityId: 'jianye', col: 64, row: 35, faction: 'wu', goldPerTurn: 260, foodPerTurn: 980, overseer: null, level: 2 },
  { id: 'wuhu', name: '芜湖', cityId: 'jianye', col: 59, row: 38, faction: 'wu', goldPerTurn: 250, foodPerTurn: 950, overseer: null, level: 2 },

  // 下邳周边（徐州）
  { id: 'xiapi_core', name: '下邳府', cityId: 'xiapi', col: 56, row: 24, faction: 'lvbu', goldPerTurn: 380, foodPerTurn: 1300, overseer: null, level: 2 },
  { id: 'xiaopei', name: '小沛', cityId: 'xiapi', col: 52, row: 24, faction: 'lvbu', goldPerTurn: 280, foodPerTurn: 1100, overseer: null, level: 2 },
  { id: 'pengcheng', name: '彭城', cityId: 'xiapi', col: 54, row: 22, faction: 'lvbu', goldPerTurn: 290, foodPerTurn: 1150, overseer: null, level: 2 },

  // 襄阳周边（中立要冲）
  { id: 'xiangyang_core', name: '襄阳府', cityId: 'xiangyang', col: 38, row: 31, faction: 'neutral', goldPerTurn: 350, foodPerTurn: 1200, overseer: null, level: 2 },
  { id: 'fancheng', name: '樊城', cityId: 'xiangyang', col: 39, row: 30, faction: 'neutral', goldPerTurn: 240, foodPerTurn: 950, overseer: null, level: 2 },
  { id: 'bowang', name: '博望', cityId: 'xiangyang', col: 42, row: 31, faction: 'neutral', goldPerTurn: 220, foodPerTurn: 900, overseer: null, level: 1 }
];

export function getCity(id) {
  return CITIES.find(c => c.id === id);
}

export function getFief(id) {
  return FIEFS.find(f => f.id === id);
}
