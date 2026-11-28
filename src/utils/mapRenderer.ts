import { getPathCells } from '../data/maps';
import { MapDef } from '../types/pokemon';

export const MAP_COLS = 16;
export const MAP_ROWS = 10;
export const MAP_TILE = 48;

function tileHash(x: number, y: number, salt = 0): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + salt * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

interface BiomePalette {
  groundA: string;
  groundB: string;
  groundC: string;
  detailDark: string;
  detailMid: string;
  detailLight: string;
  speckA: string;
  speckB: string;
  pathFill: string;
  pathAlt: string;
  pathStone: string;
  pathEdge: string;
  pathTrim: string;
  shadow: string;
}

function getBiomePalette(map: MapDef): BiomePalette {
  switch (map.id) {
    case 'kanto_viridian':
      return {
        groundA: '#1e4631',
        groundB: '#25533a',
        groundC: '#2b5e42',
        detailDark: '#122e1f',
        detailMid: '#316b4a',
        detailLight: '#4ade80',
        speckA: '#facc15',
        speckB: '#fef08a',
        pathFill: '#8d6e4c',
        pathAlt: '#7e6040',
        pathStone: '#a3825c',
        pathEdge: '#3e2d1b',
        pathTrim: '#c7a477',
        shadow: 'rgba(7, 20, 13, 0.45)',
      };
    case 'kanto_seafoam':
      return {
        groundA: '#13314f',
        groundB: '#183c60',
        groundC: '#1e4870',
        detailDark: '#0a1d30',
        detailMid: '#265c8f',
        detailLight: '#7dd3fc',
        speckA: '#bae6fd',
        speckB: '#f0f9ff',
        pathFill: '#5bb4d4',
        pathAlt: '#4ea5c4',
        pathStone: '#7ecae6',
        pathEdge: '#1a4966',
        pathTrim: '#cffafe',
        shadow: 'rgba(6, 18, 34, 0.48)',
      };
    case 'kanto_cinnabar':
      return {
        groundA: '#291518',
        groundB: '#331a1e',
        groundC: '#3d2024',
        detailDark: '#16090b',
        detailMid: '#542929',
        detailLight: '#fb923c',
        speckA: '#f97316',
        speckB: '#fde047',
        pathFill: '#5c2d23',
        pathAlt: '#4e241b',
        pathStone: '#73382b',
        pathEdge: '#1c0a07',
        pathTrim: '#fb923c',
        shadow: 'rgba(12, 3, 3, 0.55)',
      };
    case 'hoenn_sootopolis':
      return {
        groundA: '#0d2945',
        groundB: '#123354',
        groundC: '#163e66',
        detailDark: '#07182b',
        detailMid: '#1c4e7d',
        detailLight: '#67e8f9',
        speckA: '#38bdf8',
        speckB: '#f472b6',
        pathFill: '#3b73ad',
        pathAlt: '#336599',
        pathStone: '#558ec7',
        pathEdge: '#133152',
        pathTrim: '#bae6fd',
        shadow: 'rgba(5, 14, 28, 0.48)',
      };
    case 'hoenn_chimney':
      return {
        groundA: '#422717',
        groundB: '#4f2f1c',
        groundC: '#5c3822',
        detailDark: '#26140a',
        detailMid: '#734529',
        detailLight: '#fdba74',
        speckA: '#f59e0b',
        speckB: '#fed7aa',
        pathFill: '#a66026',
        pathAlt: '#94531f',
        pathStone: '#bf7334',
        pathEdge: '#472509',
        pathTrim: '#fbbf24',
        shadow: 'rgba(22, 10, 4, 0.5)',
      };
    case 'kanto_cerulean':
      return {
        groundA: '#1c1330',
        groundB: '#23183d',
        groundC: '#2b1e4a',
        detailDark: '#0f091c',
        detailMid: '#3e2c6b',
        detailLight: '#e879f9',
        speckA: '#c084fc',
        speckB: '#f9a8d4',
        pathFill: '#56397d',
        pathAlt: '#4b316e',
        pathStone: '#6f4c9e',
        pathEdge: '#211236',
        pathTrim: '#d8b4fe',
        shadow: 'rgba(8, 4, 18, 0.52)',
      };
    case 'hoenn_desert_ruins':
      return {
        groundA: '#3d2c19',
        groundB: '#4a361f',
        groundC: '#574025',
        detailDark: '#24180c',
        detailMid: '#70512e',
        detailLight: '#fde68a',
        speckA: '#fbbf24',
        speckB: '#fef3c7',
        pathFill: '#a86b18',
        pathAlt: '#965d12',
        pathStone: '#c48125',
        pathEdge: '#452804',
        pathTrim: '#fcd34d',
        shadow: 'rgba(20, 12, 3, 0.48)',
      };
    case 'hoenn_island_cave':
      return {
        groundA: '#0b2036',
        groundB: '#102a45',
        groundC: '#153554',
        detailDark: '#061220',
        detailMid: '#1c4770',
        detailLight: '#a5f3fc',
        speckA: '#38bdf8',
        speckB: '#e0f2fe',
        pathFill: '#2984ba',
        pathAlt: '#2272a3',
        pathStone: '#439fd4',
        pathEdge: '#0b3352',
        pathTrim: '#bae6fd',
        shadow: 'rgba(4, 12, 24, 0.52)',
      };
    case 'hoenn_ancient_tomb':
      return {
        groundA: '#171b24',
        groundB: '#1e2430',
        groundC: '#252c3b',
        detailDark: '#0c0f14',
        detailMid: '#334155',
        detailLight: '#cbd5e1',
        speckA: '#94a3b8',
        speckB: '#fb7185',
        pathFill: '#475569',
        pathAlt: '#3e4a5c',
        pathStone: '#5c6d85',
        pathEdge: '#0f172a',
        pathTrim: '#e2e8f0',
        shadow: 'rgba(3, 5, 10, 0.55)',
      };
    case 'endless_eternal_nexus':
      return {
        groundA: '#130b24',
        groundB: '#1a0f30',
        groundC: '#231440',
        detailDark: '#090414',
        detailMid: '#3b1d63',
        detailLight: '#f43f5e',
        speckA: '#fb7185',
        speckB: '#c084fc',
        pathFill: '#3b245e',
        pathAlt: '#311d50',
        pathStone: '#533382',
        pathEdge: '#140924',
        pathTrim: '#fb7185',
        shadow: 'rgba(6, 2, 16, 0.6)',
      };
    case 'hoenn_skypillar':
    default:
      return {
        groundA: '#12292e',
        groundB: '#17343a',
        groundC: '#1d4047',
        detailDark: '#09171a',
        detailMid: '#245259',
        detailLight: '#6ee7b7',
        speckA: '#34d399',
        speckB: '#a7f3d0',
        pathFill: '#455468',
        pathAlt: '#3b4859',
        pathStone: '#5b6d85',
        pathEdge: '#182230',
        pathTrim: '#34d399',
        shadow: 'rgba(5, 14, 17, 0.5)',
      };
  }
}

export function renderStaticMapToCanvas(
  ctx: CanvasRenderingContext2D,
  map: MapDef,
  tileSize = MAP_TILE
) {
  const pathCells = getPathCells(map.waypoints);
  const pal = getBiomePalette(map);
  const u = Math.max(1, Math.round(tileSize / 16)); // pixel-art unit (3px at 48px tile)
  ctx.imageSmoothingEnabled = false;

  // 1. Multi-Tone Ground Tiles + Handcrafted Biome Pixel Props
  for (let y = 0; y < MAP_ROWS; y++) {
    for (let x = 0; x < MAP_COLS; x++) {
      const px = x * tileSize;
      const py = y * tileSize;
      const isPath = pathCells.has(`${x},${y}`);
      if (isPath) continue;

      // Organic 3-tone patch ground variation
      const patch = Math.sin(x * 0.72 + y * 0.45) + Math.cos(x * 0.35 - y * 0.8);
      const h1 = tileHash(x, y, 1);
      const h2 = tileHash(x, y, 2);
      const h3 = tileHash(x, y, 3);
      const h4 = tileHash(x, y, 4);

      ctx.fillStyle =
        patch > 0.65 ? pal.groundC : patch < -0.55 ? pal.groundA : h1 > 0.5 ? pal.groundB : pal.groundA;
      ctx.fillRect(px, py, tileSize, tileSize);

      // Subtle tactical corner dot & faint bevel for buildable grid clarity
      ctx.fillStyle = pal.detailLight;
      ctx.globalAlpha = 0.08;
      ctx.fillRect(px, py, tileSize, Math.max(1, Math.floor(u / 2)));
      ctx.fillRect(px, py, Math.max(1, Math.floor(u / 2)), tileSize);
      ctx.fillStyle = pal.detailDark;
      ctx.globalAlpha = 0.16;
      ctx.fillRect(px, py + tileSize - Math.max(1, Math.floor(u / 2)), tileSize, Math.max(1, Math.floor(u / 2)));
      ctx.fillRect(px + tileSize - Math.max(1, Math.floor(u / 2)), py, Math.max(1, Math.floor(u / 2)), tileSize);
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = pal.detailLight;
      ctx.fillRect(px + u, py + u, Math.max(1, Math.floor(u * 0.7)), Math.max(1, Math.floor(u * 0.7)));
      ctx.globalAlpha = 1;

      const isBorder = x === 0 || x === MAP_COLS - 1 || y === 0 || y === MAP_ROWS - 1;
      const ox = px + Math.floor(h2 * (tileSize - u * 7)) + u * 2;
      const oy = py + Math.floor(h3 * (tileSize - u * 7)) + u * 2;

      if (map.id === 'kanto_viridian') {
        // Lush grass blades, wildflower patches, & Power Plant generator plates on edges
        if (isBorder && h1 > 0.55) {
          // Power plant steel pad + hazard stripe
          ctx.fillStyle = '#334155';
          ctx.fillRect(px + u * 2, py + u * 2, tileSize - u * 4, tileSize - u * 4);
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(px + u * 3, py + u * 3, tileSize - u * 6, tileSize - u * 6);
          ctx.fillStyle = '#eab308';
          ctx.fillRect(px + u * 3, py + u * 3, u * 3, u);
          ctx.fillRect(px + tileSize - u * 6, py + tileSize - u * 4, u * 3, u);
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(px + u * 7, py + u * 7, u * 2, u * 2);
        } else {
          // Layered pixel grass cluster
          if (h1 > 0.22) {
            ctx.fillStyle = pal.detailDark;
            ctx.fillRect(ox, oy + u * 2, u * 4, u);
            ctx.fillStyle = pal.detailMid;
            ctx.fillRect(ox, oy, u, u * 2);
            ctx.fillRect(ox + u * 2, oy + u, u, u * 2);
            ctx.fillRect(ox + u * 3, oy, u, u * 2);
            ctx.fillStyle = pal.detailLight;
            ctx.globalAlpha = 0.55;
            ctx.fillRect(ox, oy, u, u);
            ctx.fillRect(ox + u * 3, oy, u, u);
            ctx.globalAlpha = 1;
          }
          if (h4 > 0.65) {
            // Wildflower cluster
            ctx.fillStyle = h4 > 0.85 ? pal.speckA : '#f8fafc';
            ctx.fillRect(ox + u, oy - u, u, u);
            ctx.fillRect(ox + u * 4, oy + u, u, u);
          }
        }
      } else if (map.id === 'kanto_seafoam') {
        // Diagonal ice sheen + snow drifts + faceted cyan crystal clusters
        ctx.fillStyle = pal.speckA;
        ctx.globalAlpha = 0.1;
        ctx.fillRect(px + u * 2, py + u * 2, u * 6, u);
        ctx.fillRect(px + u * 4, py + u * 3, u * 5, u);
        ctx.globalAlpha = 1;

        if (h1 > 0.35) {
          // Crystalline ice spire cluster
          ctx.fillStyle = pal.detailDark;
          ctx.fillRect(ox, oy + u * 3, u * 5, u);
          ctx.fillStyle = pal.detailMid;
          ctx.fillRect(ox + u, oy + u, u * 3, u * 2);
          ctx.fillStyle = pal.detailLight;
          ctx.fillRect(ox + u * 2, oy - u, u, u * 4);
          ctx.fillStyle = pal.speckB;
          ctx.fillRect(ox + u * 2, oy - u, u, u * 2);
        } else if (h4 > 0.5) {
          // Snowdrift mound
          ctx.fillStyle = pal.speckA;
          ctx.globalAlpha = 0.35;
          ctx.fillRect(ox, oy + u, u * 5, u * 2);
          ctx.fillStyle = pal.speckB;
          ctx.fillRect(ox + u, oy, u * 3, u);
          ctx.globalAlpha = 1;
        }
      } else if (map.id === 'kanto_cinnabar') {
        // Basalt fractures & glowing magma pools
        if (h1 > 0.68) {
          // Glowing lava fissure pool
          ctx.fillStyle = pal.detailDark;
          ctx.fillRect(ox - u, oy - u, u * 7, u * 5);
          ctx.fillStyle = '#c2410c';
          ctx.fillRect(ox, oy, u * 5, u * 3);
          ctx.fillStyle = pal.speckA;
          ctx.fillRect(ox + u, oy + u, u * 3, u);
          ctx.fillStyle = pal.speckB;
          ctx.fillRect(ox + u * 2, oy + u, u, u);
        } else if (h1 > 0.25) {
          // Basalt rock crack & ember fleck
          ctx.fillStyle = pal.detailDark;
          ctx.fillRect(ox, oy, u * 4, u);
          ctx.fillRect(ox + u * 3, oy + u, u * 2, u);
          ctx.fillStyle = pal.detailMid;
          ctx.fillRect(ox, oy - u, u * 3, u);
          if (h4 > 0.6) {
            ctx.fillStyle = pal.speckA;
            ctx.fillRect(ox + u * 2, oy, u, u);
          }
        }
      } else if (map.id === 'hoenn_sootopolis') {
        // Deep reef caustics + Sootopolis marble ruins + coral polyps
        ctx.fillStyle = pal.detailLight;
        ctx.globalAlpha = 0.09;
        ctx.fillRect(px + u * 3, py + u * 5, u * 7, u);
        ctx.fillRect(px + u * 6, py + u * 11, u * 6, u);
        ctx.globalAlpha = 1;

        if (isBorder && h1 > 0.5) {
          // Sunken white marble pillar cap
          ctx.fillStyle = pal.detailDark;
          ctx.fillRect(px + u * 3, py + u * 4, tileSize - u * 6, tileSize - u * 6);
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(px + u * 4, py + u * 3, tileSize - u * 8, tileSize - u * 8);
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(px + u * 5, py + u * 4, tileSize - u * 10, u * 2);
        } else if (h1 > 0.35) {
          // Coral reef cluster
          ctx.fillStyle = h4 > 0.55 ? pal.speckB : pal.speckA;
          ctx.fillRect(ox, oy + u, u * 2, u * 2);
          ctx.fillRect(ox + u * 2, oy, u * 2, u * 2);
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(ox + u, oy, u, u);
        }
      } else if (map.id === 'hoenn_chimney') {
        // Canyon stone shelves, red sand ripples, & volcanic boulders
        ctx.fillStyle = pal.detailMid;
        ctx.globalAlpha = 0.25;
        ctx.fillRect(px + u * 2, py + u * 4, u * 8, u);
        ctx.fillRect(px + u * 5, py + u * 10, u * 7, u);
        ctx.globalAlpha = 1;

        if (h1 > 0.38) {
          // Layered sandstone boulder
          ctx.fillStyle = pal.detailDark;
          ctx.fillRect(ox, oy + u * 2, u * 5, u * 2);
          ctx.fillStyle = pal.detailMid;
          ctx.fillRect(ox, oy, u * 5, u * 2);
          ctx.fillStyle = pal.detailLight;
          ctx.fillRect(ox + u, oy, u * 3, u);
        }
      } else if (map.id === 'kanto_cerulean') {
        // Amethyst cavern floor + luminous psychic crystal clusters
        if (h1 > 0.32) {
          ctx.fillStyle = pal.detailDark;
          ctx.fillRect(ox - u, oy + u * 3, u * 6, u);
          ctx.fillStyle = pal.detailMid;
          ctx.fillRect(ox, oy + u, u * 2, u * 3);
          ctx.fillRect(ox + u * 3, oy + u * 2, u * 2, u * 2);
          ctx.fillStyle = pal.speckA;
          ctx.fillRect(ox + u, oy - u, u * 2, u * 4);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(ox + u, oy - u, u, u * 2);
          if (h4 > 0.5) {
            ctx.fillStyle = pal.speckB;
            ctx.fillRect(ox + u * 3, oy + u, u, u);
          }
        }
      } else if (map.id === 'hoenn_desert_ruins') {
        // Wavy sand dunes + carved sandstone braille slabs
        ctx.fillStyle = pal.detailLight;
        ctx.globalAlpha = 0.14;
        ctx.fillRect(px + u, py + u * 3, u * 6, u);
        ctx.fillRect(px + u * 6, py + u * 4, u * 7, u);
        ctx.fillRect(px + u * 3, py + u * 11, u * 8, u);
        ctx.globalAlpha = 1;

        if (h1 > 0.42) {
          ctx.fillStyle = pal.detailDark;
          ctx.fillRect(px + u * 3, py + u * 3, tileSize - u * 6, tileSize - u * 6);
          ctx.fillStyle = pal.detailMid;
          ctx.fillRect(px + u * 3, py + u * 3, tileSize - u * 7, tileSize - u * 7);
          ctx.fillStyle = pal.speckA;
          ctx.globalAlpha = 0.75;
          ctx.fillRect(px + u * 6, py + u * 6, u, u);
          ctx.fillRect(px + u * 9, py + u * 6, u, u);
          ctx.fillRect(px + u * 6, py + u * 9, u, u);
          ctx.fillRect(px + u * 9, py + u * 9, u, u);
          ctx.globalAlpha = 1;
        }
      } else if (map.id === 'hoenn_island_cave') {
        // Subzero crystal prisms & Regice diamond runes
        if (h1 > 0.36) {
          ctx.fillStyle = pal.detailMid;
          ctx.fillRect(ox, oy + u, u * 4, u * 2);
          ctx.fillStyle = pal.speckA;
          ctx.fillRect(ox + u, oy - u, u * 2, u * 4);
          ctx.fillStyle = pal.speckB;
          ctx.fillRect(ox + u, oy, u, u * 2);
        }
        if (h4 > 0.72) {
          ctx.fillStyle = pal.detailLight;
          ctx.globalAlpha = 0.55;
          ctx.fillRect(px + tileSize / 2 - u, py + tileSize / 2 - u * 2, u * 2, u);
          ctx.fillRect(px + tileSize / 2 - u * 2, py + tileSize / 2, u, u);
          ctx.fillRect(px + tileSize / 2 + u, py + tileSize / 2, u, u);
          ctx.globalAlpha = 1;
        }
      } else if (map.id === 'hoenn_ancient_tomb') {
        // Riveted iron temple floor plates & glowing crimson Registeel braille
        ctx.strokeStyle = pal.detailDark;
        ctx.lineWidth = Math.max(1, Math.floor(u / 2));
        ctx.strokeRect(px + u * 2, py + u * 2, tileSize - u * 4, tileSize - u * 4);
        ctx.fillStyle = pal.detailMid;
        ctx.fillRect(px + u * 3, py + u * 3, u, u);
        ctx.fillRect(px + tileSize - u * 4, py + u * 3, u, u);
        ctx.fillRect(px + u * 3, py + tileSize - u * 4, u, u);
        ctx.fillRect(px + tileSize - u * 4, py + tileSize - u * 4, u, u);

        if (h1 > 0.66) {
          ctx.fillStyle = pal.speckB;
          ctx.globalAlpha = 0.8;
          ctx.fillRect(px + u * 6, py + tileSize / 2 - u, u, u);
          ctx.fillRect(px + tileSize - u * 7, py + tileSize / 2 - u, u, u);
          ctx.fillRect(px + tileSize / 2 - Math.floor(u / 2), py + tileSize / 2 + u, u, u);
          ctx.globalAlpha = 1;
        }
      } else if (map.id === 'endless_eternal_nexus') {
        // Galactic void floor plates + glowing Dynamax crimson-violet crystals & star specks
        ctx.strokeStyle = pal.detailDark;
        ctx.lineWidth = Math.max(1, Math.floor(u / 2));
        ctx.strokeRect(px + u * 2, py + u * 2, tileSize - u * 4, tileSize - u * 4);

        if (h1 > 0.56) {
          // Dynamax Energy Spire
          ctx.fillStyle = pal.detailDark;
          ctx.fillRect(ox - u, oy + u * 3, u * 6, u);
          ctx.fillStyle = pal.detailMid;
          ctx.fillRect(ox, oy + u, u * 4, u * 2);
          ctx.fillStyle = pal.speckA;
          ctx.fillRect(ox + u, oy - u, u * 2, u * 4);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(ox + u, oy - u, u, u);
        } else if (h4 > 0.52) {
          // Starfield cosmic shards
          ctx.fillStyle = pal.speckB;
          ctx.globalAlpha = 0.7;
          ctx.fillRect(ox + u, oy + u, u, u);
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(ox + u * 3, oy + u * 2, u, u);
          ctx.globalAlpha = 1;
        }
      } else {
        // Sky Pillar carved jade flagstones + emerald Delta inlays
        ctx.strokeStyle = pal.detailDark;
        ctx.lineWidth = Math.max(1, Math.floor(u / 2));
        ctx.strokeRect(px + u * 2, py + u * 2, tileSize - u * 4, tileSize - u * 4);
        if (h1 > 0.45) {
          ctx.strokeStyle = pal.detailMid;
          ctx.strokeRect(px + u * 4, py + u * 4, tileSize - u * 8, tileSize - u * 8);
          if (h4 > 0.68) {
            ctx.fillStyle = pal.speckA;
            ctx.globalAlpha = 0.65;
            ctx.fillRect(px + tileSize / 2 - u, py + tileSize / 2 - u, u * 2, u * 2);
            ctx.globalAlpha = 1;
          }
        }
      }
    }
  }

  // 2. 3D Curb Drop Shadow underneath connected path tiles
  const shadowOffset = Math.max(2, Math.round(tileSize * 0.1));
  ctx.fillStyle = pal.shadow;
  for (let y = 0; y < MAP_ROWS; y++) {
    for (let x = 0; x < MAP_COLS; x++) {
      if (!pathCells.has(`${x},${y}`)) continue;
      if (!pathCells.has(`${x},${y + 1}`)) {
        ctx.fillRect(x * tileSize, (y + 1) * tileSize, tileSize, shadowOffset);
      }
      if (!pathCells.has(`${x + 1},${y}`)) {
        ctx.fillRect((x + 1) * tileSize, y * tileSize + shadowOffset, shadowOffset, tileSize);
      }
    }
  }

  // 3. Handcrafted Auto-Tiled Road Surface + Connected Curbs + Inner Corners
  const curb = Math.max(2, Math.round(tileSize * 0.11));
  const rim = Math.max(1, Math.floor(curb * 0.45));
  const isIceRoad = map.id === 'kanto_seafoam' || map.id === 'hoenn_island_cave';
  const isLavaRoad = map.id === 'kanto_cinnabar';
  const isWaterRoad = map.id === 'hoenn_sootopolis';

  for (let y = 0; y < MAP_ROWS; y++) {
    for (let x = 0; x < MAP_COLS; x++) {
      if (!pathCells.has(`${x},${y}`)) continue;
      const px = x * tileSize;
      const py = y * tileSize;

      const hasUp = pathCells.has(`${x},${y - 1}`);
      const hasDown = pathCells.has(`${x},${y + 1}`);
      const hasLeft = pathCells.has(`${x - 1},${y}`);
      const hasRight = pathCells.has(`${x + 1},${y}`);

      ctx.fillStyle = (x + y) % 2 === 0 ? pal.pathFill : pal.pathAlt;
      ctx.fillRect(px, py, tileSize, tileSize);

      // Biome-specific road surface texture
      const ph = tileHash(x, y, 9);
      if (isIceRoad) {
        // Polished ice glare & frost planks
        ctx.fillStyle = pal.pathTrim;
        ctx.globalAlpha = 0.25;
        ctx.fillRect(px + u * 2, py + u * 3, u * 5, u);
        ctx.fillRect(px + u * 4, py + u * 4, u * 4, u);
        ctx.fillRect(px + u * 8, py + u * 10, u * 5, u);
        ctx.globalAlpha = 1;
      } else if (isWaterRoad) {
        // Sootopolis marble causeway tiles with aqua highlight seams
        ctx.fillStyle = pal.pathStone;
        ctx.globalAlpha = 0.35;
        ctx.fillRect(px + u * 2, py + u * 2, u * 5, u * 5);
        ctx.fillRect(px + u * 9, py + u * 9, u * 5, u * 5);
        ctx.globalAlpha = 1;
      } else if (isLavaRoad) {
        // Basalt slabs with glowing ember joints
        ctx.fillStyle = pal.pathStone;
        ctx.fillRect(px + u * 2, py + u * 2, u * 5, u * 4);
        ctx.fillRect(px + u * 9, py + u * 8, u * 5, u * 5);
        if (ph > 0.45) {
          ctx.fillStyle = pal.pathTrim;
          ctx.globalAlpha = 0.45;
          ctx.fillRect(px + u * 7, py + u * 6, u * 2, u);
          ctx.globalAlpha = 1;
        }
      } else {
        // Flagstone / Cobblestone road pattern
        ctx.fillStyle = pal.pathStone;
        ctx.globalAlpha = 0.42;
        if (ph > 0.25) {
          ctx.fillRect(px + u * 2, py + u * 3, u * 5, u * 3);
        }
        if (ph < 0.8) {
          ctx.fillRect(px + u * 9, py + u * 9, u * 5, u * 3);
        }
        ctx.fillStyle = pal.pathEdge;
        ctx.globalAlpha = 0.25;
        ctx.fillRect(px + u * 2, py + u * 6, u * 5, Math.max(1, Math.floor(u / 2)));
        ctx.fillRect(px + u * 9, py + u * 12, u * 5, Math.max(1, Math.floor(u / 2)));
        ctx.globalAlpha = 1;
      }

      // Outer dark borders ONLY where path borders non-path terrain
      ctx.fillStyle = pal.pathEdge;
      if (!hasUp) ctx.fillRect(px, py, tileSize, curb);
      if (!hasDown) ctx.fillRect(px, py + tileSize - curb, tileSize, curb);
      if (!hasLeft) ctx.fillRect(px, py, curb, tileSize);
      if (!hasRight) ctx.fillRect(px + tileSize - curb, py, curb, tileSize);

      // Inner bevel highlight along exposed edges
      ctx.fillStyle = pal.pathTrim;
      ctx.globalAlpha = 0.78;
      if (!hasUp) {
        ctx.fillRect(
          px + (hasLeft ? 0 : curb),
          py + curb,
          tileSize - (hasLeft ? 0 : curb) - (hasRight ? 0 : curb),
          rim
        );
      }
      if (!hasLeft) {
        ctx.fillRect(
          px + curb,
          py + (hasUp ? 0 : curb),
          rim,
          tileSize - (hasUp ? 0 : curb) - (hasDown ? 0 : curb)
        );
      }
      ctx.globalAlpha = 1;

      // Concave inner corner caps for crisp 90-degree bends
      ctx.fillStyle = pal.pathEdge;
      if (hasUp && hasLeft && !pathCells.has(`${x - 1},${y - 1}`)) {
        ctx.fillRect(px, py, curb, curb);
      }
      if (hasUp && hasRight && !pathCells.has(`${x + 1},${y - 1}`)) {
        ctx.fillRect(px + tileSize - curb, py, curb, curb);
      }
      if (hasDown && hasLeft && !pathCells.has(`${x - 1},${y + 1}`)) {
        ctx.fillRect(px, py + tileSize - curb, curb, curb);
      }
      if (hasDown && hasRight && !pathCells.has(`${x + 1},${y + 1}`)) {
        ctx.fillRect(px + tileSize - curb, py + tileSize - curb, curb, curb);
      }
    }
  }

  // 4. Double-Layered Directional Path Chevrons
  for (let i = 0; i < map.waypoints.length - 1; i++) {
    const a = map.waypoints[i];
    const b = map.waypoints[i + 1];
    const dx = Math.sign(b.x - a.x);
    const dy = Math.sign(b.y - a.y);
    let cx = a.x;
    let cy = a.y;
    let step = 0;
    while (cx !== b.x || cy !== b.y) {
      if (step > 0 && step % 2 === 0) {
        const midX = (cx + 0.5) * tileSize;
        const midY = (cy + 0.5) * tileSize;
        const sz = Math.max(2, Math.round(tileSize * 0.15));

        const drawArrow = (offsetX: number, offsetY: number) => {
          ctx.beginPath();
          if (dx > 0) {
            ctx.moveTo(midX - sz + offsetX, midY - sz + offsetY);
            ctx.lineTo(midX + sz + offsetX, midY + offsetY);
            ctx.lineTo(midX - sz + offsetX, midY + sz + offsetY);
          } else if (dx < 0) {
            ctx.moveTo(midX + sz + offsetX, midY - sz + offsetY);
            ctx.lineTo(midX - sz + offsetX, midY + offsetY);
            ctx.lineTo(midX + sz + offsetX, midY + sz + offsetY);
          } else if (dy > 0) {
            ctx.moveTo(midX - sz + offsetX, midY - sz + offsetY);
            ctx.lineTo(midX + offsetX, midY + sz + offsetY);
            ctx.lineTo(midX + sz + offsetX, midY - sz + offsetY);
          } else {
            ctx.moveTo(midX - sz + offsetX, midY + sz + offsetY);
            ctx.lineTo(midX + offsetX, midY - sz + offsetY);
            ctx.lineTo(midX + sz + offsetX, midY + sz + offsetY);
          }
          ctx.closePath();
          ctx.fill();
        };

        ctx.fillStyle = pal.pathEdge;
        ctx.globalAlpha = 0.5;
        drawArrow(1, 1);
        ctx.fillStyle = pal.pathTrim;
        ctx.globalAlpha = 0.68;
        drawArrow(0, 0);
      }
      cx += dx;
      cy += dy;
      step++;
    }
  }
  ctx.globalAlpha = 1;

  // 5. Ornate Spawn Portal & Goal Crystal Shrine
  const startWp = map.waypoints[0];
  const endWp = map.waypoints[map.waypoints.length - 1];
  const pad = Math.max(2, Math.round(tileSize * 0.12));

  // Spawn Vortex Portal
  const sx = startWp.x * tileSize;
  const sy = startWp.y * tileSize;
  ctx.fillStyle = '#022c22';
  ctx.fillRect(sx + pad, sy + pad, tileSize - pad * 2, tileSize - pad * 2);
  ctx.fillStyle = '#065f46';
  ctx.fillRect(sx + pad + u, sy + pad + u, tileSize - (pad + u) * 2, tileSize - (pad + u) * 2);
  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = Math.max(1.5, Math.round(tileSize * 0.055));
  ctx.strokeRect(sx + pad, sy + pad, tileSize - pad * 2, tileSize - pad * 2);
  ctx.fillStyle = '#a7f3d0';
  ctx.fillRect(sx + pad, sy + pad, u, u);
  ctx.fillRect(sx + tileSize - pad - u, sy + pad, u, u);
  ctx.fillRect(sx + pad, sy + tileSize - pad - u, u, u);
  ctx.fillRect(sx + tileSize - pad - u, sy + tileSize - pad - u, u, u);

  // Goal Crystal Shrine
  const ex = endWp.x * tileSize;
  const ey = endWp.y * tileSize;
  ctx.fillStyle = '#450a0a';
  ctx.fillRect(ex + pad, ey + pad, tileSize - pad * 2, tileSize - pad * 2);
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(ex + pad + u, ey + pad + u, tileSize - (pad + u) * 2, tileSize - (pad + u) * 2);
  ctx.strokeStyle = '#fb7185';
  ctx.lineWidth = Math.max(1.5, Math.round(tileSize * 0.055));
  ctx.strokeRect(ex + pad, ey + pad, tileSize - pad * 2, tileSize - pad * 2);
  ctx.fillStyle = '#fde047';
  ctx.fillRect(ex + pad, ey + pad, u, u);
  ctx.fillRect(ex + tileSize - pad - u, ey + pad, u, u);
  ctx.fillRect(ex + pad, ey + tileSize - pad - u, u, u);
  ctx.fillRect(ex + tileSize - pad - u, ey + tileSize - pad - u, u, u);

  if (tileSize >= 28) {
    ctx.font = `bold ${Math.round(tileSize * 0.22)}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#020617';
    ctx.fillText('IN', (startWp.x + 0.5) * tileSize + 1, (startWp.y + 0.5) * tileSize + 1);
    ctx.fillStyle = '#a7f3d0';
    ctx.fillText('IN', (startWp.x + 0.5) * tileSize, (startWp.y + 0.5) * tileSize);

    ctx.fillStyle = '#020617';
    ctx.fillText('GOAL', (endWp.x + 0.5) * tileSize + 1, (endWp.y + 0.5) * tileSize + 1);
    ctx.fillStyle = '#fecdd3';
    ctx.fillText('GOAL', (endWp.x + 0.5) * tileSize, (endWp.y + 0.5) * tileSize);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }
}

export function renderMapAmbientEffects(
  ctx: CanvasRenderingContext2D,
  map: MapDef,
  timeMs: number
) {
  const pathCells = getPathCells(map.waypoints);
  const pulse = 0.5 + 0.5 * Math.sin(timeMs * 0.004);

  // Subtle animated biome sparkles, flowing caustics & pulsing runes
  for (let y = 0; y < MAP_ROWS; y++) {
    for (let x = 0; x < MAP_COLS; x++) {
      const h = tileHash(x, y, 21);
      if (h < 0.78) continue;
      const px = x * MAP_TILE;
      const py = y * MAP_TILE;
      const isPath = pathCells.has(`${x},${y}`);
      const shimmer = 0.18 + 0.55 * (0.5 + 0.5 * Math.sin(timeMs * 0.0032 + x * 1.7 + y * 2.3));

      if (map.id === 'kanto_cinnabar' && !isPath) {
        const rise = ((timeMs * 0.018 + x * 11 + y * 7) % 16);
        ctx.fillStyle = `rgba(251, 146, 60, ${shimmer})`;
        ctx.fillRect(px + 14, py + 28 - rise, 5, 4);
        ctx.fillStyle = `rgba(253, 224, 71, ${shimmer * 0.8})`;
        ctx.fillRect(px + 26, py + 24 - rise * 0.7, 3, 3);
      } else if (map.id === 'kanto_seafoam') {
        ctx.fillStyle = `rgba(224, 242, 254, ${shimmer})`;
        ctx.fillRect(px + 20, py + 12, 4, 4);
        ctx.fillRect(px + 18, py + 14, 8, 2);
      } else if (map.id === 'hoenn_sootopolis') {
        const shift = Math.sin(timeMs * 0.0025 + y) * 5;
        ctx.fillStyle = `rgba(186, 230, 253, ${shimmer * (isPath ? 0.65 : 0.45)})`;
        ctx.fillRect(px + 10 + shift, py + 24, 14, 3);
      } else if (map.id === 'hoenn_skypillar' && !isPath) {
        ctx.fillStyle = `rgba(52, 211, 153, ${shimmer})`;
        ctx.fillRect(px + 21, py + 21, 6, 6);
      } else if (map.id === 'kanto_viridian' && !isPath) {
        const sway = Math.sin(timeMs * 0.002 + x * 3) * 3;
        ctx.fillStyle = `rgba(250, 204, 21, ${shimmer * 0.75})`;
        ctx.fillRect(px + 18 + sway, py + 18, 3, 3);
      } else if (map.id === 'kanto_cerulean' && !isPath) {
        ctx.fillStyle = `rgba(216, 180, 254, ${shimmer})`;
        ctx.fillRect(px + 18, py + 14, 4, 6);
        ctx.fillStyle = `rgba(249, 168, 212, ${shimmer * 0.8})`;
        ctx.fillRect(px + 28, py + 26, 3, 3);
      } else if (map.id === 'hoenn_desert_ruins' && !isPath) {
        ctx.fillStyle = `rgba(251, 191, 36, ${shimmer * 0.75})`;
        ctx.fillRect(px + 16, py + 22, 6, 3);
      } else if (map.id === 'hoenn_island_cave') {
        ctx.fillStyle = `rgba(125, 211, 252, ${shimmer * 0.9})`;
        ctx.fillRect(px + 20, py + 14, 4, 4);
      } else if (map.id === 'hoenn_ancient_tomb' && !isPath) {
        ctx.fillStyle = `rgba(251, 113, 133, ${shimmer * 0.85})`;
        ctx.fillRect(px + 18, py + 22, 4, 4);
        ctx.fillRect(px + 26, py + 22, 4, 4);
      } else if (map.id === 'hoenn_chimney' && !isPath) {
        ctx.fillStyle = `rgba(251, 146, 60, ${shimmer * 0.65})`;
        ctx.fillRect(px + 22, py + 18, 4, 4);
      } else if (map.id === 'endless_eternal_nexus') {
        if (!isPath) {
          const drift = Math.sin(timeMs * 0.0028 + x * 2 + y) * 3;
          ctx.fillStyle = `rgba(251, 113, 133, ${shimmer * 0.85})`;
          ctx.fillRect(px + 18 + drift, py + 16, 4, 4);
          ctx.fillStyle = `rgba(192, 132, 252, ${shimmer * 0.75})`;
          ctx.fillRect(px + 28 - drift, py + 28, 3, 3);
        } else {
          ctx.fillStyle = `rgba(244, 114, 182, ${shimmer * 0.35})`;
          ctx.fillRect(px + 20, py + 22, 8, 2);
        }
      }
    }
  }

  // Animated portal & shrine beacon rings
  const startWp = map.waypoints[0];
  const endWp = map.waypoints[map.waypoints.length - 1];
  const sx = (startWp.x + 0.5) * MAP_TILE;
  const sy = (startWp.y + 0.5) * MAP_TILE;
  const ex = (endWp.x + 0.5) * MAP_TILE;
  const ey = (endWp.y + 0.5) * MAP_TILE;

  ctx.save();
  ctx.strokeStyle = `rgba(52, 211, 153, ${0.28 + pulse * 0.5})`;
  ctx.lineWidth = 2;
  ctx.strokeRect(startWp.x * MAP_TILE + 3, startWp.y * MAP_TILE + 3, MAP_TILE - 6, MAP_TILE - 6);
  ctx.beginPath();
  ctx.arc(sx, sy, 14 + pulse * 6, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(110, 231, 183, ${0.15 + (1 - pulse) * 0.35})`;
  ctx.stroke();

  ctx.strokeStyle = `rgba(251, 113, 133, ${0.28 + pulse * 0.5})`;
  ctx.strokeRect(endWp.x * MAP_TILE + 3, endWp.y * MAP_TILE + 3, MAP_TILE - 6, MAP_TILE - 6);
  ctx.beginPath();
  ctx.arc(ex, ey, 14 + pulse * 6, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(253, 164, 175, ${0.15 + (1 - pulse) * 0.35})`;
  ctx.stroke();
  ctx.restore();
}
