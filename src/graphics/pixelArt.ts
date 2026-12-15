import type { BuildingCatalogItem, VillaCharacter } from '../types/game';

const imageCache: Record<string, HTMLImageElement> = {};
const isoTileCache: Record<string, HTMLCanvasElement> = {};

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

function getIsoProjectedTile(key: string, img: HTMLImageElement, w: number, h: number): HTMLCanvasElement {
  if (isoTileCache[key]) return isoTileCache[key];

  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const tctx = c.getContext('2d')!;
  tctx.imageSmoothingEnabled = false;

  tctx.save();
  tctx.beginPath();
  tctx.moveTo(w / 2, 0);
  tctx.lineTo(w, h / 2);
  tctx.lineTo(w / 2, h);
  tctx.lineTo(0, h / 2);
  tctx.closePath();
  tctx.clip();

  tctx.translate(w / 2, 0);
  tctx.scale(1, 0.5);
  tctx.rotate(Math.PI / 4);
  const side = w / Math.SQRT2;
  tctx.drawImage(img, 0, 0, side, side);
  tctx.restore();

  isoTileCache[key] = c;
  return c;
}

export function drawIsoTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  _gx: number,
  _gy: number,
  isPath: boolean
) {
  const file = isPath ? 'env/path.png' : 'env/grass.png';
  const img = getLocalSprite(file);
  ctx.imageSmoothingEnabled = false;

  if (img) {
    const isoTile = getIsoProjectedTile(`${file}_${w}_${h}`, img, w, h);
    ctx.drawImage(isoTile, Math.round(x - w / 2), Math.round(y));
    return;
  }

  // Base limpia de pradera Kanto mientras no se cargue env/grass.png o env/path.png
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w / 2, y + h / 2);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x - w / 2, y + h / 2);
  ctx.closePath();
  ctx.fillStyle = isPath ? '#e5cfa0' : '#68c870';
  ctx.fill();
  ctx.strokeStyle = isPath ? '#c9b07c' : '#52b05a';
  ctx.lineWidth = 1;
  ctx.stroke();
}

export function drawPineTree(ctx: CanvasRenderingContext2D, x: number, y: number) {
  const img = getLocalSprite('env/tree.png');
  if (!img) return;

  ctx.imageSmoothingEnabled = false;
  const targetW = 56;
  const scale = targetW / img.naturalWidth;
  ctx.drawImage(
    img,
    Math.round(x - targetW / 2),
    Math.round(y - img.naturalHeight * scale + 10),
    targetW,
    Math.round(img.naturalHeight * scale)
  );
}

export function drawDetailedBuilding(
  ctx: CanvasRenderingContext2D,
  item: BuildingCatalogItem,
  top: { x: number; y: number },
  right: { x: number; y: number },
  bottom: { x: number; y: number },
  left: { x: number; y: number },
  _timeMs: number
) {
  const cx = Math.round((top.x + bottom.x) / 2);
  const bottomY = Math.round(bottom.y);
  ctx.imageSmoothingEnabled = false;

  // 1. Sprite PNG real en public/sprites/buildings/<id>.png
  const local = getLocalSprite(`buildings/${item.id}.png`);
  if (local) {
    const footprintW = item.width * 64;
    const scale = footprintW / local.naturalWidth;
    const drawW = Math.round(local.naturalWidth * scale);
    const drawH = Math.round(local.naturalHeight * scale);
    ctx.drawImage(local, Math.round(cx - drawW / 2), Math.round(bottomY - drawH + 4), drawW, drawH);
    return;
  }

  // 2. Parcela limpia con sprite oficial de ítem de PokéAPI si aún no has puesto el PNG del edificio
  ctx.beginPath();
  ctx.moveTo(top.x, top.y);
  ctx.lineTo(right.x, right.y);
  ctx.lineTo(bottom.x, bottom.y);
  ctx.lineTo(left.x, left.y);
  ctx.closePath();
  ctx.fillStyle = 'rgba(248, 248, 240, 0.35)';
  ctx.fill();
  ctx.strokeStyle = '#183048';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const itemUrl = PLATINUM_ITEM_SPRITES[item.id] ?? PLATINUM_ITEM_SPRITES.pokeball_statue;
  const itemImg = loadSprite(`item:${item.id}`, itemUrl);
  if (itemImg) {
    const size = item.width === 2 ? 48 : 36;
    ctx.drawImage(itemImg, Math.round(cx - size / 2), Math.round((top.y + bottom.y) / 2 - size / 2 - 4), size, size);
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
  const stepBounce = Math.floor(timeMs / 180) % 2 === 0 ? 0 : 2;
  const facingLeft = char.targetX < char.x;

  ctx.imageSmoothingEnabled = false;

  // Busca primero PNG local en public/sprites/npcs/<id>.png, si no usa sprite oficial de Platino
  const localNpc = getLocalSprite(`npcs/${char.id}.png`);
  const platinumUrl = KANTO_PLATINUM_SPRITES[char.id];
  const spriteImg = localNpc ?? (platinumUrl ? loadSprite(`plat:${char.id}`, platinumUrl) : null);

  if (spriteImg) {
    const isLarge = spriteImg.naturalWidth >= 64;
    const drawW = isLarge ? 56 : Math.round(spriteImg.naturalWidth * 1.5);
    const drawH = isLarge ? 56 : Math.round(spriteImg.naturalHeight * 1.5);

    ctx.save();
    ctx.translate(pxX, pxY + 8 - stepBounce);
    if (!facingLeft) ctx.scale(-1, 1);
    ctx.drawImage(spriteImg, Math.round(-drawW / 2), -drawH, drawW, drawH);
    ctx.restore();
  }

  // Etiqueta estilo cuadro de diálogo Pokémon Platino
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