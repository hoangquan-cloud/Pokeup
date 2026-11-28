import { TYPE_META } from '../data/typeChart';
import { PokemonType } from '../types/pokemon';

export interface SkillCinematic {
  id: string;
  casterX: number;
  casterY: number;
  targetX: number;
  targetY: number;
  radius: number;
  attackType: PokemonType;
  skillName: string;
  isMega: boolean;
  life: number;
  maxLife: number;
  seed: number;
}

export interface SkillParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
  drag?: number;
  shape?: 'square' | 'diamond' | 'spark' | 'ring';
  glow?: boolean;
}

function seededRand(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function getTypePalette(type: PokemonType): [string, string, string] {
  const base = TYPE_META[type]?.bgHex || '#38bdf8';
  switch (type) {
    case 'fire':
      return ['#ea580c', '#fde047', '#ffffff'];
    case 'dragon':
      return ['#6366f1', '#e879f9', '#f8fafc'];
    case 'electric':
      return ['#eab308', '#fef08a', '#ffffff'];
    case 'water':
      return ['#2563eb', '#38bdf8', '#e0f2fe'];
    case 'ice':
      return ['#06b6d4', '#a5f3fc', '#ffffff'];
    case 'grass':
      return ['#16a34a', '#bef264', '#fef9c3'];
    case 'bug':
      return ['#65a30d', '#d9f99d', '#ffffff'];
    case 'poison':
      return ['#9333ea', '#e879f9', '#fae8ff'];
    case 'psychic':
      return ['#db2777', '#f9a8d4', '#ffffff'];
    case 'fairy':
      return ['#ec4899', '#fbcfe8', '#ffffff'];
    case 'ghost':
      return ['#6d28d9', '#c084fc', '#f3e8ff'];
    case 'dark':
      return ['#475569', '#a855f7', '#f1f5f9'];
    case 'rock':
      return ['#b45309', '#fbbf24', '#fef3c7'];
    case 'ground':
      return ['#d97706', '#fcd34d', '#fffbeb'];
    case 'steel':
      return ['#64748b', '#cbd5e1', '#ffffff'];
    case 'flying':
      return ['#0284c7', '#bae6fd', '#ffffff'];
    case 'fighting':
      return ['#e11d48', '#fda4af', '#fff1f2'];
    case 'normal':
      return ['#94a3b8', '#fde68a', '#ffffff'];
    default:
      return [base, '#facc15', '#ffffff'];
  }
}

function getParticleShapeForType(
  type: PokemonType,
  idx: number
): SkillParticle['shape'] {
  if (type === 'electric' || type === 'fire' || type === 'fighting' || type === 'flying') {
    return idx % 3 === 0 ? 'diamond' : 'spark';
  }
  if (type === 'ice' || type === 'psychic' || type === 'fairy' || type === 'steel' || type === 'dragon') {
    return idx % 2 === 0 ? 'diamond' : 'spark';
  }
  if (type === 'water' || type === 'poison' || type === 'ghost') {
    return idx % 4 === 0 ? 'ring' : 'square';
  }
  return idx % 3 === 0 ? 'diamond' : 'square';
}

export function spawnSkillBurstParticles(
  x: number,
  y: number,
  attackType: PokemonType,
  radius: number,
  isMega: boolean
): SkillParticle[] {
  const palette = getTypePalette(attackType);
  const count = isMega ? 36 : 24;
  const particles: SkillParticle[] = [];
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
    const speed = (1.6 + Math.random() * 3.3) * Math.max(1, radius * 0.8);
    const maxLife = 0.42 + Math.random() * 0.48;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 0.5,
      size: (isMega ? 4 : 3) + Math.floor(Math.random() * 4),
      color: palette[i % palette.length],
      life: maxLife,
      maxLife,
      gravity: attackType === 'rock' || attackType === 'ground' ? 3.8 : 0.7,
      drag: 1.8,
      shape: getParticleShapeForType(attackType, i),
      glow: i % 2 === 0 || isMega,
    });
  }
  return particles;
}

function drawJaggedBolt(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  segments: number,
  jitter: number,
  seed: number
) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  for (let i = 1; i < segments; i++) {
    const t = i / segments;
    const bx = x1 + (x2 - x1) * t;
    const by = y1 + (y2 - y1) * t;
    const ox = (seededRand(seed + i * 7.3) - 0.5) * 2 * jitter;
    const oy = (seededRand(seed + i * 13.7) - 0.5) * 2 * jitter;
    ctx.lineTo(bx + ox, by + oy);
  }
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawDiamond(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number
) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - ry);
  ctx.lineTo(cx + rx, cy);
  ctx.lineTo(cx, cy + ry);
  ctx.lineTo(cx - rx, cy);
  ctx.closePath();
  ctx.fill();
}

function drawStarPolygon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  points: number,
  outerR: number,
  innerR: number,
  rot: number
) {
  ctx.beginPath();
  for (let i = 0; i <= points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = rot + (Math.PI * i) / points;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function renderSkillCinematics(
  ctx: CanvasRenderingContext2D,
  cinematics: SkillCinematic[],
  particles: SkillParticle[],
  tile: number,
  width: number,
  height: number
) {
  if (cinematics.length === 0 && particles.length === 0) return;

  // 1. Subtle dramatic spotlight dim during skill peak
  let maxDim = 0;
  for (const fx of cinematics) {
    const p = 1 - fx.life / fx.maxLife;
    const env = p < 0.22 ? p / 0.22 : Math.max(0, 1 - (p - 0.22) / 0.78);
    maxDim = Math.max(maxDim, env * (fx.isMega ? 0.3 : 0.18));
  }
  if (maxDim > 0.01) {
    ctx.save();
    ctx.fillStyle = `rgba(2, 6, 23, ${maxDim.toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // 2. Render each elemental cinematic effect
  for (const fx of cinematics) {
    const p = Math.min(1, Math.max(0, 1 - fx.life / fx.maxLife));
    const sx = fx.casterX * tile;
    const sy = fx.casterY * tile;
    const tx = fx.targetX * tile;
    const ty = fx.targetY * tile;
    const radPx = fx.radius * tile;
    const [cPrimary, cMid, cCore] = getTypePalette(fx.attackType);

    ctx.save();

    // Stage A: Caster aura ring + Mega/Legendary resonance rune + upward energy pillar (0..0.48)
    if (p < 0.48) {
      const cp = p / 0.48;
      const alpha = Math.sin(cp * Math.PI);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = alpha * 0.9;
      ctx.strokeStyle = cMid;
      ctx.lineWidth = fx.isMega ? 3 : 2.5;
      ctx.beginPath();
      ctx.arc(sx, sy, tile * (0.28 + cp * 0.48), 0, Math.PI * 2);
      ctx.stroke();

      if (fx.isMega) {
        // Rotating Mega Crest hexagon at caster
        ctx.strokeStyle = cCore;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i <= 6; i++) {
          const a = cp * 2.2 + (Math.PI * 2 * i) / 6;
          const r = tile * (0.55 + cp * 0.28);
          const rx = sx + Math.cos(a) * r;
          const ry = sy + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.stroke();
      }

      // Vertical aura pillar
      ctx.fillStyle = cPrimary;
      ctx.globalAlpha = alpha * 0.42;
      ctx.fillRect(sx - 8, sy - tile * 1.7 * cp, 16, tile * 1.7 * cp);
      ctx.fillStyle = cCore;
      ctx.globalAlpha = alpha * 0.85;
      ctx.fillRect(sx - 2.5, sy - tile * 1.7 * cp, 5, tile * 1.7 * cp);
      ctx.restore();
    }

    // Stage B: Type-specific cinematic signature
    const impactAlpha = p < 0.14 ? p / 0.14 : Math.max(0, 1 - (p - 0.14) / 0.86);
    const waveR = radPx * (0.32 + p * 0.9);

    if (fx.attackType === 'fire') {
      // Volcanic meteor rain + blazing crown petals + twin inferno shockwaves
      const meteorCount = fx.isMega ? 5 : 3;
      for (let m = 0; m < meteorCount; m++) {
        const delay = m * 0.09;
        const mp = Math.min(1, Math.max(0, (p - delay) / 0.42));
        if (mp > 0 && mp < 1) {
          const ox = (seededRand(fx.seed + m * 31) - 0.5) * radPx * 1.0;
          const oy = (seededRand(fx.seed + m * 57) - 0.5) * radPx * 0.7;
          const endX = tx + ox;
          const endY = ty + oy;
          const startX = endX - tile * 2.1;
          const startY = endY - tile * 3.5;
          const curX = startX + (endX - startX) * mp;
          const curY = startY + (endY - startY) * mp;

          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.92;
          ctx.strokeStyle = cPrimary;
          ctx.lineWidth = 10;
          ctx.beginPath();
          ctx.moveTo(curX - 28, curY - 42);
          ctx.lineTo(curX, curY);
          ctx.stroke();

          ctx.strokeStyle = cCore;
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(curX - 18, curY - 27);
          ctx.lineTo(curX, curY);
          ctx.stroke();

          drawDiamond(ctx, curX, curY, 9, 9);
          ctx.fillStyle = cMid;
          drawDiamond(ctx, curX, curY, 6, 6);
          ctx.restore();
        }
      }

      // Ground scorch glow + 8 flame crown bursts
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = impactAlpha * 0.48;
      ctx.fillStyle = cPrimary;
      ctx.beginPath();
      ctx.arc(tx, ty, waveR, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = impactAlpha;
      ctx.strokeStyle = cMid;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(tx, ty, waveR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = cCore;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(tx, ty, waveR * 0.58, 0, Math.PI * 2);
      ctx.stroke();

      for (let f = 0; f < 8; f++) {
        const a = p * 1.4 + (Math.PI * 2 * f) / 8;
        const fxX = tx + Math.cos(a) * waveR * 0.92;
        const fxY = ty + Math.sin(a) * waveR * 0.92;
        ctx.fillStyle = f % 2 === 0 ? cMid : cCore;
        drawDiamond(ctx, fxX, fxY, 4.5, 7);
      }
      ctx.restore();
    } else if (fx.attackType === 'dragon') {
      // Twin helical Draco energy beams from caster + draco comet + cross claw tear
      if (p < 0.62) {
        const bp = Math.max(0, 1 - p / 0.62);
        const dx = tx - sx;
        const dy = ty - sy;
        const dist = Math.max(1, Math.hypot(dx, dy));
        const nx = -dy / dist;
        const ny = dx / dist;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = bp * 0.92;
        // Core beam
        ctx.strokeStyle = cPrimary;
        ctx.lineWidth = 14 * bp + 4;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(tx, ty);
        ctx.stroke();

        // Twin helical draco ribbons
        for (let strand = -1; strand <= 1; strand += 2) {
          ctx.strokeStyle = strand > 0 ? cMid : cCore;
          ctx.lineWidth = 3.5 * bp + 1.5;
          ctx.beginPath();
          const steps = 16;
          for (let s = 0; s <= steps; s++) {
            const t = s / steps;
            const wave = Math.sin(t * Math.PI * 4 - p * 22) * 14 * strand * Math.sin(t * Math.PI);
            const px = sx + dx * t + nx * wave;
            const py = sy + dy * t + ny * wave;
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = impactAlpha * 0.45;
      ctx.fillStyle = cPrimary;
      ctx.beginPath();
      ctx.arc(tx, ty, waveR, 0, Math.PI * 2);
      ctx.fill();

      // Draco X-Claw tear
      const clawLen = radPx * 1.1 * Math.min(1, p * 2.5);
      ctx.globalAlpha = impactAlpha;
      ctx.strokeStyle = cMid;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(tx - clawLen, ty - clawLen * 0.7);
      ctx.lineTo(tx + clawLen, ty + clawLen * 0.7);
      ctx.moveTo(tx + clawLen, ty - clawLen * 0.7);
      ctx.lineTo(tx - clawLen, ty + clawLen * 0.7);
      ctx.stroke();

      ctx.strokeStyle = cCore;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.strokeStyle = cCore;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(tx, ty, waveR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (fx.attackType === 'electric') {
      // Multi-branching sky thunderbolt + caster arc + ground electric tendrils
      const boltFade = Math.max(0, 1 - p * 1.35);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      if (boltFade > 0) {
        const flickerSeed = fx.seed + Math.floor(p * 18);
        ctx.globalAlpha = boltFade;
        // Main thunderbolt
        ctx.strokeStyle = cPrimary;
        ctx.lineWidth = 11;
        drawJaggedBolt(ctx, tx + 12, 0, tx, ty, 9, 18, flickerSeed);
        ctx.strokeStyle = cCore;
        ctx.lineWidth = 3.5;
        drawJaggedBolt(ctx, tx + 12, 0, tx, ty, 9, 13, flickerSeed);

        // Two side fork branches
        ctx.strokeStyle = cMid;
        ctx.lineWidth = 3.5;
        drawJaggedBolt(ctx, tx + 6, ty * 0.45, tx - radPx * 0.65, ty + 12, 5, 11, flickerSeed + 21);
        drawJaggedBolt(ctx, tx + 4, ty * 0.55, tx + radPx * 0.7, ty - 8, 5, 11, flickerSeed + 47);

        // Caster arc
        ctx.strokeStyle = cMid;
        ctx.lineWidth = 4.5;
        drawJaggedBolt(ctx, sx, sy, tx, ty, 7, 11, flickerSeed + 99);
      }

      // Ground static dome + 6 radial snaps
      ctx.globalAlpha = impactAlpha * 0.42;
      ctx.fillStyle = cMid;
      ctx.beginPath();
      ctx.arc(tx, ty, waveR, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = impactAlpha;
      ctx.strokeStyle = cPrimary;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(tx, ty, waveR, 0, Math.PI * 2);
      ctx.stroke();

      for (let b = 0; b < 6; b++) {
        const a = fx.seed + (Math.PI * 2 * b) / 6 + p * 2;
        ctx.strokeStyle = b % 2 === 0 ? cCore : cMid;
        ctx.lineWidth = 2;
        drawJaggedBolt(
          ctx,
          tx,
          ty,
          tx + Math.cos(a) * waveR * 1.05,
          ty + Math.sin(a) * waveR * 1.05,
          4,
          7,
          fx.seed + b * 17 + Math.floor(p * 12)
        );
      }
      ctx.restore();
    } else if (fx.attackType === 'water') {
      // Surging hydro jet from caster + rotating whirlpool vortex + crashing wave crests
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      if (p < 0.55) {
        const jp = 1 - p / 0.55;
        ctx.globalAlpha = jp * 0.85;
        ctx.strokeStyle = cPrimary;
        ctx.lineWidth = 16 * jp + 4;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.strokeStyle = cCore;
        ctx.lineWidth = 5 * jp + 2;
        ctx.stroke();
      }

      ctx.globalAlpha = impactAlpha * 0.4;
      ctx.fillStyle = cPrimary;
      ctx.beginPath();
      ctx.arc(tx, ty, waveR, 0, Math.PI * 2);
      ctx.fill();

      // Rotating whirlpool arcs
      ctx.globalAlpha = impactAlpha;
      for (let ring = 0; ring < 3; ring++) {
        const rr = waveR * (0.42 + ring * 0.28);
        const startA = p * (5.5 - ring) + ring * 1.3;
        ctx.strokeStyle = ring === 2 ? cMid : cCore;
        ctx.lineWidth = 4 - ring * 0.7;
        ctx.beginPath();
        ctx.arc(tx, ty, rr, startA, startA + Math.PI * 1.35);
        ctx.stroke();
      }

      // Erupting water geyser column
      if (p < 0.7) {
        const gp = Math.sin((p / 0.7) * Math.PI);
        const colH = radPx * 1.35 * gp;
        ctx.globalAlpha = gp * 0.65;
        ctx.fillStyle = cMid;
        ctx.fillRect(tx - 10, ty - colH, 20, colH);
        ctx.fillStyle = cCore;
        ctx.fillRect(tx - 4, ty - colH, 8, colH);
      }
      ctx.restore();
    } else if (fx.attackType === 'ice') {
      // Glacial frost mandala + 8 crystal ice spires + shatter wave
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = impactAlpha * 0.38;
      ctx.fillStyle = cPrimary;
      ctx.beginPath();
      ctx.arc(tx, ty, waveR, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = impactAlpha;
      ctx.strokeStyle = cMid;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(tx, ty, waveR, 0, Math.PI * 2);
      ctx.stroke();

      // Rotating 8-point glacial star & spires
      const spikes = 8;
      const rot = p * Math.PI * 0.75;
      for (let i = 0; i < spikes; i++) {
        const a = rot + (Math.PI * 2 * i) / spikes;
        const innerR = waveR * 0.2;
        const outerR = waveR * (i % 2 === 0 ? 1.15 : 0.85);
        const sx1 = tx + Math.cos(a) * innerR;
        const sy1 = ty + Math.sin(a) * innerR;
        const sx2 = tx + Math.cos(a) * outerR;
        const sy2 = ty + Math.sin(a) * outerR;
        ctx.strokeStyle = i % 2 === 0 ? cCore : cMid;
        ctx.lineWidth = i % 2 === 0 ? 3.5 : 2;
        ctx.beginPath();
        ctx.moveTo(sx1, sy1);
        ctx.lineTo(sx2, sy2);
        ctx.stroke();

        // Ice crystal diamond tips
        ctx.fillStyle = cCore;
        drawDiamond(ctx, sx2, sy2, 4, 4);
      }
      ctx.restore();
    } else if (fx.attackType === 'grass' || fx.attackType === 'bug') {
      // Luminous Solar / Petal Beam + spiraling blade/leaf vortex
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      if (p < 0.65) {
        const bp = 1 - p / 0.65;
        ctx.globalAlpha = bp * 0.92;
        ctx.strokeStyle = cPrimary;
        ctx.lineWidth = 22 * bp + 5;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(tx, ty);
        ctx.stroke();

        ctx.strokeStyle = cMid;
        ctx.lineWidth = 11 * bp + 3;
        ctx.stroke();

        ctx.strokeStyle = cCore;
        ctx.lineWidth = 4.5 * bp + 1.5;
        ctx.stroke();
      }

      ctx.globalAlpha = impactAlpha * 0.36;
      ctx.fillStyle = cPrimary;
      ctx.beginPath();
      ctx.arc(tx, ty, waveR, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = impactAlpha;
      ctx.strokeStyle = cMid;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(tx, ty, waveR, 0, Math.PI * 2);
      ctx.stroke();

      // Orbiting leaf/petal blades
      for (let i = 0; i < 8; i++) {
        const a = p * 5.2 + (Math.PI * 2 * i) / 8;
        const nx = tx + Math.cos(a) * waveR * 0.88;
        const ny = ty + Math.sin(a) * waveR * 0.88;
        ctx.fillStyle = i % 2 === 0 ? cCore : cMid;
        drawDiamond(ctx, nx, ny, 5, 3);
      }
      ctx.restore();
    } else if (fx.attackType === 'poison') {
      // Toxic bio-rings + erupting venom bubbles + corrosive splash aura
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = impactAlpha * 0.4;
      ctx.fillStyle = cPrimary;
      ctx.beginPath();
      ctx.arc(tx, ty, waveR, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = impactAlpha;
      ctx.strokeStyle = cMid;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(tx, ty, waveR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = cCore;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(tx, ty, waveR * 0.55, 0, Math.PI * 2);
      ctx.stroke();

      for (let b = 0; b < 7; b++) {
        const a = (Math.PI * 2 * b) / 7 + seededRand(fx.seed + b) * 0.5;
        const dist = waveR * (0.3 + seededRand(fx.seed + b * 9) * 0.65);
        const bx = tx + Math.cos(a) * dist;
        const by = ty + Math.sin(a) * dist - p * 18;
        const br = 4 + (b % 3) * 2.5;
        ctx.strokeStyle = cCore;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    } else if (fx.attackType === 'psychic' || fx.attackType === 'fairy') {
      // Cosmic prism ray + dual counter-rotating sacred star hexagrams + nebula rings
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      if (p < 0.55) {
        const bp = 1 - p / 0.55;
        ctx.globalAlpha = bp * 0.8;
        ctx.strokeStyle = cMid;
        ctx.lineWidth = 10 * bp + 3;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.strokeStyle = cCore;
        ctx.lineWidth = 3.5 * bp + 1;
        ctx.stroke();
      }

      ctx.globalAlpha = impactAlpha * 0.42;
      ctx.fillStyle = cPrimary;
      ctx.beginPath();
      ctx.arc(tx, ty, waveR, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = impactAlpha;
      for (let tri = 0; tri < 2; tri++) {
        const baseRot = (tri === 0 ? 1 : -1) * p * 3.0 + (tri * Math.PI) / 3;
        ctx.strokeStyle = tri === 0 ? cMid : cCore;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        for (let v = 0; v <= 3; v++) {
          const a = baseRot + (Math.PI * 2 * v) / 3;
          const vx = tx + Math.cos(a) * waveR * 0.94;
          const vy = ty + Math.sin(a) * waveR * 0.94;
          if (v === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.stroke();
      }

      // Inner 6-point star pulse
      ctx.strokeStyle = cCore;
      ctx.lineWidth = 2;
      drawStarPolygon(ctx, tx, ty, 6, waveR * 0.68, waveR * 0.28, -p * 2);
      ctx.stroke();

      ctx.strokeStyle = cPrimary;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(tx, ty, waveR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (fx.attackType === 'ghost' || fx.attackType === 'dark') {
      // Shadow void eclipse + converging phantom slashes + spectral shockwave
      ctx.save();
      ctx.globalAlpha = impactAlpha * 0.52;
      ctx.fillStyle = '#090514';
      ctx.beginPath();
      ctx.arc(tx, ty, waveR * 0.85, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = impactAlpha * 0.42;
      ctx.fillStyle = cPrimary;
      ctx.beginPath();
      ctx.arc(tx, ty, waveR, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = impactAlpha;
      ctx.strokeStyle = cMid;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(tx, ty, waveR, 0, Math.PI * 2);
      ctx.stroke();

      // 4 Shadow Claw / Phantom crescent arcs
      for (let c = 0; c < 4; c++) {
        const a = p * 2.4 + (Math.PI * 2 * c) / 4;
        ctx.strokeStyle = c % 2 === 0 ? cCore : cMid;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(tx, ty, waveR * 0.72, a - 0.35, a + 0.35);
        ctx.stroke();
      }
      ctx.restore();
    } else if (fx.attackType === 'rock' || fx.attackType === 'ground') {
      // Tectonic radial ground fissures + erupting stone pillars + seismic shockwaves
      ctx.save();
      ctx.globalAlpha = impactAlpha * 0.36;
      ctx.fillStyle = cPrimary;
      ctx.beginPath();
      ctx.arc(tx, ty, waveR, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = impactAlpha;
      // 6 Ground fissure lines
      for (let f = 0; f < 6; f++) {
        const a = fx.seed + (Math.PI * 2 * f) / 6;
        const ex = tx + Math.cos(a) * waveR * 1.08;
        const ey = ty + Math.sin(a) * waveR * 1.08;
        ctx.strokeStyle = '#1c1917';
        ctx.lineWidth = 5;
        drawJaggedBolt(ctx, tx, ty, ex, ey, 4, 6, fx.seed + f * 11);
        ctx.strokeStyle = cMid;
        ctx.lineWidth = 2.2;
        drawJaggedBolt(ctx, tx, ty, ex, ey, 4, 5, fx.seed + f * 11);
      }

      // Erupting rock chunks
      const lift = Math.sin(Math.min(1, p * 1.5) * Math.PI) * 14;
      for (let r = 0; r < 5; r++) {
        const a = (Math.PI * 2 * r) / 5 + 0.3;
        const rx = tx + Math.cos(a) * waveR * 0.55;
        const ry = ty + Math.sin(a) * waveR * 0.55 - lift;
        ctx.fillStyle = cPrimary;
        ctx.fillRect(rx - 5, ry - 6, 10, 12);
        ctx.fillStyle = cCore;
        ctx.fillRect(rx - 2, ry - 4, 4, 4);
      }

      ctx.strokeStyle = cMid;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(tx, ty, waveR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else {
      // Steel / Fighting / Flying / Normal: Triple Supersonic Anime Slashes + Sonic Boom Ring
      const slashLen = radPx * 1.25;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = impactAlpha;

      const slashAngles = [-0.65, 0.65, 0.05];
      slashAngles.forEach((ang, idx) => {
        const delay = idx * 0.07;
        if (p < delay) return;
        const sp = Math.min(1, (p - delay) * 3.0);
        ctx.save();
        ctx.translate(tx, ty);
        ctx.rotate(ang + (fx.seed % 0.4));
        ctx.strokeStyle = idx === 2 ? cMid : cPrimary;
        ctx.lineWidth = idx === 2 ? 9 : 7;
        ctx.beginPath();
        ctx.moveTo(-slashLen, 0);
        ctx.lineTo(-slashLen + slashLen * 2 * sp, 0);
        ctx.stroke();

        ctx.strokeStyle = cCore;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
      });

      // Twin sonic boom shockwave rings
      ctx.globalAlpha = impactAlpha * 0.32;
      ctx.fillStyle = cPrimary;
      ctx.beginPath();
      ctx.arc(tx, ty, waveR, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = impactAlpha;
      ctx.strokeStyle = cMid;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(tx, ty, waveR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = cCore;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(tx, ty, waveR * 0.68, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  // 3. Render shaped elemental particles
  for (const pt of particles) {
    const alpha = Math.max(0, pt.life / pt.maxLife);
    const px = Math.round(pt.x * tile);
    const py = Math.round(pt.y * tile);
    ctx.save();
    if (pt.glow) {
      ctx.globalCompositeOperation = 'lighter';
    }
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    ctx.strokeStyle = pt.color;

    if (pt.shape === 'diamond') {
      const r = pt.size * 0.65 * (0.5 + 0.5 * alpha);
      drawDiamond(ctx, px, py, r, r * 1.25);
    } else if (pt.shape === 'spark') {
      const len = pt.size * 1.15;
      const ang = Math.atan2(pt.vy, pt.vx);
      ctx.translate(px, py);
      ctx.rotate(ang);
      ctx.fillRect(-len, -1.5, len * 2, 3);
    } else if (pt.shape === 'ring') {
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(px, py, pt.size * (0.7 + (1 - alpha) * 0.8), 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillRect(
        Math.round(px - pt.size / 2),
        Math.round(py - pt.size / 2),
        pt.size,
        pt.size
      );
    }
    ctx.restore();
  }
}

export interface AttackImpactVfx {
  kind:
    | 'slash'
    | 'burst'
    | 'muzzle'
    | 'chain'
    | 'beam'
    | 'dash'
    | 'sky_bolt'
    | 'sky_drop'
    | 'nova';
  x: number;
  y: number;
  x2?: number;
  y2?: number;
  radius?: number;
  angle: number;
  attackType: PokemonType;
  isCrit?: boolean;
  life: number;
  maxLife: number;
  seed: number;
}

export function spawnAttackImpactParticles(
  x: number,
  y: number,
  attackType: PokemonType,
  isCrit: boolean
): SkillParticle[] {
  const palette = getTypePalette(attackType);
  const count = isCrit ? 12 : 6;
  const particles: SkillParticle[] = [];
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.7;
    const speed = (1.3 + Math.random() * 2.2) * (isCrit ? 1.4 : 1);
    const maxLife = 0.24 + Math.random() * 0.2;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 0.35,
      size: isCrit ? 3.5 + Math.floor(Math.random() * 3) : 2.5 + Math.floor(Math.random() * 2),
      color: isCrit && i % 3 === 0 ? '#fef08a' : palette[i % palette.length],
      life: maxLife,
      maxLife,
      gravity: attackType === 'rock' || attackType === 'ground' ? 3.4 : 0.65,
      drag: 2.2,
      shape: getParticleShapeForType(attackType, i),
      glow: isCrit || i % 2 === 0,
    });
  }
  return particles;
}

export function renderAttackProjectile(
  ctx: CanvasRenderingContext2D,
  proj: {
    x: number;
    y: number;
    angle: number;
    age: number;
    attackType: PokemonType;
    category: 'physical' | 'special';
    trail: Array<{ x: number; y: number }>;
  },
  tile: number
) {
  const [cPrimary, cMid, cCore] = getTypePalette(proj.attackType);
  const px = proj.x * tile;
  const py = proj.y * tile;

  ctx.save();

  // Smooth glowing ribbon + pixel trail
  if (proj.trail.length > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < proj.trail.length; i++) {
      const pt = proj.trail[i];
      const ratio = (i + 1) / (proj.trail.length + 1);
      ctx.globalAlpha = ratio * 0.65;
      ctx.fillStyle = i % 2 === 0 ? cPrimary : cMid;
      const sz = Math.max(2, Math.round(ratio * 7));
      ctx.fillRect(Math.round(pt.x * tile - sz / 2), Math.round(pt.y * tile - sz / 2), sz, sz);
    }
    ctx.restore();
  }

  ctx.globalAlpha = 1;
  ctx.translate(px, py);

  // Soft elemental halo behind projectile
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.32;
  ctx.fillStyle = cPrimary;
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const t = proj.attackType;

  if (t === 'fire') {
    ctx.rotate(proj.angle);
    ctx.fillStyle = cPrimary;
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.lineTo(-4, -6);
    ctx.lineTo(-8, 0);
    ctx.lineTo(-4, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = cMid;
    ctx.fillRect(-3, -3.5, 8, 7);
    ctx.fillStyle = cCore;
    ctx.fillRect(1, -2, 5, 4);
  } else if (t === 'electric') {
    ctx.rotate(proj.angle);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = cPrimary;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-11, -2);
    ctx.lineTo(-3, 3.5);
    ctx.lineTo(3, -3.5);
    ctx.lineTo(10, 1);
    ctx.stroke();
    ctx.strokeStyle = cCore;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.restore();
  } else if (t === 'water') {
    ctx.rotate(proj.angle);
    ctx.fillStyle = cPrimary;
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(-5, -6);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = cMid;
    ctx.fillRect(-2, -3, 6, 6);
    ctx.fillStyle = cCore;
    ctx.fillRect(0, -1.5, 5, 3);
  } else if (t === 'ice') {
    ctx.rotate(proj.age * 11);
    ctx.fillStyle = cPrimary;
    drawDiamond(ctx, 0, 0, 7, 7);
    ctx.fillStyle = cMid;
    ctx.fillRect(-8, -2, 16, 4);
    ctx.fillRect(-2, -8, 4, 16);
    ctx.fillStyle = cCore;
    ctx.fillRect(-2.5, -2.5, 5, 5);
  } else if (t === 'grass' || t === 'bug') {
    ctx.rotate(proj.angle + Math.sin(proj.age * 24) * 0.35);
    ctx.fillStyle = cPrimary;
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(0, -5.5);
    ctx.lineTo(-9, 0);
    ctx.lineTo(0, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = cMid;
    ctx.fillRect(-5, -1.5, 11, 3);
    ctx.fillStyle = cCore;
    ctx.fillRect(1, -1, 5, 2);
  } else if (t === 'psychic' || t === 'fairy') {
    ctx.rotate(proj.age * 9);
    ctx.fillStyle = cPrimary;
    drawStarPolygon(ctx, 0, 0, 4, 8, 3.2, 0);
    ctx.fill();
    ctx.fillStyle = cMid;
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = cCore;
    ctx.fillRect(-2, -2, 4, 4);
  } else if (t === 'ghost' || t === 'poison' || t === 'dark') {
    ctx.fillStyle = cPrimary;
    ctx.beginPath();
    ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = cMid;
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();
    const orbit = proj.age * 14;
    ctx.fillStyle = cCore;
    ctx.fillRect(Math.cos(orbit) * 7 - 1.5, Math.sin(orbit) * 7 - 1.5, 3, 3);
    ctx.fillRect(-Math.cos(orbit) * 7 - 1.5, -Math.sin(orbit) * 7 - 1.5, 3, 3);
  } else if (t === 'dragon') {
    ctx.rotate(proj.angle);
    ctx.fillStyle = cPrimary;
    ctx.beginPath();
    ctx.moveTo(11, 0);
    ctx.lineTo(-7, -6.5);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-7, 6.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = cMid;
    ctx.fillRect(-3, -2.5, 9, 5);
    ctx.fillStyle = cCore;
    ctx.fillRect(2, -1, 5, 2);
  } else if (t === 'rock' || t === 'ground') {
    ctx.rotate(proj.age * 10);
    ctx.fillStyle = cPrimary;
    ctx.fillRect(-6.5, -5.5, 13, 11);
    ctx.fillStyle = cMid;
    ctx.fillRect(-4.5, -6.5, 8, 8);
    ctx.fillStyle = cCore;
    ctx.fillRect(-2, -3, 3.5, 3.5);
  } else if (t === 'steel') {
    ctx.rotate(proj.age * 15);
    ctx.fillStyle = cPrimary;
    ctx.fillRect(-7, -2.5, 14, 5);
    ctx.fillRect(-2.5, -7, 5, 14);
    ctx.fillStyle = cMid;
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = cCore;
    ctx.fillRect(-2, -2, 4, 4);
  } else if (t === 'flying') {
    ctx.rotate(proj.angle);
    ctx.strokeStyle = cMid;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-1, 0, 8, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
    ctx.strokeStyle = cCore;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(2, 0, 6, -Math.PI * 0.4, Math.PI * 0.4);
    ctx.stroke();
  } else if (t === 'fighting') {
    ctx.rotate(proj.angle);
    ctx.fillStyle = cPrimary;
    ctx.beginPath();
    ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = cCore;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 8.5, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
  } else if (proj.category === 'physical') {
    ctx.rotate(proj.angle);
    ctx.strokeStyle = cPrimary;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(0, 0, 7.5, -Math.PI * 0.48, Math.PI * 0.48);
    ctx.stroke();
    ctx.strokeStyle = cCore;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(1.5, 0, 6.5, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();
  } else {
    // Normal Swift Star / Kinetic Orb
    ctx.rotate(proj.age * 10);
    ctx.fillStyle = cMid;
    drawStarPolygon(ctx, 0, 0, 5, 7.5, 3.2, 0);
    ctx.fill();
    ctx.fillStyle = cCore;
    ctx.fillRect(-2, -2, 4, 4);
  }

  ctx.restore();
}

export function renderAttackImpacts(
  ctx: CanvasRenderingContext2D,
  impacts: AttackImpactVfx[],
  tile: number
) {
  for (const fx of impacts) {
    const p = Math.min(1, Math.max(0, 1 - fx.life / fx.maxLife));
    const alpha = Math.max(0, 1 - p);
    const [cPrimary, cMid, cCore] = getTypePalette(fx.attackType);
    const px = fx.x * tile;
    const py = fx.y * tile;

    ctx.save();

    if (fx.kind === 'muzzle') {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = alpha * 0.9;
      ctx.translate(px, py);
      ctx.rotate(fx.angle);
      // Expanding muzzle ring + flare cone
      ctx.strokeStyle = cMid;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 5 + p * 9, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.stroke();
      ctx.fillStyle = cCore;
      ctx.beginPath();
      ctx.moveTo(10 * (1 - p * 0.4), 0);
      ctx.lineTo(-2, -5);
      ctx.lineTo(-2, 5);
      ctx.closePath();
      ctx.fill();
    } else if (fx.kind === 'chain' && fx.x2 !== undefined && fx.y2 !== undefined) {
      const tx = fx.x2 * tile;
      const ty = fx.y2 * tile;
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = cPrimary;
      ctx.lineWidth = 5.5;
      drawJaggedBolt(ctx, px, py, tx, ty, 6, 10, fx.seed);
      ctx.strokeStyle = cCore;
      ctx.lineWidth = 2.2;
      drawJaggedBolt(ctx, px, py, tx, ty, 6, 7, fx.seed);

      // Contact spark ring at target
      ctx.strokeStyle = cMid;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(tx, ty, 5 + p * 12, 0, Math.PI * 2);
      ctx.stroke();
    } else if (fx.kind === 'slash') {
      const rad = (fx.isCrit ? 24 : 18) * (0.72 + p * 0.42);
      const drawArcSlash = (ang: number, col: string) => {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(ang);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = alpha;
        // Curved outer crescent slash
        ctx.strokeStyle = col;
        ctx.lineWidth = fx.isCrit ? 6 : 4.5;
        ctx.beginPath();
        ctx.arc(0, 4, rad, -Math.PI * 0.78, -Math.PI * 0.22);
        ctx.stroke();

        // Sharp white inner edge
        ctx.strokeStyle = cCore;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 4, rad - 1, -Math.PI * 0.72, -Math.PI * 0.28);
        ctx.stroke();
        ctx.restore();
      };
      drawArcSlash(fx.angle + 0.55, fx.isCrit ? '#fbbf24' : cPrimary);
      if (fx.isCrit) {
        drawArcSlash(fx.angle - 0.75, cMid);
      }
      // Center impact flash ring
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = alpha * 0.75;
      ctx.strokeStyle = fx.isCrit ? '#fde047' : cMid;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, 6 + p * 12, 0, Math.PI * 2);
      ctx.stroke();
    } else if (fx.kind === 'beam' && fx.x2 !== undefined && fx.y2 !== undefined) {
      const tx = fx.x2 * tile;
      const ty = fx.y2 * tile;
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = alpha * 0.92;
      ctx.strokeStyle = cPrimary;
      ctx.lineWidth = 13 * alpha + 4;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(tx, ty);
      ctx.stroke();

      ctx.strokeStyle = cMid;
      ctx.lineWidth = 6.5 * alpha + 2.5;
      ctx.stroke();

      ctx.strokeStyle = cCore;
      ctx.lineWidth = 3 * alpha + 1.2;
      ctx.stroke();

      // Traveling energy pulse along beam
      const pulseX = px + (tx - px) * Math.min(1, p * 1.4);
      const pulseY = py + (ty - py) * Math.min(1, p * 1.4);
      ctx.fillStyle = cCore;
      ctx.beginPath();
      ctx.arc(pulseX, pulseY, 5 + (1 - p) * 4, 0, Math.PI * 2);
      ctx.fill();

      // Caster & Target impact rings
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = cMid;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(tx, ty, 9 + p * 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = cCore;
      ctx.beginPath();
      ctx.arc(px, py, 6 * alpha + 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (fx.kind === 'dash' && fx.x2 !== undefined && fx.y2 !== undefined) {
      const tx = fx.x2 * tile;
      const ty = fx.y2 * tile;
      const dx = tx - px;
      const dy = ty - py;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const nx = -dy / dist;
      const ny = dx / dist;

      ctx.globalCompositeOperation = 'lighter';
      // Speed streak lines from caster to target
      for (let s = -2; s <= 2; s++) {
        const offset = s * 5;
        ctx.globalAlpha = alpha * (s === 0 ? 0.95 : 0.5);
        ctx.strokeStyle = s === 0 ? cCore : cPrimary;
        ctx.lineWidth = s === 0 ? 4 : 2;
        ctx.beginPath();
        ctx.moveTo(px + nx * offset, py + ny * offset);
        ctx.lineTo(tx + nx * offset * 0.25, ty + ny * offset * 0.25);
        ctx.stroke();
      }

      // Afterimage dash node midway
      ctx.globalAlpha = alpha * 0.6;
      ctx.fillStyle = cMid;
      drawDiamond(ctx, px + dx * 0.45, py + dy * 0.45, 7, 7);

      // Impact crescent & shockwave at target
      const rad = (fx.isCrit ? 22 : 17) * (0.7 + p * 0.45);
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(fx.angle);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = fx.isCrit ? '#fbbf24' : cMid;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, rad, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.stroke();
      ctx.strokeStyle = cCore;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    } else if (fx.kind === 'sky_bolt') {
      const startX = px + (seededRand(fx.seed) - 0.5) * tile * 0.7;
      const startY = Math.max(0, py - tile * 3.3);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = cPrimary;
      ctx.lineWidth = 7.5 * alpha + 2.5;
      drawJaggedBolt(ctx, startX, startY, px, py, 7, 12, fx.seed);
      ctx.strokeStyle = cCore;
      ctx.lineWidth = 2.8;
      drawJaggedBolt(ctx, startX, startY, px, py, 7, 8, fx.seed);

      // Secondary fork
      ctx.strokeStyle = cMid;
      ctx.lineWidth = 2.5;
      drawJaggedBolt(
        ctx,
        (startX + px) * 0.5,
        (startY + py) * 0.5,
        px + (seededRand(fx.seed + 5) - 0.5) * tile * 1.1,
        py - 4,
        4,
        8,
        fx.seed + 31
      );

      // Twin ground discharge rings
      ctx.globalAlpha = alpha * 0.8;
      ctx.strokeStyle = cMid;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(px, py, 7 + p * 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = cCore;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(px, py, 4 + p * 10, 0, Math.PI * 2);
      ctx.stroke();
    } else if (fx.kind === 'sky_drop') {
      const dropP = Math.min(1, p / 0.42);
      const startX = px - tile * 1.2;
      const startY = py - tile * 2.8;
      const curX = startX + (px - startX) * dropP;
      const curY = startY + (py - startY) * dropP;

      // Ground target reticle before impact
      if (p < 0.55) {
        ctx.globalAlpha = Math.max(0, 1 - p / 0.55) * 0.7;
        ctx.strokeStyle = cMid;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, (fx.radius || 0.9) * tile * 0.55, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (p < 0.58) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.max(0, 1 - p / 0.58) * 0.95;
        ctx.strokeStyle = cPrimary;
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(curX - 20, curY - 32);
        ctx.lineTo(curX, curY);
        ctx.stroke();
        ctx.fillStyle = cMid;
        drawDiamond(ctx, curX, curY, 8, 8);
        ctx.fillStyle = cCore;
        drawDiamond(ctx, curX, curY, 4, 4);
        ctx.restore();
      }

      if (p >= 0.25) {
        const ringP = (p - 0.25) / 0.75;
        const rad = (fx.radius || 0.9) * tile * (0.28 + ringP * 0.9);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.max(0, 1 - ringP) * 0.85;
        ctx.strokeStyle = cPrimary;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = cCore;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(px, py, rad * 0.6, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (fx.kind === 'nova') {
      const baseR = Math.max(0.85, fx.radius || 1.1) * tile;
      const rad = baseR * (0.28 + p * 0.88);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = alpha * 0.34;
      ctx.fillStyle = cPrimary;
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = alpha * 0.95;
      ctx.strokeStyle = cMid;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = alpha * 0.8;
      ctx.strokeStyle = cCore;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, rad * 0.62, 0, Math.PI * 2);
      ctx.stroke();

      // 8 radial shock spikes
      for (let i = 0; i < 8; i++) {
        const a = fx.angle + (Math.PI * 2 * i) / 8;
        ctx.strokeStyle = i % 2 === 0 ? cCore : cMid;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px + Math.cos(a) * rad * 0.45, py + Math.sin(a) * rad * 0.45);
        ctx.lineTo(px + Math.cos(a) * rad * 1.05, py + Math.sin(a) * rad * 1.05);
        ctx.stroke();
      }
    } else {
      // 'burst' elemental hit flash + rotated 4-point star + expanding shockwave
      const rad = (fx.isCrit ? 22 : 15) * (0.4 + p * 0.85);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = alpha * 0.72;
      ctx.strokeStyle = fx.isCrit ? '#fde047' : cPrimary;
      ctx.lineWidth = fx.isCrit ? 4 : 2.8;
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = alpha * 0.95;
      ctx.fillStyle = fx.isCrit ? '#fef08a' : cCore;
      drawStarPolygon(ctx, px, py, 4, rad * 0.95, rad * 0.25, fx.angle + p * 1.2);
      ctx.fill();
    }

    ctx.restore();
  }
}
