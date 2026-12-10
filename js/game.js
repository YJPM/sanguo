/**
 * 三国志14风格大战略 - 游戏核心控制中枢 (Game Engine)
 * 统筹状态机、时间推进、大军行进、府县占领、兵站断粮全周期结算与胜负判定
 */

import { CONFIG, FACTIONS, FORMATIONS } from './config.js';
import { CITIES, FIEFS } from './data_cities.js';
import { OFFICERS, getOfficer } from './data_officers.js';
import { HexMap } from './hex_map.js';
import { BattleSystem } from './battle.js';
import { AISystem } from './ai.js';
import { sound } from './audio.js';

export class Game {
  constructor() {
    this.playerFaction = 'shu'; // 默认扮演刘备（可切换曹操、孙权、袁绍、吕布）
    this.factions = FACTIONS;

    // 时间系统
    this.year = 208; // 赤壁之战剧本年份
    this.month = 10;
    this.deca = 1; // 1: 上旬, 2: 中旬, 3: 下旬
    this.dayInDeca = 1; // 旬内第几天 (1~10)

    // 运行状态
    this.isPlaying = false; // 是否处于“进行阶段”
    this.gameSpeed = 1; // 倍速 1x, 2x, 3x
    this.automationMode = 'off'; // off | domestic | military | full

    // 实体数据（克隆一份独立运行时数据）
    this.cities = JSON.parse(JSON.stringify(CITIES));
    this.fiefs = JSON.parse(JSON.stringify(FIEFS));
    this.officers = JSON.parse(JSON.stringify(OFFICERS));
    this.armies = []; // 活跃在大地图上的大军

    // 军情战报日志
    this.logs = [];

    // 初始化子系统
    this.hexMap = new HexMap();
    this.battleSystem = new BattleSystem(this);
    this.aiSystem = new AISystem(this);

    // 选中的实体（城池、府、部队、Hex）
    this.selectedEntity = null;
    this.selectedType = null; // 'city' | 'fief' | 'army' | 'hex'

    // 回调通知 UI 刷新
    this.onUIUpdate = null;

    this.logMessage(`建安十三年秋，群雄并起。天下大乱，版图争雄！`);
  }

  // 记录一条战报日志
  logMessage(msg) {
    const timeStr = `${this.year}年${this.month}月${['上', '中', '下'][this.deca - 1]}旬`;
    this.logs.unshift({ time: timeStr, text: msg });
    if (this.logs.length > 80) this.logs.pop();
    if (this.onUIUpdate) this.onUIUpdate('log');
  }

  // 切换“战略阶段”与“进行阶段”
  togglePlay() {
    this.isPlaying = !this.isPlaying;
    sound.playClick();
    if (this.isPlaying) {
      sound.playDrum();
      this.logMessage(`【军令】主公下达全军进军推进令！`);
    } else {
      this.logMessage(`【军令】暂停行军，进入战略研判阶段。`);
    }
    if (this.onUIUpdate) this.onUIUpdate('state');
  }

  // 设置时间流逝倍速
  setSpeed(speed) {
    this.gameSpeed = speed;
    if (this.onUIUpdate) this.onUIUpdate('state');
  }

  // 主循环步进（由 requestAnimationFrame 或定时器驱动）
  tick() {
    if (!this.isPlaying) return;

    this.logicTicks = (this.logicTicks || 0) + 1;
    for (const army of this.armies) {
      if (army.state === 'engaging') army.state = army.path?.length ? 'marching' : 'idle';
      if (army.state === 'confused') {
        army.confusedTicks = (army.confusedTicks || 12) - 1;
        if (army.confusedTicks <= 0) army.state = army.path?.length ? 'marching' : 'idle';
      }
    }
    this.tickArmiesMovement();
    // 补给与饥饿按日结算，不能随显卡帧率反复扣除。
    if (this.logicTicks % 10 === 0) this.tickSupplyLines();
    if (this.logicTicks % 3 === 0) this.battleSystem.tickCombat(this.armies, this.cities);

    // 4. 清理溃败阵亡部队
    this.cleanupRoutedArmies();

    // 5. AI 决策步进
    this.aiSystem.tick();

    // 6. 日期天数步进
    this.dayInDeca += 0.1;
    if (this.dayInDeca >= 10) {
      this.dayInDeca = 1;
      this.advanceDeca(); // 推进到下一旬
    }
  }

  // 旬度结算（每旬 10 天结算一次经济与内政）
  advanceDeca() {
    this.deca++;
    if (this.deca > 3) {
      this.deca = 1;
      this.month++;
      if (this.month > 12) {
        this.month = 1;
        this.year++;
      }
    }

    // 结算各府内政收益归入所属城池
    for (const fief of this.fiefs) {
      const city = this.cities.find(c => c.id === fief.cityId);
      if (city && city.faction === fief.faction) {
        // 内政官政治属性加成
        let polMultiplier = 1.0;
        if (fief.overseer) {
          const off = getOfficer(fief.overseer);
          if (off) polMultiplier += off.stats.pol / 100;
        }
        city.gold += Math.floor(fief.goldPerTurn * polMultiplier);
        city.food += Math.floor(fief.foodPerTurn * polMultiplier);
      }
    }

    // 大军在野每日耗粮扣减
    for (const army of this.armies) {
      const city = this.cities.find(c => c.id === army.cityId);
      const foodCost = Math.floor((army.soldiers / 1000) * CONFIG.FOOD_PER_1000_SOLDIER_DAY * 10);
      if (city) {
        if (city.food >= foodCost) {
          city.food -= foodCost;
        } else {
          // 城内断粮
          army.isCutOff = true;
          this.logMessage(`【警报】${city.name} 军粮耗尽！前方大军陷入断粮饥馑！`);
        }
      }
    }

    this.logMessage(`【时序】天道推移，进入 ${this.year}年${this.month}月${['上', '中', '下'][this.deca - 1]}旬。`);
    if (this.onUIUpdate) this.onUIUpdate('time');
  }

  // 部队移动步进
  tickArmiesMovement() {
    for (const army of this.armies) {
      if (army.state === 'engaging' || army.state === 'confused' || army.soldiers <= 0) {
        continue; // 处于激烈交战或混乱足止时暂停移动
      }

      const blocked = this.armies.some(enemy => enemy.faction !== army.faction && enemy.soldiers > 0 && this.battleSystem.hexDistance(army.col, army.row, enemy.col, enemy.row) < 1.3);
      if (blocked) continue;
      if (army.path && army.path.length > 0) {
        const formation = FORMATIONS[army.formation.toUpperCase()] || FORMATIONS.YULIN;
        const nextCell = this.hexMap.grid[army.path[0].row][army.path[0].col];
        army.moveProgress = (army.moveProgress || 0) + .18 * formation.mobility / 13;
        if (army.moveProgress < nextCell.terrain.moveCost) continue;
        army.moveProgress -= nextCell.terrain.moveCost;
        const nextStep = army.path.shift();
        army.col = nextStep.col;
        army.row = nextStep.row;

        // 占领涂色！
        this.hexMap.paintArmyPath(army.col, army.row, army.faction, army.formation);

        // 检查是否踩到了中立或敌对的“府”
        const fief = this.fiefs.find(f => f.col === army.col && f.row === army.row);
        if (fief && fief.faction !== army.faction) {
          this.captureFief(fief, army.faction, army);
        }
      } else {
        if (army.retreating) {
          const home = this.cities.find(c => c.faction === army.faction && c.col === army.col && c.row === army.row);
          if (home) {
            home.soldiers = Math.min(home.maxSoldiers, home.soldiers + army.soldiers);
            const commander = getOfficer(army.commanderId);
            this.logMessage(`🏰【班师回朝】${commander ? commander.name : ''} 率 ${army.soldiers} 人返回 ${home.name} 归建。`);
            army.soldiers = 0;
            army.state = 'returned';
            continue;
          }
        }
        army.state = 'idle';
      }
    }
  }

  // =====================================================================
  // 三国志14核心机制：大地图兵站断粮判定
  // =====================================================================
  tickSupplyLines() {
    for (const army of this.armies) {
      if (army.soldiers <= 0) continue;

      const supplyResult = this.hexMap.checkSupplyLine(army, this.cities, this.fiefs);
      const base = this.cities.find(c => c.id === army.cityId);
      const raided = (army.supplyRaidDays || 0) > 0;
      if (raided) army.supplyRaidDays--;
      if (raided || (base && (base.food <= 0 || base.faction !== army.faction))) supplyResult.inSupply = false;

      // 状态切换：从畅通变为断粮！
      if (!supplyResult.inSupply && !army.isCutOff) {
        army.isCutOff = true;
        army.state = 'confused'; // 陷入大恐慌
        sound.playSupplyCut();
        const commander = getOfficer(army.commanderId);
        this.logMessage(`⚠️【断粮急报】${commander ? commander.name : ''} 军后方粮道被敌军切断！全军陷入恐慌动摇！`);
      }
      // 状态切换：重新接续通粮道！
      else if (supplyResult.inSupply && army.isCutOff) {
        army.isCutOff = false;
        army.state = 'idle';
        sound.playChime();
        const commander = getOfficer(army.commanderId);
        this.logMessage(`✨【粮道打通】${commander ? commander.name : ''} 军与后方【${supplyResult.baseName}】重新恢复补给！`);
      }

      // 断粮惩罚每日结算：士气狂泄，兵力持续饥饿溃散！
      if (army.isCutOff) {
        army.morale = Math.max(0, army.morale - CONFIG.SUPPLY_CUT_MORALE_DROP);
        army.soldiers = Math.max(0, Math.floor(army.soldiers * (1 - CONFIG.SUPPLY_CUT_SOLDIER_DROP)));

        // 士气耗尽直接全军溃散被俘
        if (army.morale <= 0) {
          army.soldiers = 0;
          army.state = 'routed';
          const commander = getOfficer(army.commanderId);
          this.logMessage(`💀【全军覆灭】${commander ? commander.name : ''} 军因极度断粮饥渴，全军崩溃逃散！`);
        }
      }
    }
  }

  // 清除溃败部队
  cleanupRoutedArmies() {
    for (let i = this.armies.length - 1; i >= 0; i--) {
      const army = this.armies[i];
      if (army.soldiers <= 0 || army.state === 'routed') {
        this.armies.splice(i, 1);
      }
    }
  }

  // 占领战略府（开辟新粮道）
  captureFief(fief, newFaction, army) {
    const oldFaction = fief.faction;
    fief.faction = newFaction;
    fief.overseer = null; // 担当官清空

    // 重新从该府向外辐射己方颜色
    this.hexMap.expandTerritory(fief.col, fief.row, newFaction, fief.id, 3);
    sound.playGong();

    const off = army ? getOfficer(army.commanderId) : null;
    this.logMessage(`🚩【捷报】${off ? off.name : ''} 大军攻克战略要地【${fief.name}】！纳入我方版图！`);
    if (this.onUIUpdate) this.onUIUpdate('fief');
  }

  // 攻克攻占大名城
  captureCity(city, newFaction) {
    const oldFaction = city.faction;
    city.faction = newFaction;
    city.durability = Math.floor(city.maxDurability * 0.4);
    city.soldiers = 5000;
    // 城破后旧守将离城，不允许新势力继续调用敌方驻将。
    city.officers = [];
    city.governor = null;

    // 领土重新辐射涂色
    this.hexMap.expandTerritory(city.col, city.row, newFaction, city.id, 5);

    this.logMessage(`🏆【天下震动】名城【${city.name}】告破！城门洞开，易主归入【${FACTIONS[newFaction].name}】麾下！`);

    // 检查是否达成统一天下
    this.checkVictoryCondition();
    if (this.onUIUpdate) this.onUIUpdate('city');
  }

  // 检查是否统一天下
  checkVictoryCondition() {
    const nonPlayerCities = this.cities.filter(c => c.faction !== this.playerFaction);
    if (nonPlayerCities.length === 0) {
      sound.playGong();
      alert(`🎉 恭喜主公！天下名城尽归麾下！四海升平，汉室重兴，一统九州！`);
    }
  }

  // 派遣出阵大军
  dispatchArmy(params) {
    const { faction, commanderId, cityId, col, row, targetCol, targetRow, soldiers, formation } = params;

    // A* 寻路规划路径
    const path = this.hexMap.findPath(col, row, targetCol, targetRow, faction);

    const army = {
      id: `army_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      faction,
      commanderId,
      cityId,
      col,
      row,
      targetCol,
      targetRow,
      soldiers,
      maxSoldiers: soldiers,
      morale: 100, // 初始士气满额
      formation: formation || 'yulin',
      tacticsGauge: 0,
      state: 'marching',
      path: path ? path.slice(1) : [], // 去掉自身起点格
      isCutOff: false,
    };

    this.armies.push(army);
    sound.playDrum();

    const commander = getOfficer(commanderId);
    this.logMessage(`⚔️【大军出征】${commander ? commander.name : ''} 领兵 ${soldiers} 人，以【${(FORMATIONS[army.formation.toUpperCase()] || FORMATIONS.YULIN).name}】浩荡出征！`);

    if (this.onUIUpdate) this.onUIUpdate('army');
    return army;
  }

  // 指挥在野大军改道进军
  redirectArmy(armyId, targetCol, targetRow) {
    const army = this.armies.find(a => a.id === armyId && a.soldiers > 0);
    if (!army) return { ok: false, reason: '未找到该部队。' };
    if (army.col === targetCol && army.row === targetRow) return { ok: false, reason: '大军已在此处。' };

    const path = this.hexMap.findPath(army.col, army.row, targetCol, targetRow, army.faction);
    if (!path || path.length < 2) return { ok: false, reason: '山河阻隔，无法通行至该目标。' };

    army.targetCol = targetCol;
    army.targetRow = targetRow;
    army.path = path.slice(1);
    army.retreating = false;
    if (army.state === 'idle') army.state = 'marching';

    sound.playDrum();
    const commander = getOfficer(army.commanderId);
    const targetEntity = this.cities.find(c => c.col === targetCol && c.row === targetRow) || this.fiefs.find(f => f.col === targetCol && f.row === targetRow);
    const targetName = targetEntity ? targetEntity.name : `(${targetCol}, ${targetRow})`;
    this.logMessage(`⚔️【军令改道】${commander ? commander.name : ''} 军奉命转进【${targetName}】！`);
    if (this.onUIUpdate) this.onUIUpdate('army');
    return { ok: true };
  }

  // 令在野大军班师回城
  retreatArmy(armyId) {
    const army = this.armies.find(a => a.id === armyId && a.soldiers > 0);
    if (!army) return { ok: false, reason: '未找到该部队。' };

    const ownCities = this.cities.filter(c => c.faction === army.faction);
    if (!ownCities.length) return { ok: false, reason: '已无己方城池可退。' };

    const home = ownCities.find(c => c.id === army.cityId) || ownCities.sort((a, b) => Math.hypot(a.col - army.col, a.row - army.row) - Math.hypot(b.col - army.col, b.row - army.row))[0];
    if (army.col === home.col && army.row === home.row) {
      home.soldiers = Math.min(home.maxSoldiers, home.soldiers + army.soldiers);
      const commander = getOfficer(army.commanderId);
      this.logMessage(`🏰【班师回朝】${commander ? commander.name : ''} 率 ${army.soldiers} 人返回 ${home.name} 归建。`);
      army.soldiers = 0;
      army.state = 'returned';
      if (this.onUIUpdate) this.onUIUpdate('army');
      return { ok: true };
    }

    const path = this.hexMap.findPath(army.col, army.row, home.col, home.row, army.faction);
    if (!path || path.length < 2) return { ok: false, reason: '归路受阻，暂无法班师。' };

    army.targetCol = home.col;
    army.targetRow = home.row;
    army.path = path.slice(1);
    army.retreating = true;
    if (army.state === 'idle') army.state = 'marching';

    sound.playClick();
    const commander = getOfficer(army.commanderId);
    this.logMessage(`🏳️【班师回朝】${commander ? commander.name : ''} 军奉命撤回【${home.name}】。`);
    if (this.onUIUpdate) this.onUIUpdate('army');
    return { ok: true };
  }
}
