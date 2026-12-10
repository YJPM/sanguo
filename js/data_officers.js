/**
 * 三国名将库 - 50+ 精选三国文臣武将
 * 包含五维（统帅、武力、智力、政治、魅力）、专属个性、战法配置
 */

export const OFFICERS = [
  // ================= 曹魏名将 =================
  {
    id: 'caocao',
    name: '曹操',
    avatar: '曹',
    faction: 'wei',
    stats: { lead: 98, might: 72, intel: 91, pol: 94, cha: 96 },
    traits: ['奸雄', '屯田', '英姿'],
    tactic: 'WEIWU',
    loyalty: 100,
    title: '魏王/丞相',
    bio: '字孟德。治世之能臣，乱世之奸雄。雄才大略，统一北方。'
  },
  {
    id: 'guojia',
    name: '郭嘉',
    avatar: '郭',
    faction: 'wei',
    stats: { lead: 52, might: 15, intel: 98, pol: 84, cha: 88 },
    traits: ['天妒', '神算', '机智'],
    tactic: 'SHENSUAN',
    loyalty: 95,
    title: '军祭酒',
    bio: '字奉孝。曹操最倚重之智囊谋士，料敌机先，算无遗策。'
  },
  {
    id: 'simayi',
    name: '司马懿',
    avatar: '懿',
    faction: 'wei',
    stats: { lead: 99, might: 63, intel: 96, pol: 93, cha: 89 },
    traits: ['深谋', '狼顾', '坚守'],
    tactic: 'SHENSUAN',
    loyalty: 90,
    title: '太傅',
    bio: '字仲达。深沉隐忍，长于谋略，多次抵御诸葛亮北伐。'
  },
  {
    id: 'zhangliao',
    name: '张辽',
    avatar: '辽',
    faction: 'wei',
    stats: { lead: 95, might: 92, intel: 78, pol: 58, cha: 83 },
    traits: ['威震', '疾走', '骁勇'],
    tactic: 'JUNSHEN',
    loyalty: 95,
    title: '征东将军',
    bio: '字文远。五子良将之首。威震逍遥津，八百骑破十万吴军。'
  },
  {
    id: 'xiahoudun',
    name: '夏侯惇',
    avatar: '惇',
    faction: 'wei',
    stats: { lead: 89, might: 90, intel: 60, pol: 72, cha: 88 },
    traits: ['豪勇', '督战'],
    tactic: 'WANREN',
    loyalty: 100,
    title: '大将军',
    bio: '字元让。曹魏元勋，拔矢啖睛，性格烈勇，深得士卒爱戴。'
  },
  {
    id: 'xiahouyuan',
    name: '夏侯渊',
    avatar: '渊',
    faction: 'wei',
    stats: { lead: 87, might: 91, intel: 55, pol: 61, cha: 80 },
    traits: ['疾走', '突击'],
    tactic: 'DANQI',
    loyalty: 95,
    title: '征西将军',
    bio: '字妙才。善于长途奔袭，虎步关右，所向无前。'
  },
  {
    id: 'xuchu',
    name: '许褚',
    avatar: '褚',
    faction: 'wei',
    stats: { lead: 69, might: 96, intel: 36, pol: 20, cha: 65 },
    traits: ['虎痴', '护卫', '死战'],
    tactic: 'WANREN',
    loyalty: 98,
    title: '武卫中郎将',
    bio: '字仲康。容貌雄毅，勇力绝人，号称“虎痴”。'
  },
  {
    id: 'dianwei',
    name: '典韦',
    avatar: '韦',
    faction: 'wei',
    stats: { lead: 68, might: 97, intel: 35, pol: 29, cha: 60 },
    traits: ['古之恶来', '死战'],
    tactic: 'WANREN',
    loyalty: 100,
    title: '校尉',
    bio: '相貌魁梧，臂力过人。宛城之战舍生护卫曹操，壮烈战死。'
  },
  {
    id: 'xunyu',
    name: '荀彧',
    avatar: '彧',
    faction: 'wei',
    stats: { lead: 53, might: 14, intel: 95, pol: 99, cha: 93 },
    traits: ['王佐', '内政', '清正'],
    tactic: 'SHENSUAN',
    loyalty: 92,
    title: '尚书令',
    bio: '字文若。曹操的“张子房”，居中筹策二十载，举荐无数名士。'
  },
  {
    id: 'jiaxu',
    name: '贾诩',
    avatar: '诩',
    faction: 'wei',
    stats: { lead: 86, might: 48, intel: 97, pol: 85, cha: 60 },
    traits: ['毒士', '洞察', '自保'],
    tactic: 'SHENSUAN',
    loyalty: 88,
    title: '太尉',
    bio: '字文和。算无遗策的乱武毒士，审时度势，算人攻心极尽其微。'
  },

  // ================= 蜀汉名将 =================
  {
    id: 'liubei',
    name: '刘备',
    avatar: '备',
    faction: 'shu',
    stats: { lead: 82, might: 77, intel: 78, pol: 80, cha: 99 },
    traits: ['大德', '逃跑', '英名'],
    tactic: 'DADE',
    loyalty: 100,
    title: '汉昭烈帝',
    bio: '字玄德。弘毅宽厚，知人待士，百折不挠，三分天下有其一。'
  },
  {
    id: 'guanyu',
    name: '关羽',
    avatar: '羽',
    faction: 'shu',
    stats: { lead: 97, might: 97, intel: 75, pol: 63, cha: 93 },
    traits: ['神将', '威风', '水战'],
    tactic: 'JUNSHEN',
    loyalty: 100,
    title: '前将军',
    bio: '字云长。五虎大将之首。忠义盖世，水淹七军，威震华夏！'
  },
  {
    id: 'zhangfei',
    name: '张飞',
    avatar: '飞',
    faction: 'shu',
    stats: { lead: 86, might: 98, intel: 33, pol: 22, cha: 45 },
    traits: ['斗神', '鲁莽', '豪胆'],
    tactic: 'WANREN',
    loyalty: 100,
    title: '右将军',
    bio: '字翼德。当阳桥头一声大喝喝退百万曹兵，勇猛无俦。'
  },
  {
    id: 'zhugeliang',
    name: '诸葛亮',
    avatar: '亮',
    faction: 'shu',
    stats: { lead: 98, might: 38, intel: 100, pol: 98, cha: 95 },
    traits: ['卧龙', '神算', '八阵'],
    tactic: 'SHENSUAN',
    loyalty: 100,
    title: '丞相/武乡侯',
    bio: '字孔明。草庐隆中对，神机妙算，鞠躬尽瘁，死而后已。'
  },
  {
    id: 'zhaoyun',
    name: '赵云',
    avatar: '云',
    faction: 'shu',
    stats: { lead: 92, might: 96, intel: 76, pol: 65, cha: 91 },
    traits: ['洞察', '单骑', '骁将'],
    tactic: 'DANQI',
    loyalty: 100,
    title: '翊军将军',
    bio: '字子龙。常山赵子龙！七进七出长坂坡，一身是胆！'
  },
  {
    id: 'machao',
    name: '马超',
    avatar: '超',
    faction: 'shu',
    stats: { lead: 91, might: 97, intel: 44, pol: 26, cha: 82 },
    traits: ['神威', '突击', '骑神'],
    tactic: 'DANQI',
    loyalty: 90,
    title: '骠骑将军',
    bio: '字孟起。西凉锦马超！杀得曹操割须弃袍，威震西陲。'
  },
  {
    id: 'huangzhong',
    name: '黄忠',
    avatar: '忠',
    faction: 'shu',
    stats: { lead: 86, might: 93, intel: 60, pol: 52, cha: 75 },
    traits: ['老益壮', '弓神'],
    tactic: 'DANQI',
    loyalty: 95,
    title: '后将军',
    bio: '字汉升。老当益壮，定军山一战斩杀夏侯渊，勇冠三军。'
  },
  {
    id: 'weiyan',
    name: '魏延',
    avatar: '延',
    faction: 'shu',
    stats: { lead: 86, might: 92, intel: 69, pol: 48, cha: 45 },
    traits: ['奇袭', '反骨', '勇猛'],
    tactic: 'DANQI',
    loyalty: 80,
    title: '镇北将军',
    bio: '字文长。勇猛过人，善于奇兵出击，曾镇守汉中十余年。'
  },
  {
    id: 'pangtong',
    name: '庞统',
    avatar: '统',
    faction: 'shu',
    stats: { lead: 78, might: 34, intel: 97, pol: 85, cha: 69 },
    traits: ['凤雏', '奇谋'],
    tactic: 'SHENSUAN',
    loyalty: 95,
    title: '军师中郎将',
    bio: '字士元。号“凤雏”，才智过人，助刘备定益州立下大功。'
  },

  // ================= 孙吴名将 =================
  {
    id: 'sunquan',
    name: '孙权',
    avatar: '权',
    faction: 'wu',
    stats: { lead: 76, might: 67, intel: 80, pol: 89, cha: 95 },
    traits: ['坐断', '水战', '善御'],
    tactic: 'DADE',
    loyalty: 100,
    title: '吴大帝',
    bio: '字仲谋。生子当如孙仲谋！承父兄余烈，坐断东南，开创东吴。'
  },
  {
    id: 'sunce',
    name: '孙策',
    avatar: '策',
    faction: 'wu',
    stats: { lead: 92, might: 92, intel: 69, pol: 70, cha: 92 },
    traits: ['小霸王', '勇猛', '威风'],
    tactic: 'DANQI',
    loyalty: 100,
    title: '讨逆将军',
    bio: '字伯符。勇冠一世，号称“小霸王”，奠定江东基业。'
  },
  {
    id: 'zhouyu',
    name: '周瑜',
    avatar: '瑜',
    faction: 'wu',
    stats: { lead: 97, might: 71, intel: 96, pol: 86, cha: 94 },
    traits: ['火神', '英姿', '水神'],
    tactic: 'SHENHUO',
    loyalty: 100,
    title: '大都督',
    bio: '字公瑾。美周郎！赤壁鏖兵火烧连环船，破曹操数十万大军。'
  },
  {
    id: 'luxun',
    name: '陆逊',
    avatar: '逊',
    faction: 'wu',
    stats: { lead: 96, might: 69, intel: 95, pol: 87, cha: 90 },
    traits: ['深谋', '火攻', '沉着'],
    tactic: 'SHENHUO',
    loyalty: 95,
    title: '丞相/上大将军',
    bio: '字伯言。夷陵之战火烧连营七百里，大破刘备四十万蜀军。'
  },
  {
    id: 'lvmeng',
    name: '吕蒙',
    avatar: '蒙',
    faction: 'wu',
    stats: { lead: 91, might: 81, intel: 89, pol: 78, cha: 82 },
    traits: ['白衣', '水神', '严整'],
    tactic: 'SHENSUAN',
    loyalty: 95,
    title: '南郡太守',
    bio: '字子明。士别三日当刮目相看。白衣渡江偷袭荆州，生擒关羽。'
  },
  {
    id: 'taishici',
    name: '太史慈',
    avatar: '慈',
    faction: 'wu',
    stats: { lead: 82, might: 93, intel: 66, pol: 58, cha: 79 },
    traits: ['弓神', '笃烈'],
    tactic: 'DANQI',
    loyalty: 95,
    title: '建昌都尉',
    bio: '字子义。神亭岭与孙策酣战百合，矢不虚发，信义笃烈。'
  },
  {
    id: 'ganning',
    name: '甘宁',
    avatar: '宁',
    faction: 'wu',
    stats: { lead: 86, might: 94, intel: 76, pol: 18, cha: 58 },
    traits: ['锦帆', '夜袭', '水战'],
    tactic: 'WANREN',
    loyalty: 90,
    title: '折冲将军',
    bio: '字兴霸。锦帆贼出身，百骑劫曹营，孙权叹曰：“孟德有张辽，孤有甘兴霸”。'
  },

  // ================= 袁绍名将 =================
  {
    id: 'yuanshao',
    name: '袁绍',
    avatar: '绍',
    faction: 'yuan',
    stats: { lead: 81, might: 69, intel: 70, pol: 73, cha: 90 },
    traits: ['名门', '好大喜功'],
    tactic: 'WEIWU',
    loyalty: 100,
    title: '大将军/邺侯',
    bio: '字本初。四世三公，反董盟主，席卷河北四州之地。'
  },
  {
    id: 'yanliang',
    name: '颜良',
    avatar: '良',
    faction: 'yuan',
    stats: { lead: 88, might: 93, intel: 40, pol: 31, cha: 52 },
    traits: ['骁勇', '突击'],
    tactic: 'DANQI',
    loyalty: 95,
    title: '河北名将',
    bio: '河北名将之冠，勇冠三军，官渡前哨连斩数员大将。'
  },
  {
    id: 'wenchou',
    name: '文丑',
    avatar: '丑',
    faction: 'yuan',
    stats: { lead: 85, might: 92, intel: 30, pol: 24, cha: 49 },
    traits: ['骁勇', '骑将'],
    tactic: 'DANQI',
    loyalty: 95,
    title: '河北名将',
    bio: '与颜良并称河北双雄，勇武过人，曾大战公孙瓒与赵云。'
  },
  {
    id: 'tianfeng',
    name: '田丰',
    avatar: '丰',
    faction: 'yuan',
    stats: { lead: 72, might: 29, intel: 93, pol: 87, cha: 64 },
    traits: ['刚直', '深谋'],
    tactic: 'SHENSUAN',
    loyalty: 90,
    title: '别驾',
    bio: '字元皓。博览多识，谋略深远，直言敢谏。'
  },

  // ================= 吕布群雄 =================
  {
    id: 'lvbu',
    name: '吕布',
    avatar: '布',
    faction: 'lvbu',
    stats: { lead: 95, might: 100, intel: 26, pol: 13, cha: 35 },
    traits: ['飞将', '恶名', '无双'],
    tactic: 'TIANXIA',
    loyalty: 100,
    title: '温侯/奋武将军',
    bio: '字奉先。人中吕布，马中赤兔！天下第一武勇，辕门射戟。'
  },
  {
    id: 'chenggong',
    name: '陈宫',
    avatar: '宫',
    faction: 'lvbu',
    stats: { lead: 76, might: 55, intel: 89, pol: 83, cha: 67 },
    traits: ['决死', '智计'],
    tactic: 'SHENSUAN',
    loyalty: 95,
    title: '谋主',
    bio: '字公台。足智多谋，性格刚直烈性，誓死追随吕布至白门楼。'
  },
  {
    id: 'gaoshun',
    name: '高顺',
    avatar: '顺',
    faction: 'lvbu',
    stats: { lead: 86, might: 86, intel: 54, pol: 46, cha: 70 },
    traits: ['陷阵营', '严谨'],
    tactic: 'DANQI',
    loyalty: 100,
    title: '中郎将',
    bio: '统帅精锐“陷阵营”，每攻必克。清白有威严，终不降曹。'
  },
  {
    id: 'diaochan',
    name: '貂蝉',
    avatar: '蝉',
    faction: 'lvbu',
    stats: { lead: 20, might: 26, intel: 81, pol: 65, cha: 99 },
    traits: ['倾城', '离间'],
    tactic: 'SHENSUAN',
    loyalty: 95,
    title: '绝代佳人',
    bio: '中国古代四大美女之一，连环计巧离董卓吕布，智勇兼备。'
  }
];

// 根据 ID 获取武将信息
export function getOfficer(id) {
  return OFFICERS.find(o => o.id === id);
}

// 获取某势力的所有武将
export function getOfficersByFaction(factionId) {
  return OFFICERS.filter(o => o.faction === factionId);
}
