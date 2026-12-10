/**
 * 三国志14风格大战略 - 战斗与交战系统
 * 包含：攻防伤害结算、断粮惩罚、战法释放、阵型克制、远程射击、单挑与攻城破关
 */

import { FORMATIONS, TACTICS, CONFIG } from './config.js';
import { getOfficer } from './data_officers.js';
import { sound } from './audio.js';

export class BattleSystem {
  constructor(game) {
    this.game = game;
    this.floatingTexts = []; // 战场漂浮战损与战法字样
    this.activeDuels = null; // 当前正在进行的单挑
    this.tacticCutin = null; // 战法全屏特写
    this.clashSparks = []; // 近战与攻城火花粒子队列
    this.rangedVolleys = []; // 远程箭雨飞行队列
    this.tacticEffects = []; // 3D 战法光柱与冲击波特效队列
  }

  // 计算六角格距离
  hexDistance(c1, r1, c2, r2) {
    const p1 = this.game.hexMap.hexToPixel(c1, r1);
    const p2 = this.game.hexMap.hexToPixel(c2, r2);
    return Math.hypot(p1.x - p2.x, p1.y - p2.y) / (this.game.hexMap.hexSize * 1.5);
  }

  // 每一小步执行战斗判定
  tickCombat(armies, cities) {
    // 1. 部队与部队之间的野战
    for (let i = 0; i < armies.length; i++) {
      const a = armies[i];
      if (a.soldiers <= 0 || a.state === 'routed') continue;

      for (let j = i + 1; j < armies.length; j++) {
        const b = armies[j];
        if (b.soldiers <= 0 || b.state === 'routed') continue;
        if (a.faction === b.faction) continue; // 同势力不互殴

        const dist = this.hexDistance(a.col, a.row, b.col, b.row);
        const formationA = FORMATIONS[a.formation.toUpperCase()] || FORMATIONS.YULIN;
        const formationB = FORMATIONS[b.formation.toUpperCase()] || FORMATIONS.YULIN;

        // 相邻近战交锋 (dist < 1.3)
        if (dist < 1.3) {
          this.resolveMeleeClash(a, b, formationA, formationB);
        }
        // 雁行阵远程狙击 (dist >= 1.3 && dist <= 2.5)
        else if (formationA.type === 'ranged' && dist <= 2.5) {
          this.resolveRangedAttack(a, b, formationA);
        } else if (formationB.type === 'ranged' && dist <= 2.5) {
          this.resolveRangedAttack(b, a, formationB);
        }
      }

      // 2. 部队攻打敌对城池
      for (const city of cities) {
        if (city.faction !== a.faction) {
          const distToCity = this.hexDistance(a.col, a.row, city.col, city.row);
          if (distToCity < 1.4) {
            this.resolveCitySiege(a, city);
          }
        }
      }
    }

    // 视觉效果的生命周期由渲染器按真实时间管理，与战斗步数解耦。
  }

  // 近战交锋伤害结算
  resolveMeleeClash(armyA, armyB, formA, formB) {
    armyA.state = 'engaging';
    armyB.state = 'engaging';
    armyA.engageTarget = { col: armyB.col, row: armyB.row };
    armyB.engageTarget = { col: armyA.col, row: armyA.row };
    this.clashSparks.push({ col: armyA.col, row: armyA.row, targetCol: armyB.col, targetRow: armyB.row, life: 1.0 });

    const offA = getOfficer(armyA.commanderId);
    const offB = getOfficer(armyB.commanderId);

    // 基础攻击力由统帅与武力加权决定
    let atkA = (offA.stats.lead * 0.7 + offA.stats.might * 0.3) * (armyA.soldiers / 1000) * formA.atkMult;
    let defA = (offA.stats.lead * 0.8 + offA.stats.pol * 0.2) * formA.defMult;

    let atkB = (offB.stats.lead * 0.7 + offB.stats.might * 0.3) * (armyB.soldiers / 1000) * formB.atkMult;
    let defB = (offB.stats.lead * 0.8 + offB.stats.pol * 0.2) * formB.defMult;

    // 士气对攻防的放大修正 (50~100士气区间正常，越低越崩)
    atkA *= Math.max(0.3, armyA.morale / 100);
    atkB *= Math.max(0.3, armyB.morale / 100);

    // =========================================================
    // 三国志14神级机制：断粮致命惩罚！
    // =========================================================
    if (armyA.isCutOff) {
      atkA *= (1 - CONFIG.SUPPLY_CUT_ATK_PENALTY);
      defA *= (1 - CONFIG.SUPPLY_CUT_DEF_PENALTY);
    }
    if (armyB.isCutOff) {
      atkB *= (1 - CONFIG.SUPPLY_CUT_ATK_PENALTY);
      defB *= (1 - CONFIG.SUPPLY_CUT_DEF_PENALTY);
    }

    // 最终伤害结算
    const dmgToB = Math.max(30, Math.floor((atkA / Math.max(10, defB)) * 45 * (0.85 + Math.random() * 0.3)));
    const dmgToA = Math.max(30, Math.floor((atkB / Math.max(10, defA)) * 45 * (0.85 + Math.random() * 0.3)));

    armyB.soldiers = Math.max(0, armyB.soldiers - dmgToB);
    armyA.soldiers = Math.max(0, armyA.soldiers - dmgToA);

    // 士气扣减
    armyB.morale = Math.max(0, armyB.morale - (armyB.isCutOff ? 4 : 1.2));
    armyA.morale = Math.max(0, armyA.morale - (armyA.isCutOff ? 4 : 1.2));

    // 战场音效
    if (Math.random() < 0.2) {
      sound.playClash();
    }

    // 战场浮字
    this.addFloatingText(armyA.col, armyA.row, `-${dmgToA}`, '#ef4444');
    this.addFloatingText(armyB.col, armyB.row, `-${dmgToB}`, '#ef4444');

    // 累加战意，触发战法
    armyA.tacticsGauge = Math.min(100, (armyA.tacticsGauge || 0) + 12);
    armyB.tacticsGauge = Math.min(100, (armyB.tacticsGauge || 0) + 12);

    if (armyA.tacticsGauge >= 100) {
      this.triggerTactic(armyA, armyB, offA);
    } else if (armyB.tacticsGauge >= 100) {
      this.triggerTactic(armyB, armyA, offB);
    }

    // 随机触发武将单挑（双方武将未在冷却且武力较高时）
    if (Math.random() < 0.05 && !this.activeDuels) {
      this.triggerDuel(armyA, armyB, offA, offB);
    }
  }

  // 雁行阵远程射击（无反伤射击）
  resolveRangedAttack(shooterArmy, targetArmy, formShooter) {
    const off = getOfficer(shooterArmy.commanderId);
    let atk = (off.stats.lead * 0.5 + off.stats.might * 0.5) * (shooterArmy.soldiers / 1000) * formShooter.atkMult;
    if (shooterArmy.isCutOff) atk *= 0.5;

    const defender = getOfficer(targetArmy.commanderId);
    const defense = Math.max(35, (defender?.stats.lead || 65) * (FORMATIONS[targetArmy.formation.toUpperCase()] || FORMATIONS.YULIN).defMult);
    const dmg = Math.max(25, Math.floor(atk / defense * 32 * (0.85 + Math.random() * 0.3)));
    targetArmy.soldiers = Math.max(0, targetArmy.soldiers - dmg);
    targetArmy.morale = Math.max(0, targetArmy.morale - 0.8);

    this.addFloatingText(targetArmy.col, targetArmy.row, `🏹 -${dmg}`, '#f59e0b');
    this.rangedVolleys.push({ fromCol: shooterArmy.col, fromRow: shooterArmy.row, toCol: targetArmy.col, toRow: targetArmy.row, progress: 0 });
    if (Math.random() < 0.25) sound.playClash();
  }

  // 攻城战结算（冲车显威）
  resolveCitySiege(army, city) {
    const formation = FORMATIONS[army.formation.toUpperCase()] || FORMATIONS.YULIN;
    const off = getOfficer(army.commanderId);

    // 攻城伤害（冲车拥有 3.5 倍城防破坏！）
    let siegeAtk = (off.stats.might * 0.6 + off.stats.lead * 0.4) * (army.soldiers / 1000) * formation.siegeMult;
    if (army.isCutOff) siegeAtk *= 0.4;

    const durabilityDmg = Math.max(12, Math.floor(siegeAtk * .22));
    city.durability = Math.max(0, city.durability - durabilityDmg);

    // 城内驻军反击与伤亡
    if (city.soldiers > 0) {
      const cityDefAtk = (city.durability / city.maxDurability) * 35;
      army.soldiers = Math.max(0, army.soldiers - Math.floor(cityDefAtk));
      city.soldiers = Math.max(0, city.soldiers - Math.floor(durabilityDmg * 0.8));
    }

    this.addFloatingText(city.col, city.row, `城防 -${durabilityDmg}`, '#e11d48');
    army.state = 'engaging';
    army.engageTarget = { col: city.col, row: city.row };
    this.clashSparks.push({ col: city.col, row: city.row, targetCol: army.col, targetRow: army.row, life: 1.0, isSiege: true });

    // 城池陷落易主！
    if (city.durability <= 0 || city.soldiers <= 0) {
      this.game.captureCity(city, army.faction);
      sound.playGong();
    }
  }

  // 发动震撼战法特写
  triggerTactic(casterArmy, enemyArmy, officer) {
    casterArmy.tacticsGauge = 0;
    const tacticKey = officer.tactic || 'WEIWU';
    const tactic = TACTICS[tacticKey] || TACTICS.WEIWU;

    sound.playTactic();

    // 弹出战法特写 Cut-in 数据（锚定施法武将头顶）
    this.tacticCutin = {
      officer,
      tactic,
      army: casterArmy,
      col: casterArmy.col,
      row: casterArmy.row,
      life: 1.0, // 持续时间
    };
    this.tacticEffects.push({
      col: casterArmy.col,
      row: casterArmy.row,
      targetCol: enemyArmy?.col ?? casterArmy.col,
      targetRow: enemyArmy?.row ?? casterArmy.row,
      color: tactic.color,
      type: tactic.type,
      life: 1.0,
    });

    this.addFloatingText(casterArmy.col, casterArmy.row, `【${tactic.name}】！`, tactic.color, 24);

    // 根据战法类型执行战略效果
    if (tactic.type === 'buff') {
      casterArmy.morale = Math.min(100, casterArmy.morale + 30);
      casterArmy.soldiers += Math.floor(casterArmy.soldiers * 0.08);
      this.game.logMessage(`【战法】${officer.name} 施展【${tactic.name}】：“${tactic.quote}”，全军士气昂扬！`);
    } else if (tactic.type === 'damage_morale') {
      const dmg = Math.floor(enemyArmy.soldiers * 0.22);
      enemyArmy.soldiers = Math.max(0, enemyArmy.soldiers - dmg);
      enemyArmy.morale = Math.max(0, enemyArmy.morale - 35);
      this.addFloatingText(enemyArmy.col, enemyArmy.row, `军神重创 -${dmg}`, '#22c55e', 22);
      this.game.logMessage(`【战法】${officer.name} 施展【${tactic.name}】：“${tactic.quote}”，斩敌数千，敌军胆寒！`);
    } else if (tactic.type === 'damage_chaos') {
      enemyArmy.morale = Math.max(0, enemyArmy.morale - 25);
      enemyArmy.state = 'confused';
      this.addFloatingText(enemyArmy.col, enemyArmy.row, `大喝混乱！`, '#eab308', 22);
      this.game.logMessage(`【战法】${officer.name} 施展【${tactic.name}】：“${tactic.quote}”，敌军陷入混乱足止！`);
    } else if (tactic.type === 'execute') {
      const dmg = Math.floor(enemyArmy.soldiers * 0.35);
      enemyArmy.soldiers = Math.max(0, enemyArmy.soldiers - dmg);
      enemyArmy.morale = Math.max(0, enemyArmy.morale - 40);
      this.addFloatingText(enemyArmy.col, enemyArmy.row, `无双斩杀 -${dmg}`, '#a855f7', 24);
      this.game.logMessage(`【战法】${officer.name} 施展【${tactic.name}】：“${tactic.quote}”，无双乱舞，势不可挡！`);
    } else if (tactic.type === 'chaos_all') {
      enemyArmy.state = 'confused';
      enemyArmy.morale = Math.max(0, enemyArmy.morale - 30);
      this.addFloatingText(enemyArmy.col, enemyArmy.row, `神算破谋！`, '#06b6d4', 22);
      this.game.logMessage(`【战法】${officer.name} 施展【${tactic.name}】：“${tactic.quote}”，识破敌计，敌方大溃！`);
    } else if (tactic.type === 'burn') {
      const dmg = Math.floor(enemyArmy.soldiers * 0.28);
      enemyArmy.soldiers = Math.max(0, enemyArmy.soldiers - dmg);
      this.addFloatingText(enemyArmy.col, enemyArmy.row, `烈焰火海 -${dmg}`, '#ef4444', 22);
      this.game.logMessage(`【战法】${officer.name} 施展【${tactic.name}】：“${tactic.quote}”，烈火漫天焚烧！`);
    } else if (tactic.type === 'heal') {
      casterArmy.soldiers += 2500;
      casterArmy.morale = 100;
      this.addFloatingText(casterArmy.col, casterArmy.row, `仁德援护 +2500`, '#10b981', 22);
      this.game.logMessage(`【战法】${officer.name} 施展【${tactic.name}】：“${tactic.quote}”，全军将士拼死用命！`);
    }
  }

  // 单挑决斗（武将骑马对斩三回合）
  triggerDuel(armyA, armyB, offA, offB) {
    const mightA = offA.stats.might;
    const mightB = offB.stats.might;

    // 胜率计算
    const probA = mightA / (mightA + mightB);
    const winA = Math.random() < probA;
    const winner = winA ? offA : offB;
    const loser = winA ? offB : offA;
    const loserArmy = winA ? armyB : armyA;

    sound.playTactic();
    this.game.logMessage(`⚔️【阵前单挑】${offA.name}（武力${mightA}）策马大战 ${offB.name}（武力${mightB}）！`);

    setTimeout(() => {
      sound.playClash();
      loserArmy.morale = Math.max(0, loserArmy.morale - 45);
      this.game.logMessage(`⚔️【单挑胜负】${winner.name} 大显神威，回马一刀斩落 ${loser.name}！敌全军士气瓦解！`);
      this.addFloatingText(loserArmy.col, loserArmy.row, `单挑惨败！士气暴跌！`, '#dc2626', 22);
    }, 800);
  }

  // 战场浮字效果
  addFloatingText(col, row, text, color = '#ffffff', fontSize = 16) {
    const pos = this.game.hexMap.hexToPixel(col, row);
    this.floatingTexts.push({
      col, row,
      x: pos.x + (Math.random() * 20 - 10),
      y: pos.y - 10,
      text,
      color,
      fontSize,
      life: 1.0,
    });
  }
}
