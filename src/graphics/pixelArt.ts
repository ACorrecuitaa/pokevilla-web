import type { BuildingCatalogItem, VillaCharacter } from '../types/game';

const spriteCache: Record<string, HTMLImageElement> = {};
const bufferCache: Record<string, HTMLCanvasElement> = {};

const POKEMON_SPRITE_URLS: Record<string, string> = {
  pikachu: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/25.png',
  squirtle: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/7.png',
};

function getPokemonSprite(id: string): HTMLImageElement | null {
  const url = POKEMON_SPRITE_URLS[id];
  if (!url) return null;
  if (!spriteCache[id]) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = url;
    spriteCache[id] = img;
  }
  const img = spriteCache[id];
  return img.complete && img.naturalWidth > 0 ? img : null;
}

// Helper para crear un sprite pixel-art en baja resolución (píxeles reales sin suavizado)
function getPixelBuffer(
  key: string,
  w: number,
  h: number,
  drawFn: (pctx: CanvasRenderingContext2D, w: number, h: number) => void
): HTMLCanvasElement {
  if (bufferCache[key]) return bufferCache[key];
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const pctx = c.getContext('2d')!;
  pctx.imageSmoothingEnabled = false;
  drawFn(pctx, w, h);
  bufferCache[key] = c;
  return c;
}

// Dibuja un rectángulo de píxeles enteros
function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

// Dibuja un rombo isométrico pixel a pixel (sin antialiasing vectorial)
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
  const variant = isPath ? `path_${(gx + gy) % 2}` : `grass_${(gx * 7 + gy * 13) % 4}`;
  const tileSprite = getPixelBuffer(variant, 32, 16, (pctx) => {
    fillPixelDiamond(pctx, 16, 0, 16, 8, (dx, dy) => {
      // Borde pixelado sutil
      const edgeDist = Math.abs(dx) / 16 + Math.abs(dy - 7.5) / 8;
      if (edgeDist > 0.92) {
        return isPath ? '#b89658' : '#3d8e41';
      }
      if (isPath) {
        const hash = Math.abs(dx * 13 + dy * 7 + gx * 3) % 11;
        if (hash === 0) return '#c9a66b';
        if (hash === 1) return '#f3e3c3';
        return (gx + gy) % 2 === 0 ? '#e5cb99' : '#dec089';
      } else {
        const shade = (gx * 7 + gy * 13) % 4;
        const base = shade === 0 ? '#5ec269' : shade === 1 ? '#55b860' : shade === 2 ? '#68cc73' : '#4fae59';
        const hash = Math.abs(dx * 17 + dy * 11 + gx * 5 + gy * 9) % 23;
        if (hash === 3) return '#3f9948'; // brizna oscura
        if (hash === 7) return '#86efac'; // brillo de hierba
        if (shade === 3 && dx === 0 && dy === 7) return '#fef08a'; // flor pixelada
        if (shade === 3 && dx === 1 && dy === 7) return '#f97316';
        return base;
      }
    });
  });

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(tileSprite, Math.round(x - w / 2), Math.round(y), w, h);
}

export function drawPineTree(ctx: CanvasRenderingContext2D, x: number, y: number) {
  const treeSprite = getPixelBuffer('pokemon_pine_v1', 24, 32, (pctx) => {
    // Sombra pixelada en la base
    px(pctx, 6, 27, 12, 3, 'rgba(15, 45, 25, 0.35)');
    px(pctx, 8, 26, 8, 5, 'rgba(15, 45, 25, 0.35)');

    // Tronco con contorno negro pixel-art
    px(pctx, 9, 21, 6, 7, '#181825');
    px(pctx, 10, 21, 4, 6, '#78350f');
    px(pctx, 10, 21, 2, 6, '#92400e');

    // 3 niveles de copa clásica estilo Pokémon Rubí/Zafiro (contorno #14361d)
    const tiers = [
      { topY: 13, h: 9, maxHalfW: 10 },
      { topY: 7, h: 8, maxHalfW: 8 },
      { topY: 1, h: 7, maxHalfW: 5 },
    ];

    for (const t of tiers) {
      for (let row = 0; row < t.h; row++) {
        const hw = Math.max(1, Math.round(((row + 1) / t.h) * t.maxHalfW));
        const yy = t.topY + row;
        // Contorno exterior
        px(pctx, 12 - hw - 1, yy, (hw + 1) * 2, 1, '#14361d');
        // Relleno verde medio
        px(pctx, 12 - hw, yy, hw * 2, 1, '#16a34a');
        // Luz izquierda estilo 16-bit
        if (hw > 1) {
          px(pctx, 12 - hw, yy, Math.max(1, hw - 1), 1, '#4ade80');
        }
        // Sombra derecha
        px(pctx, 12 + Math.floor(hw / 2), yy, Math.ceil(hw / 2), 1, '#15803d');
      }
      // Borde inferior del nivel
      px(pctx, 12 - t.maxHalfW, t.topY + t.h, t.maxHalfW * 2, 1, '#14361d');
    }
  });

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(treeSprite, Math.round(x - 24), Math.round(y - 54), 48, 64);
}

// Helper para dibujar caras isométricas 100% pixeladas (sin bordes diagonales borrosos)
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

  // Cara izquierda (de cx - halfW a cx)
  for (let i = 0; i <= halfW; i++) {
    const dy = Math.round((i / halfW) * halfH);
    const xPos = cx - halfW + i;
    const yTop = midY + dy - wallH;
    px(pctx, xPos, yTop, 1, wallH + 1, i === 0 || i === halfW ? outline : leftCol);
    px(pctx, xPos, yTop, 1, 1, outline);
    px(pctx, xPos, yTop + wallH, 1, 1, outline);
  }

  // Cara derecha (de cx a cx + halfW)
  for (let i = 0; i <= halfW; i++) {
    const dy = Math.round((i / halfW) * halfH);
    const xPos = cx + i;
    const yTop = bottomY - dy - wallH;
    px(pctx, xPos, yTop, 1, wallH + 1, i === 0 || i === halfW ? outline : rightCol);
    px(pctx, xPos, yTop, 1, 1, outline);
    px(pctx, xPos, yTop + wallH, 1, 1, outline);
  }

  // Techo isométrico
  fillPixelDiamond(pctx, cx, topY - wallH, halfW, halfH, (dx, dy) => {
    const edge = Math.abs(dx) / halfW + Math.abs(dy - halfH + 0.5) / halfH;
    if (edge > 0.9) return outline;
    return topCol;
  });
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

  if (item.id === 'pokemon_center') {
    const spr = getPixelBuffer('bld_pokemon_center', 64, 64, (pctx) => {
      // Sombra base
      fillPixelDiamond(pctx, 32, 31, 31, 15, () => 'rgba(15, 45, 25, 0.32)');
      // Cuerpo principal blanco y rojo (2x2 casillas => halfW=30, halfH=15)
      drawPixelIsoBox(pctx, 32, 60, 29, 14, 16, '#f8fafc', '#cbd5e1', '#ef4444');
      // Zócalo rojo inferior
      drawPixelIsoBox(pctx, 32, 60, 29, 14, 4, '#dc2626', '#991b1b', '#ef4444');

      // Cúpula roja del techo (escalonada en píxeles)
      fillPixelDiamond(pctx, 32, 12, 25, 12, (dx, dy) => {
        const edge = Math.abs(dx) / 25 + Math.abs(dy - 11.5) / 12;
        if (edge > 0.88) return '#7f1d1d';
        if (dx < -4) return '#f87171'; // brillo
        return '#ef4444';
      });
      // Claraboya blanca superior
      px(pctx, 25, 19, 14, 6, '#7f1d1d');
      px(pctx, 26, 20, 12, 4, '#ffffff');
      px(pctx, 28, 21, 8, 2, '#bae6fd');

      // Puerta automática cristal azul (fachada izquierda)
      px(pctx, 15, 43, 8, 10, '#181825');
      px(pctx, 16, 44, 6, 8, '#38bdf8');
      px(pctx, 17, 45, 2, 6, '#bae6fd');

      // Ventana lateral derecha
      px(pctx, 41, 42, 9, 6, '#181825');
      px(pctx, 42, 43, 7, 4, '#38bdf8');
      px(pctx, 43, 44, 3, 2, '#e0f2fe');

      // Emblema Poké Ball pixelado sobre la puerta
      px(pctx, 16, 33, 7, 7, '#181825');
      px(pctx, 17, 34, 5, 2, '#ef4444');
      px(pctx, 17, 37, 5, 2, '#ffffff');
      px(pctx, 19, 36, 1, 1, '#ffffff');
    });

    ctx.drawImage(spr, cx - 64, bottomY - 122, 128, 128);
    return;
  }

  if (item.id === 'oak_lab') {
    const frame = Math.floor(timeMs / 250) % 2;
    const spr = getPixelBuffer(`bld_oak_lab_${frame}`, 64, 64, (pctx) => {
      fillPixelDiamond(pctx, 32, 31, 31, 15, () => 'rgba(15, 45, 25, 0.32)');
      // Paredes crema y madera
      drawPixelIsoBox(pctx, 32, 60, 29, 14, 16, '#fef3c7', '#fde68a', '#ea580c');

      // Tejado a dos aguas escalonado terracota
      for (let step = 0; step < 7; step++) {
        const hw = 28 - step * 3;
        const hh = 14 - Math.floor(step * 1.5);
        fillPixelDiamond(pctx, 32, 15 - step, hw, hh, (dx, dy) => {
          const edge = Math.abs(dx) / hw + Math.abs(dy - hh + 0.5) / hh;
          if (edge > 0.88) return '#7c2d12';
          return dx < 0 ? '#f97316' : '#c2410c';
        });
      }

      // Puerta doble de madera y ventanas
      px(pctx, 15, 43, 8, 10, '#451a03');
      px(pctx, 16, 44, 6, 8, '#92400e');
      px(pctx, 41, 42, 8, 6, '#451a03');
      px(pctx, 42, 43, 6, 4, '#7dd3fc');

      // Mástil y aspas pixeladas del molino de Pueblo Paleta
      px(pctx, 36, 6, 2, 10, '#451a03');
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
      px(pctx, 36, 7, 2, 2, '#ef4444');
    });

    ctx.drawImage(spr, cx - 64, bottomY - 122, 128, 128);
    return;
  }

  if (item.id === 'pikachu_meadow') {
    const spr = getPixelBuffer('bld_pikachu_meadow', 32, 32, (pctx) => {
      fillPixelDiamond(pctx, 16, 15, 16, 8, (dx, dy) => {
        const edge = Math.abs(dx) / 16 + Math.abs(dy - 7.5) / 8;
        if (edge > 0.9) return '#15803d';
        return '#4ade80';
      });
      // Matas de hierba alta Pokémon
      const tufts = [
        [10, 18], [15, 16], [20, 19], [13, 22], [18, 23],
      ];
      for (const [tx, ty] of tufts) {
        px(pctx, tx, ty, 3, 4, '#15803d');
        px(pctx, tx + 1, ty - 1, 1, 4, '#22c55e');
      }
      // Arbusto con bayas Aranja y Zidra
      px(pctx, 12, 13, 7, 5, '#14532d');
      px(pctx, 13, 14, 5, 3, '#16a34a');
      px(pctx, 14, 14, 1, 1, '#38bdf8');
      px(pctx, 16, 15, 1, 1, '#facc15');
      // Postes de valla pixelados
      px(pctx, 15, 11, 2, 5, '#78350f');
      px(pctx, 2, 18, 2, 5, '#78350f');
      px(pctx, 28, 18, 2, 5, '#78350f');
      px(pctx, 15, 25, 2, 5, '#78350f');
    });

    ctx.drawImage(spr, cx - 32, bottomY - 62, 64, 64);
    return;
  }

  if (item.id === 'squirtle_pond') {
    const frame = Math.floor(timeMs / 400) % 2;
    const spr = getPixelBuffer(`bld_squirtle_pond_${frame}`, 32, 32, (pctx) => {
      // Orilla de arena pixelada
      fillPixelDiamond(pctx, 16, 15, 16, 8, (dx, dy) => {
        const edge = Math.abs(dx) / 16 + Math.abs(dy - 7.5) / 8;
        if (edge > 0.9) return '#92400e';
        if (edge > 0.72) return '#fde68a';
        return '#0284c7';
      });
      // Reflejos animados del agua
      if (frame === 0) {
        px(pctx, 12, 21, 4, 1, '#bae6fd');
        px(pctx, 17, 23, 3, 1, '#bae6fd');
      } else {
        px(pctx, 11, 22, 3, 1, '#bae6fd');
        px(pctx, 16, 21, 4, 1, '#bae6fd');
      }
      // Nenúfar con flor
      px(pctx, 19, 22, 4, 2, '#22c55e');
      px(pctx, 20, 21, 2, 1, '#f472b6');
    });

    ctx.drawImage(spr, cx - 32, bottomY - 62, 64, 64);
    return;
  }

  if (item.id === 'pokeball_statue') {
    const spr = getPixelBuffer('bld_pokeball_statue', 32, 32, (pctx) => {
      drawPixelIsoBox(pctx, 16, 30, 12, 6, 4, '#cbd5e1', '#94a3b8', '#e2e8f0');
      // Esfera Poké Ball pixelada (12x12)
      px(pctx, 12, 7, 8, 12, '#181825');
      px(pctx, 10, 9, 12, 8, '#181825');
      px(pctx, 12, 8, 8, 4, '#ef4444');
      px(pctx, 11, 10, 10, 2, '#ef4444');
      px(pctx, 11, 14, 10, 2, '#ffffff');
      px(pctx, 12, 16, 8, 2, '#ffffff');
      px(pctx, 11, 12, 10, 2, '#181825');
      px(pctx, 15, 12, 2, 2, '#ffffff');
    });

    ctx.drawImage(spr, cx - 32, bottomY - 62, 64, 64);
    return;
  }

  // Fallback genérico pixelado
  const spr = getPixelBuffer(`bld_generic_${item.id}`, 32, 32, (pctx) => {
    drawPixelIsoBox(pctx, 16, 30, 14, 7, 10, item.wallColor, item.trimColor, item.roofColor);
  });
  ctx.drawImage(spr, cx - 32, bottomY - 62, 64, 64);
}

export function drawCharacterSprite(
  ctx: CanvasRenderingContext2D,
  char: VillaCharacter,
  pos: { x: number; y: number },
  timeMs: number
) {
  ctx.imageSmoothingEnabled = false;
  const stepFrame = Math.floor(timeMs / 180) % 2;
  const facingLeft = char.targetX < char.x;
  const pxX = Math.round(pos.x);
  const pxY = Math.round(pos.y);

  // Sombra pixelada
  px(ctx, pxX - 8, pxY + 6, 16, 4, 'rgba(0,0,0,0.32)');

  const pokemonImg = getPokemonSprite(char.id);
  if (pokemonImg) {
    ctx.save();
    ctx.translate(pxX, pxY - 12 - stepFrame * 2);
    if (!facingLeft) ctx.scale(-1, 1);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(pokemonImg, -24, -24, 48, 48);
    ctx.restore();
  } else {
    // Sprite pixel-art 16x24 real (estilo entrenador GBA/DS)
    const key = `npc_${char.id}_${stepFrame}`;
    const npcSpr = getPixelBuffer(key, 16, 24, (pctx) => {
      // Contorno general del cuerpo
      px(pctx, 4, 2, 8, 19, '#181825');
      px(pctx, 3, 4, 10, 13, '#181825');

      // Pelo y gorra
      if (char.id === 'nurse_joy') {
        px(pctx, 5, 1, 6, 3, '#ffffff'); // cofia
        px(pctx, 7, 2, 2, 1, '#ec4899'); // cruz rosa
        px(pctx, 4, 4, 8, 3, '#f472b6'); // pelo rosa
        px(pctx, 3, 6, 2, 4, '#f472b6'); // coletas
        px(pctx, 11, 6, 2, 4, '#f472b6');
      } else {
        px(pctx, 4, 3, 8, 3, '#78716c'); // pelo Prof. Oak
      }

      // Cara
      px(pctx, 5, 6, 6, 5, '#fed7aa');
      px(pctx, 6, 8, 1, 2, '#181825'); // ojo izq
      px(pctx, 9, 8, 1, 2, '#181825'); // ojo der

      // Ropa / Bata
      if (char.id === 'nurse_joy') {
        px(pctx, 4, 11, 8, 7, '#fbcfe8');
        px(pctx, 6, 12, 4, 6, '#ffffff'); // delantal
      } else {
        px(pctx, 4, 11, 8, 7, '#f8fafc'); // bata blanca
        px(pctx, 7, 11, 2, 5, '#991b1b'); // camiseta roja
      }

      // Zapatos animados
      if (stepFrame === 0) {
        px(pctx, 5, 18, 2, 3, '#1e293b');
        px(pctx, 9, 19, 2, 2, '#1e293b');
      } else {
        px(pctx, 5, 19, 2, 2, '#1e293b');
        px(pctx, 9, 18, 2, 3, '#1e293b');
      }
    });

    ctx.drawImage(npcSpr, pxX - 16, pxY - 38, 32, 48);
  }

  // Etiqueta pixel-art con borde oscuro
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'center';
  const textW = Math.ceil(ctx.measureText(char.name).width) + 8;
  const tagX = Math.round(pxX - textW / 2);
  const tagY = pxY - 48;
  px(ctx, tagX - 1, tagY - 1, textW + 2, 14, '#181825');
  px(ctx, tagX, tagY, textW, 12, '#334155');
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(char.name, pxX, tagY + 9);
}

// Moneda flotante 100% pixel-art
export function drawPixelCoinBadge(ctx: CanvasRenderingContext2D, x: number, y: number) {
  const coinSpr = getPixelBuffer('ui_pixel_coin', 16, 16, (pctx) => {
    // Contorno negro octogonal pixelado
    px(pctx, 5, 1, 6, 14, '#181825');
    px(pctx, 3, 3, 10, 10, '#181825');
    px(pctx, 1, 5, 14, 6, '#181825');

    // Relleno dorado
    px(pctx, 5, 2, 6, 12, '#facc15');
    px(pctx, 3, 4, 10, 8, '#facc15');
    px(pctx, 2, 5, 12, 6, '#facc15');

    // Brillo superior izquierdo
    px(pctx, 5, 3, 4, 2, '#fef08a');
    px(pctx, 3, 5, 2, 3, '#fef08a');

    // Símbolo ₽ pixelado en marrón oscuro
    px(pctx, 6, 4, 1, 8, '#713f12');
    px(pctx, 7, 4, 3, 1, '#713f12');
    px(pctx, 9, 5, 1, 2, '#713f12');
    px(pctx, 5, 7, 5, 1, '#713f12');
    px(pctx, 5, 9, 4, 1, '#713f12');
  });

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(coinSpr, Math.round(x - 16), Math.round(y - 16), 32, 32);
}