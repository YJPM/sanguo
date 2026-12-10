/**
 * 三国志14风格大战略 - 六角网格大地图引擎
 * 核心机制：中国地理地形、六角格数学、涂色版图系统、兵站连通性与断粮判定（BFS）
 */

import { CONFIG, FACTIONS, TERRAIN, FORMATIONS } from './config.js';
import { CITIES, FIEFS } from './data_cities.js';

export class HexMap {
  constructor(cols = CONFIG.MAP_COLS, rows = CONFIG.MAP_ROWS) {
    this.cols = cols;
    this.rows = rows;
    this.hexSize = CONFIG.HEX_SIZE;
    this.width = 0;
    this.height = 0;

    // 二维六角格网数据 [row][col]
    this.grid = [];

    this.calculatePixelDimensions();
    this.initTerrainAndGeography();
    this.initFiefsAndTerritory();
  }

  // 计算整体像素尺寸
  calculatePixelDimensions() {
    const colWidth = Math.sqrt(3) * this.hexSize;
    const rowHeight = 1.5 * this.hexSize;
    this.width = this.cols * colWidth + colWidth;
    this.height = this.rows * rowHeight + this.hexSize * 2;
  }

  // 坐标转换：六角格(col, row) -> 像素中心(x, y)
  // 采用 odd-r 布局（奇数行向右偏移半格）
  hexToPixel(col, row) {
    const colWidth = Math.sqrt(3) * this.hexSize;
    const rowHeight = 1.5 * this.hexSize;
    const x = col * colWidth + (row % 2 !== 0 ? colWidth / 2 : 0) + colWidth / 2;
    const y = row * rowHeight + this.hexSize;
    return { x, y };
  }

  // 坐标转换：像素(x, y) -> 最近六角格(col, row)
  pixelToHex(x, y) {
    const colWidth = Math.sqrt(3) * this.hexSize;
    const rowHeight = 1.5 * this.hexSize;

    // 初步估算
    const approxRow = Math.floor(y / rowHeight);
    const approxCol = Math.floor((x - (approxRow % 2 !== 0 ? colWidth / 2 : 0)) / colWidth);

    // 在邻近 3x3 候选点中寻找欧氏距离最近的格子
    let bestHex = null;
    let minDist = Infinity;

    for (let dr = -1; dr <= 2; dr++) {
      for (let dc = -1; dc <= 2; dc++) {
        const r = approxRow + dr;
        const c = approxCol + dc;
        if (this.isValid(c, r)) {
          const center = this.hexToPixel(c, r);
          const dist = Math.hypot(center.x - x, center.y - y);
          if (dist < minDist) {
            minDist = dist;
            bestHex = { col: c, row: r };
          }
        }
      }
    }
    return bestHex;
  }

  // 检查坐标是否在地图范围内
  isValid(col, row) {
    return col >= 0 && col < this.cols && row >= 0 && row < this.rows;
  }

  // 获取六角格在 odd-r 坐标系下的 6 个相邻格子
  getNeighbors(col, row) {
    const isOdd = row % 2 !== 0;
    const offsets = isOdd
      ? [
          { dc: 1, dr: 0 },
          { dc: 1, dr: -1 },
          { dc: 0, dr: -1 },
          { dc: -1, dr: 0 },
          { dc: 0, dr: 1 },
          { dc: 1, dr: 1 },
        ]
      : [
          { dc: 1, dr: 0 },
          { dc: 0, dr: -1 },
          { dc: -1, dr: -1 },
          { dc: -1, dr: 0 },
          { dc: -1, dr: 1 },
          { dc: 0, dr: 1 },
        ];

    const neighbors = [];
    for (const offset of offsets) {
      const nc = col + offset.dc;
      const nr = row + offset.dr;
      if (this.isValid(nc, nr)) {
        neighbors.push(this.grid[nr][nc]);
      }
    }
    return neighbors;
  }

  // 初始化地图地形，逼真模拟三国地理环境（黄河、长江、秦岭、太行、大巴山、关隘要道）
  initTerrainAndGeography() {
    this.grid = [];
    for (let r = 0; r < this.rows; r++) {
      this.grid[r] = [];
      for (let c = 0; c < this.cols; c++) {
        this.grid[r][c] = {
          col: c,
          row: r,
          terrain: TERRAIN.PLAINS,
          owner: 'neutral', // 归属势力ID
          fiefId: null, // 归属府ID
          cityId: null, // 是否属于某城池
          hasCity: false,
          hasFief: false,
          hasPass: false,
          durability: 0,
        };
      }
    }

    // 1. 塑造大山脉（秦岭、大巴山、太行山、巫山）
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        // 秦岭与大巴山（关陇与巴蜀天然屏障：r: 28~35, c: 10~30）
        const isQinling = r >= 28 && r <= 33 && c >= 10 && c <= 33 && !(c === 19 && r === 31); // 留出剑阁通道
        // 太行山脉（山西与河北边界：r: 10~23, c: 42~44）
        const isTaihang = r >= 10 && r <= 23 && c >= 42 && c <= 44;
        // 巫山与大别山（巴蜀东出与江淮之间：r: 35~40, c: 27~32）
        const isWushan = r >= 34 && r <= 39 && c >= 26 && c <= 31;
        // 西南群山（巴蜀外围：c <= 8 || (r >= 43 && c <= 25)）
        const isSouthWestMtn = c <= 6 || (r >= 44 && c <= 25);
        // 西北塞外荒山
        const isNorthWestMtn = (r <= 8 && c <= 25) || (r <= 5 && c <= 45);

        if (isQinling || isTaihang || isWushan || isSouthWestMtn || isNorthWestMtn) {
          // 部分形成不可通过的高山，部分形成丘陵
          if ((c + r * 3) % 4 === 0) {
            this.grid[r][c].terrain = TERRAIN.HILLS;
          } else {
            this.grid[r][c].terrain = TERRAIN.MOUNTAIN;
          }
        } else if ((c * 7 + r * 13) % 19 < 3) {
          // 零散林地
          this.grid[r][c].terrain = TERRAIN.FOREST;
        } else if ((c * 3 + r * 5) % 11 < 2) {
          this.grid[r][c].terrain = TERRAIN.GRASS;
        }
      }
    }

    // 2. 雕刻黄河（蜿蜒横贯北方与中原）
    for (let c = 12; c < this.cols - 10; c++) {
      let riverR = 21;
      if (c < 30) riverR = 20 - Math.floor((30 - c) / 3);
      else if (c >= 30 && c < 48) riverR = 21 + Math.floor(Math.sin((c - 30) * 0.3) * 2);
      else riverR = 20 - Math.floor((c - 48) / 4);

      if (this.isValid(c, riverR)) {
        this.grid[riverR][c].terrain = TERRAIN.RIVER;
      }
      if (this.isValid(c, riverR + 1) && (c % 3 === 0)) {
        this.grid[riverR + 1][c].terrain = TERRAIN.RIVER;
      }
    }

    // 3. 雕刻浩瀚长江（天险横贯南方，建业、柴桑、江陵之依托）
    for (let c = 22; c < this.cols - 4; c++) {
      let riverR = 41;
      if (c < 36) riverR = 41 - Math.floor((c - 22) / 4);
      else if (c >= 36 && c < 55) riverR = 39 + Math.floor(Math.sin((c - 36) * 0.25) * 2);
      else riverR = 36 - Math.floor((c - 55) / 5);

      if (this.isValid(c, riverR)) {
        this.grid[riverR][c].terrain = TERRAIN.RIVER;
      }
      if (this.isValid(c, riverR + 1) && (c % 2 === 0)) {
        this.grid[riverR + 1][c].terrain = TERRAIN.RIVER;
      }
    }

    // 4. 布置核心关隘与通路（虎牢关、潼关、剑阁等不可被山阻断）
    const passes = [
      { col: 42, row: 25, name: '虎牢关' },
      { col: 34, row: 24, name: '函谷关' },
      { col: 32, row: 25, name: '潼关' },
      { col: 19, row: 31, name: '剑阁' }
    ];

    for (const p of passes) {
      if (this.isValid(p.col, p.row)) {
        this.grid[p.row][p.col].terrain = TERRAIN.PASS;
        this.grid[p.row][p.col].hasPass = true;
      }
    }
  }

  // 初始化城池与府的领地辐射与势力归属涂色
  initFiefsAndTerritory() {
    // 标记城池
    for (const city of CITIES) {
      if (this.isValid(city.col, city.row)) {
        const hex = this.grid[city.row][city.col];
        hex.hasCity = true;
        hex.cityId = city.id;
        hex.owner = city.faction;
        hex.terrain = TERRAIN.PLAINS; // 保证城池所在格平整
      }
    }

    // 标记各府，并从府向四周进行 BFS 辐射涂色
    for (const fief of FIEFS) {
      if (this.isValid(fief.col, fief.row)) {
        const hex = this.grid[fief.row][fief.col];
        hex.hasFief = true;
        hex.fiefId = fief.id;
        hex.cityId = fief.cityId;
        hex.owner = fief.faction;
        if (!fief.isPass) {
          hex.terrain = TERRAIN.PLAINS;
        }

        // 以府为核心向周围半径 3 格辐射涂色本势力颜色
        this.expandTerritory(fief.col, fief.row, fief.faction, fief.id, 3);
      }
    }
  }

  // 领地辐射涂色算法（从据点向四周扩散涂上本势力颜色）
  expandTerritory(startCol, startRow, faction, fiefId, maxRadius) {
    const queue = [{ col: startCol, row: startRow, dist: 0 }];
    const visited = new Set();
    visited.add(`${startCol},${startRow}`);

    while (queue.length > 0) {
      const { col, row, dist } = queue.shift();
      const current = this.grid[row][col];

      // 山岳不涂色
      if (current.terrain !== TERRAIN.MOUNTAIN) {
        current.owner = faction;
        if (!current.fiefId) {
          current.fiefId = fiefId;
        }
      }

      if (dist < maxRadius) {
        const neighbors = this.getNeighbors(col, row);
        for (const nb of neighbors) {
          const key = `${nb.col},${nb.row}`;
          if (!visited.has(key)) {
            visited.add(key);
            // 河流阻碍扩散，高山阻碍
            if (nb.terrain !== TERRAIN.MOUNTAIN) {
              queue.push({ col: nb.col, row: nb.row, dist: dist + 1 });
            }
          }
        }
      }
    }
  }

  // 部队移动时进行涂色（行军涂色 - 三国志14核心机制）
  // formation: 阵型。如果是鹤翼阵（HEYI），涂色半径为 2（宽幅涂色）；普通阵型为自身及紧挨格子
  paintArmyPath(col, row, faction, formationId) {
    if (!this.isValid(col, row)) return;
    const centerHex = this.grid[row][col];
    if (centerHex.terrain !== TERRAIN.MOUNTAIN) {
      centerHex.owner = faction;
    }

    const isHeyi = formationId === 'heyi'; // 鹤翼阵大范围涂色
    const neighbors = this.getNeighbors(col, row);
    for (const nb of neighbors) {
      if (nb.terrain !== TERRAIN.MOUNTAIN) {
        nb.owner = faction;
        // 鹤翼阵额外向第二圈邻居涂色
        if (isHeyi) {
          const secondNbs = this.getNeighbors(nb.col, nb.row);
          for (const s of secondNbs) {
            if (s.terrain !== TERRAIN.MOUNTAIN && Math.random() < 0.65) {
              s.owner = faction;
            }
          }
        }
      }
    }
  }

  // =====================================================================
  // 三国志14神级机制：兵站连通性与断粮判定（Supply Line BFS Algorithm）
  // =====================================================================
  /**
   * 判断指定部队当前是否处于兵站连通（未被断粮）状态
   * 算法核心：
   * 1. 从部队所在 Hex 开始做 BFS 寻路；
   * 2. 搜索只允许经过属于本部队势力(owner === army.faction)的己方色块格子；
   * 3. 若能触达任何己方城市(City)或己方控制的战略“府”(Fief)，则兵站畅通无阻！
   * 4. 若无法连通任何己方据点（被敌方势力色块隔断），则判定为【断粮】！
   */
  checkSupplyLine(army, cities = CITIES, fiefs = FIEFS) {
    const startHex = this.grid[army.row]?.[army.col];
    if (!startHex) return { inSupply: false, reason: '坐标超出界外' };

    // 如果所在格子甚至都不是己方领地（深入敌境孤军深入），极易陷入断粮
    // 但只要能通过连续己方色块回溯到己方据点即可
    const queue = [{ col: army.col, row: army.row, dist: 0 }];
    const visited = new Set();
    visited.add(`${army.col},${army.row}`);

    // 寻找最近的己方补给据点
    while (queue.length > 0) {
      const { col, row, dist } = queue.shift();
      const current = this.grid[row][col];

      // 检测是否抵达己方城池
      if (current.hasCity) {
        const city = cities.find(c => c.id === current.cityId);
        if (city && city.faction === army.faction) {
          return { inSupply: true, baseName: city.name, dist };
        }
      }

      // 检测是否抵达己方战略府
      if (current.hasFief) {
        const fief = fiefs.find(f => f.id === current.fiefId);
        if (fief && fief.faction === army.faction) {
          return { inSupply: true, baseName: fief.name, dist };
        }
      }

      // 广度优先探索邻格
      const neighbors = this.getNeighbors(col, row);
      for (const nb of neighbors) {
        const key = `${nb.col},${nb.row}`;
        if (!visited.has(key)) {
          visited.add(key);

          // 核心条件：只能通过本势力拥有的色块格子进行补给延伸！
          // 高山阻隔不可作为粮道
          if (nb.owner === army.faction && nb.terrain !== TERRAIN.MOUNTAIN) {
            queue.push({ col: nb.col, row: nb.row, dist: dist + 1 });
          }
        }
      }
    }

    // 搜索穷尽却未发现任何己方据点：兵站被断！！
    return { inSupply: false, reason: '粮道被断，与己方据点隔离！' };
  }

  // 六角格 A* 寻路算法（用于部队行军路线规划）
  findPath(startCol, startRow, endCol, endRow, armyFaction, ignoreZoc = false) {
    if (!this.isValid(startCol, startRow) || !this.isValid(endCol, endRow)) {
      return null;
    }

    const startKey = `${startCol},${startRow}`;
    const endKey = `${endCol},${endRow}`;

    const openSet = [{ col: startCol, row: startRow, g: 0, f: 0 }];
    const cameFrom = new Map();
    const gScore = new Map();
    gScore.set(startKey, 0);

    const heuristic = (c1, r1, c2, r2) => {
      // 六角格轴向曼哈顿距离估算
      const p1 = this.hexToPixel(c1, r1);
      const p2 = this.hexToPixel(c2, r2);
      return Math.hypot(p1.x - p2.x, p1.y - p2.y) / (this.hexSize * 1.5);
    };

    while (openSet.length > 0) {
      // 取 f 最小节点
      openSet.sort((a, b) => a.f - b.f);
      const current = openSet.shift();
      const currentKey = `${current.col},${current.row}`;

      if (current.col === endCol && current.row === endRow) {
        // 重构完整路径
        const path = [];
        let curr = currentKey;
        while (curr) {
          const [c, r] = curr.split(',').map(Number);
          path.unshift({ col: c, row: r });
          curr = cameFrom.get(curr);
        }
        return path;
      }

      const neighbors = this.getNeighbors(current.col, current.row);
      for (const nb of neighbors) {
        // 山岳绝对不可通行（需绕道关卡或谷道）
        if (nb.terrain === TERRAIN.MOUNTAIN) continue;

        const nbKey = `${nb.col},${nb.row}`;
        // 移动消耗基础值
        let moveCost = nb.terrain.moveCost;

        // 经过敌方领地时稍微增加移动阻力
        if (nb.owner !== armyFaction && nb.owner !== 'neutral') {
          moveCost += 0.8;
        }

        const tentativeG = gScore.get(currentKey) + moveCost;

        if (!gScore.has(nbKey) || tentativeG < gScore.get(nbKey)) {
          cameFrom.set(nbKey, currentKey);
          gScore.set(nbKey, tentativeG);
          const f = tentativeG + heuristic(nb.col, nb.row, endCol, endRow);

          if (!openSet.some(item => item.col === nb.col && item.row === nb.row)) {
            openSet.push({ col: nb.col, row: nb.row, g: tentativeG, f });
          }
        }
      }
    }

    return null; // 无法抵达目标
  }
}
