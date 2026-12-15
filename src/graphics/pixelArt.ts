import type { BuildingCatalogItem, VillaCharacter } from '../types/game';

const imageCache: Record<string, HTMLImageElement> = {};
const bufferCache: Record<string, HTMLCanvasElement> = {};

const BASE = import.meta.env.BASE_URL;
const POKEAPI_PLATINUM = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-iv/platinum';
const POKEAPI_ITEMS = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items';

// Sprites oficiales de Pokémon Platino (4.ª Generación) en PokéAPI
const PLATINUM_SPRITE_URLS: Record<string, string> = {
  pikachu: `${POKEAPI_PLATINUM}/25.png`,
  squirtle: `${POKEAPI_PLATINUM}/7.png`,
  turtwig: `${POKEAPI_PLATINUM}/387.png`,
  chimchar: `${POKEAPI_PLATINUM}/390.png`,
  piplup: `${POKEAPI_PLATINUM}/393.png`,
  lucario: `${POKEAPI_PLATINUM}/448.png`,
};

// Iconos y objetos oficiales de PokéAPI para edificios/hábitats y recaudación
const ITEM_SPRITE_URLS: Record<string, string> = {
  coin: `${POKEAPI_ITEMS}/amulet-coin.png`,
  pokeball_statue: `${POKEAPI_ITEMS}/poke-ball.png`,
  pikachu_meadow: `${POKEAPI_ITEMS}/oran-berry.png`,
  squirtle_pond: `${POKEAPI_ITEMS}/mystic-water.png`,
  turtwig_garden: `${POKEAPI_ITEMS}/miracle-seed.png`,
  chimchar_crater: `${POKEAPI_ITEMS}/charcoal.png`,
  piplup_cove: `${POKEAPI_ITEMS}/splash-plate.png`,
  lucario_dojo: `${POKEAPI_ITEMS}/black-belt.png`,
};

function loadSprite(key: string, src: string): HTMLImageElement | null {
  if (!imageCache[key]) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = src;
    imageCache[key] = img;
  }
  const img = imageCache[key];
  return img.complete && img.naturalWidth > 0 ? img : null;
}

function getLocalSprite(relativePath: string): HTMLImageElement | null {
  return loadSprite(`local:${relativePath}`, `${BASE}sprites/${relativePath}`);
}

function getPixelBuffer(
  key: string,
  w: number,
  h: number,
  drawFn: (pctx: CanvasRenderingContext2D) => void
): HTMLCanvasElement {
  if (bufferCache[key]) return bufferCache[key];
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const pctx = c.getContext('2d')!;
  pctx.imageSmoothingEnabled = false;
  drawFn(pctx);
  bufferCache[key] = c;
  return c;
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

function fillPixelDiamond(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  halfW: number,
  halfH: number,
  colorFn: (dx: number, dy: number) => string | null
) {
  for (let py = 0; py < halfH * 2; py++) {
    const normY = py < halfH ? (py + 0.5) / halfH : (halfH * 2 - py - 0.5) / halfH;
    const spanX = Math.floor(halfW * normY);
    for (let pxOff = -spanX; pxOff < spanX; pxOff++) {
      const col = colorFn(pxOff, py);
      if (col) {
        ctx.fillStyle = col;
        ctx.fillRect(cx + pxOff, topY + py, 1, 1);
      }
    }
  }
}

function drawPixelIsoBox(
  pctx: CanvasRenderingContext2D,
  cx: number,
  bottomY: number,
  halfW: number,
  halfH: number,
  wallH: number,
  leftCol: string,
  rightCol: string,
  topCol: string,
  outline = '#181825'
) {
  const topY = bottomY - halfH * 2;
  const midY = bottomY - halfH;

  for (let i = 0; i <= halfW; i++) {
    const dy = Math.round((i / halfW) * halfH);
    const xPos = cx - halfW + i;
    const yTop = midY + dy - wallH;
    px(pctx, xPos, yTop, 1, wallH + 1, i === 0 || i === halfW ? outline : leftCol);
    px(pctx, xPos, yTop, 1, 1, outline);
    px(pctx, xPos, yTop + wallH, 1, 1, outline);
  }

  for (let i = 0; i <= halfW; i++) {
    const dy = Math.round((i / halfW) * halfH);
    const xPos = cx + i;
    const yTop = bottomY - dy - wallH;
    px(pctx, xPos, yTop, 1, wallH + 1, i === 0 || i === halfW ? outline : rightCol);
    px(pctx, xPos, yTop, 1, 1, outline);
    px(pctx, xPos, yTop + wallH, 1, 1, outline);
  }

  fillPixelDiamond(pctx, cx, topY - wallH, halfW, halfH, (dx, dy) => {
    const edge = Math.abs(dx) / halfW + Math.abs(dy - halfH + 0.5) / halfH;
    if (edge > 0.9) return outline;
    return topCol;
  });
}

export function drawIsoTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  gx: number,
  gy: number,
  isPath: boolean
) {
  const variant = isPath ? `sinnoh_path_${(gx + gy) % 2}` : `sinnoh_grass_${(gx * 7 + gy * 13) % 4}`;
  const tileSprite = getPixelBuffer(variant, 32, 16, (pctx) => {
    fillPixelDiamond(pctx, 16, 0, 16, 8, (dx, dy) => {
      const edgeDist = Math.abs(dx) / 16 + Math.abs(dy - 7.5) / 8;
      if (edgeDist > 0.92) return isPath ? '#a88754' : '#388547';
      if (isPath) {
        const hash = Math.abs(dx * 13 + dy * 7 + gx * 3) % 11;
        if (hash === 0) return '#bfa06a';
        if (hash === 1) return '#f2e4c6';
        return (gx + gy) % 2 === 0 ? '#dfc594' : '#d5b884';
      } else {
        // Paleta exacta de hierba de Sinnoh (Pokémon Platino)
        const shade = (gx * 7 + gy * 13) % 4;
        const base = shade === 0 ? '#58b868' : shade === 1 ? '#50ae60' : shade === 2 ? '#62c272' : '#4ba45a';
        const hash = Math.abs(dx * 17 + dy * 11 + gx * 5 + gy * 9) % 23;
        if (hash === 3) return '#398a47';
        if (hash === 7) return '#84e094';
        if (shade === 3 && dx === 0 && dy === 7) return '#fef08a';
        if (shade === 3 && dx === 1 && dy === 7) return '#ef4444';
        return base;
      }
    });
  });

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(tileSprite, Math.round(x - w / 2), Math.round(y), w, h);
}

export function drawPineTree(ctx: CanvasRenderingContext2D, x: number, y: number) {
  const local = getLocalSprite('env/tree.png');
  ctx.imageSmoothingEnabled = false;
  if (local) {
    const targetW = 56;
    const scale = targetW / local.naturalWidth;
    ctx.drawImage(local, Math.round(x - targetW / 2), Math.round(y - local.naturalHeight * scale + 10), targetW, Math.round(local.naturalHeight * scale));
    return;
  }

  // Árbol pixel-art paleta Sinnoh (Pokémon Platino)
  const treeSprite = getPixelBuffer('sinnoh_tree_v1', 24, 32, (pctx) => {
    px(pctx, 6, 27, 12, 3, 'rgba(15, 45, 25, 0.35)');
    px(pctx, 9, 21, 6, 7, '#181825');
    px(pctx, 10, 21, 4, 6, '#6d4c3d');
    px(pctx, 10, 21, 2, 6, '#8c624f');

    const tiers = [
      { topY: 13, h: 9, maxHalfW: 10 },
      { topY: 7, h: 8, maxHalfW: 8 },
      { topY: 1, h: 7, maxHalfW: 5 },
    ];
    for (const t of tiers) {
      for (let row = 0; row < t.h; row++) {
        const hw = Math.max(1, Math.round(((row + 1) / t.h) * t.maxHalfW));
        const yy = t.topY + row;
        px(pctx, 12 - hw - 1, yy, (hw + 1) * 2, 1, '#163824');
        px(pctx, 12 - hw, yy, hw * 2, 1, '#2b8a54');
        if (hw > 1) px(pctx, 12 - hw, yy, Math.max(1, hw - 1), 1, '#4db876');
        px(pctx, 12 + Math.floor(hw / 2), yy, Math.ceil(hw / 2), 1, '#1f6940');
      }
      px(pctx, 12 - t.maxHalfW, t.topY + t.h, t.maxHalfW * 2, 1, '#163824');
    }
  });
  ctx.drawImage(treeSprite, Math.round(x - 24), Math.round(y - 54), 48, 64);
}

export function drawDetailedBuilding(
  ctx: CanvasRenderingContext2D,
  item: BuildingCatalogItem,
  top: { x: number; y: number },
  _right: { x: number; y: number },
  bottom: { x: number; y: number },
  _left: { x: number; y: number },
  timeMs: number
) {
  const cx = Math.round((top.x + bottom.x) / 2);
  const bottomY = Math.round(bottom.y);
  ctx.imageSmoothingEnabled = false;

  // 1. Si existe un PNG personalizado en public/sprites/buildings/<id>.png, lo usa primero
  const local = getLocalSprite(`buildings/${item.id}.png`);
  if (local) {
    const footprintW = item.width * 64;
    const scale = footprintW / local.naturalWidth;
    const drawW = Math.round(local.naturalWidth * scale);
    const drawH = Math.round(local.naturalHeight * scale);
    ctx.drawImage(local, Math.round(cx - drawW / 2), Math.round(bottomY - drawH + 4), drawW, drawH);
    return;
  }

  // 2. Edificios principales estilo Sinnoh (Pokémon Platino)
  if (item.id === 'pokemon_center') {
    const spr = getPixelBuffer('sinnoh_pokecenter', 64, 64, (pctx) => {
      fillPixelDiamond(pctx, 32, 31, 31, 15, () => 'rgba(15, 45, 25, 0.32)');
      drawPixelIsoBox(pctx, 32, 60, 29, 14, 16, '#f8fafc', '#cbd5e1', '#e11d48');
      drawPixelIsoBox(pctx, 32, 60, 29, 14, 4, '#be123c', '#881337', '#e11d48');
      fillPixelDiamond(pctx, 32, 12, 25, 12, (dx, dy) => {
        const edge = Math.abs(dx) / 25 + Math.abs(dy - 11.5) / 12;
        if (edge > 0.88) return '#881337';
        return dx < -4 ? '#fb7185' : '#e11d48';
      });
      px(pctx, 25, 19, 14, 6, '#881337');
      px(pctx, 26, 20, 12, 4, '#ffffff');
      px(pctx, 28, 21, 8, 2, '#7dd3fc');
      px(pctx, 15, 43, 8, 10, '#181825');
      px(pctx, 16, 44, 6, 8, '#38bdf8');
      px(pctx, 41, 42, 9, 6, '#181825');
      px(pctx, 42, 43, 7, 4, '#38bdf8');
      px(pctx, 16, 33, 7, 7, '#181825');
      px(pctx, 17, 34, 5, 2, '#e11d48');
      px(pctx, 17, 37, 5, 2, '#ffffff');
    });
    ctx.drawImage(spr, cx - 64, bottomY - 122, 128, 128);
    return;
  }

  if (item.id === 'oak_lab') {
    const frame = Math.floor(timeMs / 250) % 2;
    const spr = getPixelBuffer(`sinnoh_rowan_lab_${frame}`, 64, 64, (pctx) => {
      fillPixelDiamond(pctx, 32, 31, 31, 15, () => 'rgba(15, 45, 25, 0.32)');
      drawPixelIsoBox(pctx, 32, 60, 29, 14, 16, '#f1f5f9', '#cbd5e1', '#2563eb');
      for (let step = 0; step < 7; step++) {
        const hw = 28 - step * 3;
        const hh = 14 - Math.floor(step * 1.5);
        fillPixelDiamond(pctx, 32, 15 - step, hw, hh, (dx, dy) => {
          const edge = Math.abs(dx) / hw + Math.abs(dy - hh + 0.5) / hh;
          if (edge > 0.88) return '#1e3a8a';
          return dx < 0 ? '#3b82f6' : '#1d4ed8';
        });
      }
      px(pctx, 15, 43, 8, 10, '#1e293b');
      px(pctx, 16, 44, 6, 8, '#64748b');
      px(pctx, 41, 42, 8, 6, '#1e293b');
      px(pctx, 42, 43, 6, 4, '#7dd3fc');
      px(pctx, 36, 6, 2, 10, '#334155');
      if (frame === 0) {
        px(pctx, 31, 7, 12, 2, '#ffffff');
        px(pctx, 36, 2, 2, 12, '#ffffff');
      } else {
        px(pctx, 32, 3, 2, 2, '#ffffff');
        px(pctx, 34, 5, 2, 2, '#ffffff');
        px(pctx, 38, 9, 2, 2, '#ffffff');
        px(pctx, 40, 11, 2, 2, '#ffffff');
        px(pctx, 40, 3, 2, 2, '#ffffff');
        px(pctx, 38, 5, 2, 2, '#ffffff');
        px(pctx, 34, 9, 2, 2, '#ffffff');
        px(pctx, 32, 11, 2, 2, '#ffffff');
      }
      px(pctx, 36, 7, 2, 2, '#facc15');
    });
    ctx.drawImage(spr, cx - 64, bottomY - 122, 128, 128);
    return;
  }

  // 3. Hábitats y decoraciones 1x1: base pixelada + sprite oficial de objeto de PokéAPI encima
  const baseTile = getPixelBuffer(`habitat_base_${item.id}`, 32, 32, (pctx) => {
    fillPixelDiamond(pctx, 16, 15, 16, 8, (dx, dy) => {
      const edge = Math.abs(dx) / 16 + Math.abs(dy - 7.5) / 8;
      if (edge > 0.9) return item.trimColor;
      return item.wallColor;
    });
  });
  ctx.drawImage(baseTile, cx - 32, bottomY - 62, 64, 64);

  const itemUrl = ITEM_SPRITE_URLS[item.id];
  if (itemUrl) {
    const itemImg = loadSprite(`item:${item.id}`, itemUrl);
    if (itemImg) {
      ctx.drawImage(itemImg, cx - 18, bottomY - 46, 36, 36);
    }
  }
}

export function drawCharacterSprite(
  ctx: CanvasRenderingContext2D,
  char: VillaCharacter,
  pos: { x: number; y: number },
  timeMs: number
) {
  const pxX = Math.round(pos.x);
  const pxY = Math.round(pos.y);
  const stepFrame = Math.floor(timeMs / 180) % 2;
  const facingLeft = char.targetX < char.x;

  ctx.imageSmoothingEnabled = false;
  px(ctx, pxX - 8, pxY + 6, 16, 4, 'rgba(0,0,0,0.32)');

  const platinumUrl = PLATINUM_SPRITE_URLS[char.id];
  const pokemonImg = platinumUrl ? loadSprite(`plat:${char.id}`, platinumUrl) : null;

  if (pokemonImg) {
    ctx.save();
    ctx.translate(pxX, pxY + 8 - stepFrame * 2);
    if (!facingLeft) ctx.scale(-1, 1);
    ctx.drawImage(pokemonImg, -28, -56, 56, 56);
    ctx.restore();
  } else {
    // Sprite pixel-art 16x24 de personajes de Sinnoh (Enfermera Joy / Prof. Serbal)
    const npcSpr = getPixelBuffer(`sinnoh_npc_${char.id}_${stepFrame}`, 16, 24, (pctx) => {
      px(pctx, 4, 2, 8, 19, '#181825');
      px(pctx, 3, 4, 10, 13, '#181825');
      if (char.id === 'nurse_joy') {
        px(pctx, 5, 1, 6, 3, '#ffffff');
        px(pctx, 7, 2, 2, 1, '#ec4899');
        px(pctx, 4, 4, 8, 3, '#f472b6');
        px(pctx, 3, 6, 2, 4, '#f472b6');
        px(pctx, 11, 6, 2, 4, '#f472b6');
      } else {
        px(pctx, 4, 3, 8, 3, '#cbd5e1'); // pelo blanco Prof. Serbal
      }
      px(pctx, 5, 6, 6, 5, '#fed7aa');
      px(pctx, 6, 8, 1, 2, '#181825');
      px(pctx, 9, 8, 1, 2, '#181825');
      if (char.id === 'nurse_joy') {
        px(pctx, 4, 11, 8, 7, '#fbcfe8');
        px(pctx, 6, 12, 4, 6, '#ffffff');
      } else {
        px(pctx, 4, 11, 8, 7, '#1e3a8a'); // abrigo azul Prof. Serbal
        px(pctx, 6, 11, 4, 6, '#f8fafc');
      }
      px(pctx, 5, stepFrame === 0 ? 18 : 19, 2, stepFrame === 0 ? 3 : 2, '#1e293b');
      px(pctx, 9, stepFrame === 0 ? 19 : 18, 2, stepFrame === 0 ? 2 : 3, '#1e293b');
    });
    ctx.drawImage(npcSpr, pxX - 16, pxY - 38, 32, 48);
  }

  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'center';
  const textW = Math.ceil(ctx.measureText(char.name).width) + 8;
  const tagX = Math.round(pxX - textW / 2);
  const tagY = pxY - 50;
  px(ctx, tagX - 1, tagY - 1, textW + 2, 14, '#181825');
  px(ctx, tagX, tagY, textW, 12, '#334155');
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(char.name, pxX, tagY + 9);
}

export function drawPixelCoinBadge(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.imageSmoothingEnabled = false;
  // Carga automáticamente la Moneda Amuleto oficial de PokéAPI
  const coinImg = loadSprite('item:amulet-coin', ITEM_SPRITE_URLS.coin);
  if (coinImg) {
    ctx.drawImage(coinImg, Math.round(x - 16), Math.round(y - 16), 32, 32);
  }
}