/**
 * 三国志14风格大战略 - 多势力 AI 战略决策系统
 * 负责 NPC 决策，以及玩家选择托管后的内政与军事事务。
 */

export class AISystem {
  constructor(game) {
    this.game = game;
    this.decisionInterval = 90;
    this.timer = 0;
  }

  tick() {
    this.timer++;
    if (this.timer < this.decisionInterval) return;
    this.timer = 0;

    for (const factionId of Object.keys(this.game.factions)) {
      if (factionId === 'neutral' || factionId === this.game.playerFaction) continue;
      this.evaluateFactionStrategy(factionId);
    }

    const mode = this.game.automationMode;
    if (mode === 'off') return;
    const domestic = mode === 'domestic' || mode === 'full';
    const military = mode === 'military' || mode === 'full';
    if (domestic) this.manageDomestic(this.game.playerFaction);
    if (military) this.evaluateFactionStrategy(this.game.playerFaction, false);
  }

  manageDomestic(factionId) {
    const cities = this.game.cities.filter(city => city.faction === factionId);
    if (!cities.length) return;

    const busyOfficers = new Set(this.game.armies.map(army => army.commanderId));
    const occupiedOfficers = new Set(this.game.fiefs.filter(fief => fief.faction === factionId && fief.overseer).map(fief => fief.overseer));
    const officers = this.game.officers
      .filter(officer => officer.faction === factionId && !busyOfficers.has(officer.id) && !occupiedOfficers.has(officer.id))
      .sort((a, b) => b.stats.pol - a.stats.pol);

    const fiefs = this.game.fiefs
      .filter(fief => fief.faction === factionId && !fief.overseer)
      .sort((a, b) => (b.goldPerTurn + b.foodPerTurn) - (a.goldPerTurn + a.foodPerTurn));
    for (const fief of fiefs) {
      const officer = officers.shift();
      if (!officer) break;
      fief.overseer = officer.id;
      occupiedOfficers.add(officer.id);
      this.game.logMessage(`【内政托管】${officer.name}赴${fief.name}担任担当官。`);
    }

    for (const city of cities) {
      if (city.gold >= 2500 && city.soldiers < city.maxSoldiers * 0.7) {
        city.gold -= 1500;
        city.soldiers = Math.min(city.maxSoldiers, city.soldiers + 3500);
        this.game.logMessage(`【内政托管】${city.name}扩充兵员，现有守军 ${city.soldiers.toLocaleString('zh-CN')} 人。`);
      }
    }
  }

  evaluateFactionStrategy(factionId, manageDomestic = true) {
    const myCities = this.game.cities.filter(city => city.faction === factionId);
    if (!myCities.length) return;

    for (const city of myCities) {
      if (manageDomestic && city.gold >= 2500 && city.soldiers < city.maxSoldiers * 0.7) {
        city.gold -= 1500;
        city.soldiers = Math.min(city.maxSoldiers, city.soldiers + 3500);
        this.game.logMessage(`【军备】${city.name}守军整军备战，扩充兵员 3,500 人。`);
      }

      const availableOfficers = city.officers.filter(id =>
        !this.game.armies.some(army => army.commanderId === id) &&
        !this.game.fiefs.some(fief => fief.overseer === id)
      );
      if (!availableOfficers.length || city.soldiers < 12000) continue;

      const nearbyEnemies = this.game.armies.filter(army =>
        army.faction !== factionId && Math.hypot(army.col - city.col, army.row - city.row) < 8
      );
      if (nearbyEnemies.length) {
        const commander = availableOfficers[0];
        const target = nearbyEnemies[0];
        const soldiers = Math.min(10000, Math.floor(city.soldiers * 0.5));
        city.soldiers -= soldiers;
        this.game.dispatchArmy({ faction: factionId, commanderId: commander, cityId: city.id, col: city.col, row: city.row, targetCol: target.col, targetRow: target.row, soldiers, formation: 'yulin' });
        continue;
      }

      const nearbyFiefs = this.game.fiefs.filter(fief =>
        fief.faction !== factionId && Math.hypot(fief.col - city.col, fief.row - city.row) <= 12
      );
      if (!nearbyFiefs.length || Math.random() >= 0.6) continue;
      nearbyFiefs.sort((a, b) => Math.hypot(a.col - city.col, a.row - city.row) - Math.hypot(b.col - city.col, b.row - city.row));
      const target = nearbyFiefs[0];
      const commander = availableOfficers[0];
      const soldiers = Math.min(8000, Math.floor(city.soldiers * 0.4));
      city.soldiers -= soldiers;
      this.game.dispatchArmy({ faction: factionId, commanderId: commander, cityId: city.id, col: city.col, row: city.row, targetCol: target.col, targetRow: target.row, soldiers, formation: Math.random() < 0.5 ? 'heyi' : 'fengshi' });
    }
  }
}
