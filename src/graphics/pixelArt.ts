import type { BuildingCatalogItem, VillaCharacter } from '../types/game';

const imageCache: Record<string, HTMLImageElement> = {};
const bufferCache: Record<string, HTMLCanvasElement> = {};

const BASE = import.meta.env.BASE_URL;
const POKEAPI_PLATINUM = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-iv/platinum';
const POKEAPI_ITEMS = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items';

// Sprites oficiales de Pokémon Platino (1.ª Generación - Kanto)
const KANTO_PLATINUM_SPRITES: Record<string, string> = {
  bulbasaur: `${POKEAPI_PLATINUM}/1.png`,
  charmander: `${POKEAPI_PLATINUM}/4.png`,
  squirtle: `${POKEAPI_PLATINUM}/7.png`,
  pikachu: `${POKEAPI_PLATINUM}/25.png`,
  snorlax: `${POKEAPI_PLATINUM}/143.png`,
};

// Sprites oficiales de objetos de Pokémon Platino
const PLATINUM_ITEM_SPRITES: Record<string, string> = {
  coin: `${POKEAPI_ITEMS}/amulet-coin.png`,
  pokeball_statue: `${POKEAPI_ITEMS}/poke-ball.png`,
  bulbasaur_garden: `${POKEAPI_ITEMS}/miracle-seed.png`,
  charmander_rock: `${POKEAPI_ITEMS}/charcoal.png`,
  squirtle_pond: `${POKEAPI_ITEMS}/mystic-water.png`,
  pikachu_meadow: `${POKEAPI_ITEMS}/oran-berry.png`,
  snorlax_path: `${POKEAPI_ITEMS}/leftovers.png`,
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
  outline = '#183048'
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
    if (edge > 0.91) return outline;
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
  const variant = isPath ? `ds_path_${(gx + gy) % 2}` : `ds_grass_${(gx * 7 + gy * 13) % 4}`;
  const tileSprite = getPixelBuffer(variant, 32, 16, (pctx) => {
    fillPixelDiamond(pctx, 16, 0, 16, 8, (dx, dy) => {
      const edgeDist = Math.abs(dx) / 16 + Math.abs(dy - 7.5) / 8;
      if (edgeDist > 0.93) return isPath ? '#b5945b' : '#439c52';
      if (isPath) {
        const hash = Math.abs(dx * 13 + dy * 7 + gx * 3) % 11;
        if (hash === 0) return '#c9a66b';
        if (hash === 1) return '#f5e8cc';
        return (gx + gy) % 2 === 0 ? '#e6ce9e' : '#dcc08c';
      } else {
        const shade = (gx * 7 + gy * 13) % 4;
        const base = shade === 0 ? '#63c773' : shade === 1 ? '#59bd69' : shade === 2 ? '#6ed17e' : '#52b361';
        const hash = Math.abs(dx * 17 + dy * 11 + gx * 5 + gy * 9) % 23;
        if (hash === 3) return '#429e50';
        if (hash === 7) return '#8ee89c';
        if (shade === 3 && dx === 0 && dy === 7) return '#fef08a';
        if (shade === 3 && dx === 1 && dy === 7) return '#f43f5e';
        return base;
      }
    });
  });

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(tileSprite, Math.round(x - w / 2), Math.round(y), w, h);
}

export function drawPineTree(ctx: CanvasRenderingContext2D, x: number, y: number) {
  const treeSprite = getPixelBuffer('ds_kanto_tree', 32, 40, (pctx) => {
    // Sombra en el suelo
    px(pctx, 8, 34, 16, 4, 'rgba(24, 48, 72, 0.28)');
    // Tronco detallado
    px(pctx, 12, 26, 8, 9, '#183048');
    px(pctx, 13, 26, 6, 8, '#784830');
    px(pctx, 13, 26, 2, 8, '#9c6244');

    // Copa frondosa estilo HGSS / Platino (3 niveles redondeados con luz y sombra)
    const tiers = [
      { cy: 22, rx: 13, ry: 7 },
      { cy: 15, rx: 11, ry: 6 },
      { cy: 8, rx: 8, ry: 5 },
    ];
    for (const t of tiers) {
      for (let dy = -t.ry; dy <= t.ry; dy++) {
        for (let dx = -t.rx; dx <= t.rx; dx++) {
          const d = (dx * dx) / (t.rx * t.rx) + (dy * dy) / (t.ry * t.ry);
          if (d <= 1.0) {
            let col = '#2e9458';
            if (d > 0.72) col = '#183828';
            else if (dx < -2 && dy < 1) col = '#56c47e';
            else if (dx > 3 || dy > 2) col = '#207342';
            px(pctx, 16 + dx, t.cy + dy, 1, 1, col);
          }
        }
      }
    }
  });

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(treeSprite, Math.round(x - 32), Math.round(y - 70), 64, 80);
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

  const local = getLocalSprite(`buildings/${item.id}.png`);
  if (local) {
    const footprintW = item.width * 64;
    const scale = footprintW / local.naturalWidth;
    const drawW = Math.round(local.naturalWidth * scale);
    const drawH = Math.round(local.naturalHeight * scale);
    ctx.drawImage(local, Math.round(cx - drawW / 2), Math.round(bottomY - drawH + 4), drawW, drawH);
    return;
  }

  if (item.id === 'pokemon_center') {
    const spr = getPixelBuffer('ds_kanto_pokecenter', 64, 64, (pctx) => {
      fillPixelDiamond(pctx, 32, 31, 31, 15, () => 'rgba(24, 48, 72, 0.25)');
      drawPixelIsoBox(pctx, 32, 60, 29, 14, 17, '#f8fafc', '#cbd5e1', '#e11d48');
      drawPixelIsoBox(pctx, 32, 60, 29, 14, 4, '#be123c', '#881337', '#e11d48');
      fillPixelDiamond(pctx, 32, 11, 26, 13, (dx, dy) => {
        const edge = Math.abs(dx) / 26 + Math.abs(dy - 12.5) / 13;
        if (edge > 0.89) return '#881337';
        return dx < -4 ? '#fb7185' : '#e11d48';
      });
      // Claraboya y cartel P.C.
      px(pctx, 25, 18, 14, 6, '#881337');
      px(pctx, 26, 19, 12, 4, '#ffffff');
      px(pctx, 28, 20, 8, 2, '#7dd3fc');
      // Puerta automática azul
      px(pctx, 15, 43, 8, 10, '#183048');
      px(pctx, 16, 44, 6, 8, '#38bdf8');
      px(pctx, 17, 45, 2, 6, '#e0f2fe');
      // Ventana lateral
      px(pctx, 41, 42, 9, 6, '#183048');
      px(pctx, 42, 43, 7, 4, '#38bdf8');
      // Emblema Poké Ball frontal
      px(pctx, 16, 33, 7, 7, '#183048');
      px(pctx, 17, 34, 5, 2, '#e11d48');
      px(pctx, 17, 37, 5, 2, '#ffffff');
    });
    ctx.drawImage(spr, cx - 64, bottomY - 122, 128, 128);
    return;
  }

  if (item.id === 'oak_lab') {
    const frame = Math.floor(timeMs / 250) % 2;
    const spr = getPixelBuffer(`ds_kanto_oak_lab_${frame}`, 64, 64, (pctx) => {
      fillPixelDiamond(pctx, 32, 31, 31, 15, () => 'rgba(24, 48, 72, 0.25)');
      drawPixelIsoBox(pctx, 32, 60, 29, 14, 17, '#fef3c7', '#fde68a', '#ea580c');
      for (let step = 0; step < 7; step++) {
        const hw = 28 - step * 3;
        const hh = 14 - Math.floor(step * 1.5);
        fillPixelDiamond(pctx, 32, 14 - step, hw, hh, (dx, dy) => {
          const edge = Math.abs(dx) / hw + Math.abs(dy - hh + 0.5) / hh;
          if (edge > 0.88) return '#7c2d12';
          return dx < 0 ? '#f97316' : '#c2410c';
        });
      }
      px(pctx, 15, 43, 8, 10, '#451a03');
      px(pctx, 16, 44, 6, 8, '#92400e');
      px(pctx, 41, 42, 8, 6, '#451a03');
      px(pctx, 42, 43, 6, 4, '#7dd3fc');
      // Molino de viento de Pueblo Paleta animado
      px(pctx, 36, 5, 2, 10, '#451a03');
      if (frame === 0) {
        px(pctx, 31, 6, 12, 2, '#ffffff');
        px(pctx, 36, 1, 2, 12, '#ffffff');
      } else {
        px(pctx, 32, 2, 2, 2, '#ffffff');
        px(pctx, 34, 4, 2, 2, '#ffffff');
        px(pctx, 38, 8, 2, 2, '#ffffff');
        px(pctx, 40, 10, 2, 2, '#ffffff');
        px(pctx, 40, 2, 2, 2, '#ffffff');
        px(pctx, 38, 4, 2, 2, '#ffffff');
        px(pctx, 34, 8, 2, 2, '#ffffff');
        px(pctx, 32, 10, 2, 2, '#ffffff');
      }
      px(pctx, 36, 6, 2, 2, '#ef4444');
    });
    ctx.drawImage(spr, cx - 64, bottomY - 122, 128, 128);
    return;
  }

  // Hábitats y decoraciones 1x1: parcela pixelada + sprite oficial de objeto de PokéAPI
  const baseTile = getPixelBuffer(`habitat_base_${item.id}`, 32, 32, (pctx) => {
    fillPixelDiamond(pctx, 16, 15, 16, 8, (dx, dy) => {
      const edge = Math.abs(dx) / 16 + Math.abs(dy - 7.5) / 8;
      if (edge > 0.9) return item.trimColor;
      return item.wallColor;
    });
  });
  ctx.drawImage(baseTile, cx - 32, bottomY - 62, 64, 64);

  const itemUrl = PLATINUM_ITEM_SPRITES[item.id] ?? PLATINUM_ITEM_SPRITES.pokeball_statue;
  const itemImg = loadSprite(`item:${item.id}`, itemUrl);
  if (itemImg) {
    ctx.drawImage(itemImg, cx - 18, bottomY - 46, 36, 36);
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
  px(ctx, pxX - 8, pxY + 6, 16, 4, 'rgba(24, 48, 72, 0.3)');

  const platinumUrl = KANTO_PLATINUM_SPRITES[char.id];
  const pokemonImg = platinumUrl ? loadSprite(`plat:${char.id}`, platinumUrl) : null;

  if (pokemonImg) {
    ctx.save();
    ctx.translate(pxX, pxY + 8 - stepFrame * 2);
    if (!facingLeft) ctx.scale(-1, 1);
    ctx.drawImage(pokemonImg, -28, -56, 56, 56);
    ctx.restore();
  } else {
    // Sprite pixel-art 16x24 de Enfermera Joy y Prof. Oak
    const npcSpr = getPixelBuffer(`kanto_npc_${char.id}_${stepFrame}`, 16, 24, (pctx) => {
      px(pctx, 4, 2, 8, 19, '#183048');
      px(pctx, 3, 4, 10, 13, '#183048');
      if (char.id === 'nurse_joy') {
        px(pctx, 5, 1, 6, 3, '#ffffff');
        px(pctx, 7, 2, 2, 1, '#ec4899');
        px(pctx, 4, 4, 8, 3, '#f472b6');
        px(pctx, 3, 6, 2, 4, '#f472b6');
        px(pctx, 11, 6, 2, 4, '#f472b6');
      } else {
        px(pctx, 4, 3, 8, 3, '#78716c'); // pelo castaño-gris Prof. Oak
      }
      px(pctx, 5, 6, 6, 5, '#fed7aa');
      px(pctx, 6, 8, 1, 2, '#183048');
      px(pctx, 9, 8, 1, 2, '#183048');
      if (char.id === 'nurse_joy') {
        px(pctx, 4, 11, 8, 7, '#fbcfe8');
        px(pctx, 6, 12, 4, 6, '#ffffff');
      } else {
        px(pctx, 4, 11, 8, 7, '#f8fafc'); // bata blanca Prof. Oak
        px(pctx, 7, 11, 2, 5, '#991b1b'); // polo rojo
      }
      px(pctx, 5, stepFrame === 0 ? 18 : 19, 2, stepFrame === 0 ? 3 : 2, '#1e293b');
      px(pctx, 9, stepFrame === 0 ? 19 : 18, 2, stepFrame === 0 ? 2 : 3, '#1e293b');
    });
    ctx.drawImage(npcSpr, pxX - 16, pxY - 38, 32, 48);
  }

  // Etiqueta estilo cuadro de texto Pokémon Platino
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'center';
  const textW = Math.ceil(ctx.measureText(char.name).width) + 10;
  const tagX = Math.round(pxX - textW / 2);
  const tagY = pxY - 52;
  ctx.fillStyle = '#183048';
  ctx.fillRect(tagX - 1, tagY - 1, textW + 2, 15);
  ctx.fillStyle = '#f8f8f0';
  ctx.fillRect(tagX, tagY, textW, 13);
  ctx.fillStyle = '#183048';
  ctx.fillText(char.name, pxX, tagY + 10);
}

export function drawPixelCoinBadge(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.imageSmoothingEnabled = false;
  const coinImg = loadSprite('item:amulet-coin', PLATINUM_ITEM_SPRITES.coin);
  if (coinImg) {
    ctx.drawImage(coinImg, Math.round(x - 16), Math.round(y - 16), 32, 32);
  }
}