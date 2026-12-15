import type { BuildingCatalogItem, VillaCharacter } from '../types/game';

const imageCache: Record<string, HTMLImageElement> = {};

// Artworks oficiales estilo Anime (Official Artwork de PokéAPI - 1.ª Generación Kanto)
const KANTO_ANIME_ARTWORKS: Record<string, string> = {
  bulbasaur: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/1.png',
  charmander: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/4.png',
  squirtle: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/7.png',
  pikachu: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/25.png',
  snorlax: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/143.png',
};

function loadArtwork(key: string, url: string): HTMLImageElement | null {
  if (!imageCache[key]) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = url;
    imageCache[key] = img;
  }
  const img = imageCache[key];
  return img.complete && img.naturalWidth > 0 ? img : null;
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
  ctx.imageSmoothingEnabled = true;

  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w / 2, y + h / 2);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x - w / 2, y + h / 2);
  ctx.closePath();

  if (isPath) {
    const grad = ctx.createLinearGradient(x - w / 2, y, x + w / 2, y + h);
    grad.addColorStop(0, '#f7e5be');
    grad.addColorStop(1, '#e6c68a');
    ctx.fillStyle = grad;
    ctx.fill();

    // Piedritas suaves redondeadas estilo anime
    ctx.fillStyle = 'rgba(180, 135, 75, 0.35)';
    ctx.beginPath();
    ctx.ellipse(x - 6, y + h / 2, 3.5, 2, 0.2, 0, Math.PI * 2);
    ctx.ellipse(x + 7, y + h / 2 + 2, 2.5, 1.5, -0.3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const shade = (gx * 7 + gy * 13) % 3;
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    if (shade === 0) {
      grad.addColorStop(0, '#7ce080');
      grad.addColorStop(1, '#5ec966');
    } else if (shade === 1) {
      grad.addColorStop(0, '#73d978');
      grad.addColorStop(1, '#54bf5c');
    } else {
      grad.addColorStop(0, '#85e889');
      grad.addColorStop(1, '#66d16e');
    }
    ctx.fillStyle = grad;
    ctx.fill();

    // Detalles de hierba y florecitas anime deterministas
    const hash = (gx * 31 + gy * 17) % 17;
    if (hash === 3 || hash === 11) {
      ctx.strokeStyle = '#3da346';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x - 4, y + h / 2 + 2);
      ctx.quadraticCurveTo(x - 6, y + h / 2 - 3, x - 8, y + h / 2 - 4);
      ctx.moveTo(x - 2, y + h / 2 + 2);
      ctx.quadraticCurveTo(x, y + h / 2 - 4, x + 2, y + h / 2 - 5);
      ctx.stroke();
    } else if (hash === 6) {
      // Flor blanca/amarilla estilo Ghibli/Pokémon
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.arc(x + 3 + Math.cos(a) * 2.2, y + h / 2 + Math.sin(a) * 1.4, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(x + 3, y + h / 2, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.strokeStyle = isPath ? 'rgba(185, 145, 85, 0.25)' : 'rgba(45, 130, 55, 0.16)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

export function drawPineTree(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.imageSmoothingEnabled = true;

  // Sombra suave proyectada
  ctx.beginPath();
  ctx.ellipse(x + 2, y + 7, 18, 9, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(15, 45, 25, 0.24)';
  ctx.fill();

  // Tronco anime con degradado y trazo oscuro
  const trunkGrad = ctx.createLinearGradient(x - 5, y - 10, x + 5, y + 6);
  trunkGrad.addColorStop(0, '#a1623b');
  trunkGrad.addColorStop(1, '#6b3b1e');
  ctx.fillStyle = trunkGrad;
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(x - 5, y - 10, 10, 16, 3);
  ctx.fill();
  ctx.stroke();

  // Copa frondosa estilo anime en 3 capas cel-shaded
  const puffs = [
    { dx: 0, dy: -14, rx: 19, ry: 12, c1: '#4ade80', c2: '#16a34a' },
    { dx: 0, dy: -26, rx: 15, ry: 10, c1: '#6ee798', c2: '#22c55e' },
    { dx: 0, dy: -36, rx: 10, ry: 8, c1: '#86efac', c2: '#22c55e' },
  ];

  for (const p of puffs) {
    const grad = ctx.createRadialGradient(x - 4, y + p.dy - 3, 2, x, y + p.dy, p.rx);
    grad.addColorStop(0, p.c1);
    grad.addColorStop(1, p.c2);

    ctx.beginPath();
    ctx.ellipse(x + p.dx, y + p.dy, p.rx, p.ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = '#14532d';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Brillo especular estilo anime arriba a la izquierda
    ctx.beginPath();
    ctx.ellipse(x - p.rx * 0.32, y + p.dy - p.ry * 0.32, p.rx * 0.35, p.ry * 0.25, -0.3, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fill();
  }
}

function drawAnimeIsoBox(
  ctx: CanvasRenderingContext2D,
  top: { x: number; y: number },
  right: { x: number; y: number },
  bottom: { x: number; y: number },
  left: { x: number; y: number },
  height: number,
  leftColor: string,
  rightColor: string,
  topColor: string
) {
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';

  // Cara izquierda (iluminada)
  ctx.beginPath();
  ctx.moveTo(left.x, left.y);
  ctx.lineTo(bottom.x, bottom.y);
  ctx.lineTo(bottom.x, bottom.y - height);
  ctx.lineTo(left.x, left.y - height);
  ctx.closePath();
  ctx.fillStyle = leftColor;
  ctx.fill();
  ctx.stroke();

  // Cara derecha (sombra cel-shaded)
  ctx.beginPath();
  ctx.moveTo(bottom.x, bottom.y);
  ctx.lineTo(right.x, right.y);
  ctx.lineTo(right.x, right.y - height);
  ctx.lineTo(bottom.x, bottom.y - height);
  ctx.closePath();
  ctx.fillStyle = rightColor;
  ctx.fill();
  ctx.stroke();

  // Techo
  ctx.beginPath();
  ctx.moveTo(top.x, top.y - height);
  ctx.lineTo(right.x, right.y - height);
  ctx.lineTo(bottom.x, bottom.y - height);
  ctx.lineTo(left.x, left.y - height);
  ctx.closePath();
  ctx.fillStyle = topColor;
  ctx.fill();
  ctx.stroke();
}

export function drawDetailedBuilding(
  ctx: CanvasRenderingContext2D,
  item: BuildingCatalogItem,
  top: { x: number; y: number },
  right: { x: number; y: number },
  bottom: { x: number; y: number },
  left: { x: number; y: number },
  timeMs: number
) {
  ctx.imageSmoothingEnabled = true;
  const cx = (top.x + bottom.x) / 2;
  const cy = (top.y + bottom.y) / 2;

  // Sombra suave anime bajo la estructura
  ctx.beginPath();
  ctx.moveTo(top.x, top.y + 5);
  ctx.lineTo(right.x + 8, right.y + 5);
  ctx.lineTo(bottom.x, bottom.y + 8);
  ctx.lineTo(left.x - 8, left.y + 5);
  ctx.closePath();
  ctx.fillStyle = 'rgba(15, 45, 25, 0.25)';
  ctx.fill();

  if (item.id === 'pokemon_center') {
    const wallH = 34;
    drawAnimeIsoBox(ctx, top, right, bottom, left, wallH, '#ffffff', '#e2e8f0', '#f43f5e');
    // Franja roja inferior
    drawAnimeIsoBox(ctx, top, right, bottom, left, 8, '#f43f5e', '#be123c', '#f43f5e');

    // Cúpula roja redondeada estilo anime
    const domeGrad = ctx.createLinearGradient(left.x, top.y - wallH - 16, right.x, bottom.y - wallH);
    domeGrad.addColorStop(0, '#fb7185');
    domeGrad.addColorStop(0.5, '#f43f5e');
    domeGrad.addColorStop(1, '#be123c');

    ctx.beginPath();
    ctx.moveTo(left.x - 2, left.y - wallH);
    ctx.quadraticCurveTo(cx, top.y - wallH - 22, right.x + 2, right.y - wallH);
    ctx.lineTo(bottom.x, bottom.y - wallH + 2);
    ctx.closePath();
    ctx.fillStyle = domeGrad;
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Claraboya cristalina superior
    ctx.beginPath();
    ctx.ellipse(cx, cy - wallH - 10, 17, 8.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#e0f2fe';
    ctx.fill();
    ctx.stroke();

    // Puerta automática de cristal con reflejo anime
    const doorX = (left.x + bottom.x) / 2;
    const doorY = (left.y + bottom.y) / 2;
    const doorGrad = ctx.createLinearGradient(doorX - 9, doorY - 22, doorX + 9, doorY + 4);
    doorGrad.addColorStop(0, '#7dd3fc');
    doorGrad.addColorStop(1, '#0284c7');
    ctx.fillStyle = doorGrad;
    ctx.beginPath();
    ctx.moveTo(doorX - 9, doorY - 4.5);
    ctx.lineTo(doorX + 9, doorY + 4.5);
    ctx.lineTo(doorX + 9, doorY - 15);
    ctx.lineTo(doorX - 9, doorY - 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Emblema Poké Ball brillante sobre la entrada
    const embX = doorX;
    const embY = doorY - wallH - 2;
    ctx.beginPath();
    ctx.arc(embX, embY, 9, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(embX, embY, 9, Math.PI, 0);
    ctx.fillStyle = '#ef4444';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(embX, embY, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(embX, embY, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (item.id === 'oak_lab') {
    const wallH = 32;
    drawAnimeIsoBox(ctx, top, right, bottom, left, wallH, '#fffbeb', '#fde68a', '#f97316');

    // Tejado a dos aguas estilo anime
    const ridgeLeft = { x: (top.x + left.x) / 2, y: (top.y + left.y) / 2 - wallH - 16 };
    const ridgeRight = { x: (right.x + bottom.x) / 2, y: (right.y + bottom.y) / 2 - wallH - 16 };

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.moveTo(left.x - 2, left.y - wallH);
    ctx.lineTo(bottom.x, bottom.y - wallH + 2);
    ctx.lineTo(ridgeRight.x, ridgeRight.y);
    ctx.lineTo(ridgeLeft.x, ridgeLeft.y);
    ctx.closePath();
    ctx.fillStyle = '#fb923c';
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(top.x, top.y - wallH - 2);
    ctx.lineTo(right.x + 2, right.y - wallH);
    ctx.lineTo(ridgeRight.x, ridgeRight.y);
    ctx.lineTo(ridgeLeft.x, ridgeLeft.y);
    ctx.closePath();
    ctx.fillStyle = '#ea580c';
    ctx.fill();
    ctx.stroke();

    // Puerta de madera
    const doorX = (left.x + bottom.x) / 2;
    const doorY = (left.y + bottom.y) / 2;
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.moveTo(doorX - 8, doorY - 4);
    ctx.lineTo(doorX + 8, doorY + 4);
    ctx.lineTo(doorX + 8, doorY - 15);
    ctx.lineTo(doorX - 8, doorY - 23);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Molino de Pueblo Paleta girando suavemente
    const hubX = cx + 10;
    const hubY = cy - wallH - 18;
    ctx.beginPath();
    ctx.moveTo(hubX, hubY);
    ctx.lineTo(hubX, hubY + 14);
    ctx.stroke();

    const angle = timeMs / 800;
    for (let i = 0; i < 4; i++) {
      const a = angle + (i * Math.PI) / 2;
      ctx.save();
      ctx.translate(hubX, hubY);
      ctx.rotate(a);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(-2, -16, 4, 15, 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(hubX, hubY, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ef4444';
    ctx.fill();
    ctx.stroke();
    return;
  }

  // Hábitats y decoraciones 1x1 en estilo anime cel-shaded
  ctx.beginPath();
  ctx.moveTo(top.x, top.y);
  ctx.lineTo(right.x, right.y);
  ctx.lineTo(bottom.x, bottom.y);
  ctx.lineTo(left.x, left.y);
  ctx.closePath();
  ctx.fillStyle = item.wallColor;
  ctx.fill();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  if (item.id === 'squirtle_pond') {
    const waterGrad = ctx.createRadialGradient(cx - 4, cy - 2, 2, cx, cy, 22);
    waterGrad.addColorStop(0, '#7dd3fc');
    waterGrad.addColorStop(1, '#0284c7');
    ctx.beginPath();
    ctx.ellipse(cx, cy, 22, 11, 0, 0, Math.PI * 2);
    ctx.fillStyle = waterGrad;
    ctx.fill();
    ctx.stroke();

    const wave = 5 + ((timeMs / 90) % 11);
    ctx.beginPath();
    ctx.ellipse(cx, cy, wave, wave * 0.5, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    return;
  }

  if (item.id === 'charmander_rock') {
    // Roca volcánica anime
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy + 4);
    ctx.lineTo(cx - 8, cy - 14);
    ctx.lineTo(cx + 6, cy - 16);
    ctx.lineTo(cx + 16, cy + 2);
    ctx.closePath();
    ctx.fillStyle = '#9a3412';
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (item.id === 'pokeball_statue') {
    // Pedestal y esfera Poké Ball brillante
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2, 14, 7, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#cbd5e1';
    ctx.fill();
    ctx.stroke();

    const by = cy - 12;
    ctx.beginPath();
    ctx.arc(cx, by, 12, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, by, 12, Math.PI, 0);
    ctx.fillStyle = '#ef4444';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, by, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 12, by);
    ctx.lineTo(cx + 12, by);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, by, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.stroke();
    return;
  }

  // Arbustos y flores anime para claros de Bulbasaur / Pikachu / Snorlax
  ctx.beginPath();
  ctx.ellipse(cx - 6, cy - 2, 9, 6, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 6, cy - 1, 8, 5, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#22c55e';
  ctx.fill();
  ctx.stroke();
}

export function drawCharacterSprite(
  ctx: CanvasRenderingContext2D,
  char: VillaCharacter,
  pos: { x: number; y: number },
  timeMs: number
) {
  ctx.imageSmoothingEnabled = true;
  const bob = Math.abs(Math.sin(timeMs / 160)) * 3.5;
  const facingLeft = char.targetX < char.x;

  // Sombra suave en el suelo
  ctx.beginPath();
  ctx.ellipse(pos.x, pos.y + 8, 11, 5.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.fill();

  const artworkUrl = KANTO_ANIME_ARTWORKS[char.id];
  const artworkImg = artworkUrl ? loadArtwork(`anime:${char.id}`, artworkUrl) : null;

  if (artworkImg) {
    // Artwork oficial de anime de Kanto (Bulbasaur, Charmander, Squirtle, Pikachu, Snorlax)
    const size = char.id === 'snorlax' ? 58 : 48;
    ctx.save();
    ctx.translate(pos.x, pos.y + 8 - bob);
    // Los artworks oficiales miran ligeramente a la izquierda; volteamos si va a la derecha
    if (!facingLeft) ctx.scale(-1, 1);
    ctx.drawImage(artworkImg, -size / 2, -size, size, size);
    ctx.restore();
  } else {
    // Personajes Chibi-Anime dibujados con trazo limpio (Enfermera Joy y Prof. Oak)
    const yBase = pos.y - bob;
    const step = Math.sin(timeMs / 160) * 2.5;
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.6;

    // Zapatos
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.ellipse(pos.x - 4, yBase + 5 + step, 3, 2, 0, 0, Math.PI * 2);
    ctx.ellipse(pos.x + 4, yBase + 5 - step, 3, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cuerpo / Bata anime
    ctx.fillStyle = char.id === 'nurse_joy' ? '#fbcfe8' : '#ffffff';
    ctx.beginPath();
    ctx.roundRect(pos.x - 8, yBase - 11, 16, 15, 5);
    ctx.fill();
    ctx.stroke();

    // Detalle interior (delantal blanco de Joy o polo rojo de Oak)
    ctx.fillStyle = char.id === 'nurse_joy' ? '#ffffff' : '#dc2626';
    ctx.beginPath();
    ctx.roundRect(pos.x - 3, yBase - 10, 6, 12, 2);
    ctx.fill();

    // Cabeza anime grande y expresiva
    ctx.fillStyle = '#fed7aa';
    ctx.beginPath();
    ctx.arc(pos.x, yBase - 20, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Ojos grandes estilo anime con brillo blanco
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(pos.x - 3.5, yBase - 19, 1.5, 2.3, 0, 0, Math.PI * 2);
    ctx.ellipse(pos.x + 3.5, yBase - 19, 1.5, 2.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(pos.x - 4, yBase - 20, 0.8, 0, Math.PI * 2);
    ctx.arc(pos.x + 3, yBase - 20, 0.8, 0, Math.PI * 2);
    ctx.fill();

    // Sonrisa
    ctx.beginPath();
    ctx.arc(pos.x, yBase - 16, 2, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();

    // Peinado característico anime
    if (char.id === 'nurse_joy') {
      // Bucles laterales rosas + cofia
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.arc(pos.x - 9, yBase - 17, 4.5, 0, Math.PI * 2);
      ctx.arc(pos.x + 9, yBase - 17, 4.5, 0, Math.PI * 2);
      ctx.arc(pos.x, yBase - 24, 9.5, Math.PI, 0);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(pos.x - 6, yBase - 33, 12, 6, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ec4899';
      ctx.fillRect(pos.x - 1, yBase - 31.5, 2, 3);
    } else {
      // Pelo castaño-gris despeinado del Prof. Oak
      ctx.fillStyle = '#78716c';
      ctx.beginPath();
      ctx.arc(pos.x, yBase - 23, 10, Math.PI * 0.95, Math.PI * 2.05);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Etiqueta flotante limpia
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const textW = ctx.measureText(char.name).width + 12;
  ctx.fillStyle = 'rgba(24, 48, 72, 0.88)';
  ctx.beginPath();
  ctx.roundRect(pos.x - textW / 2, pos.y - 58, textW, 17, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillText(char.name, pos.x, pos.y - 46);
}

export function drawPixelCoinBadge(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.imageSmoothingEnabled = true;

  // Moneda dorada brillante estilo anime cel-shaded
  const grad = ctx.createRadialGradient(x - 4, y - 4, 2, x, y, 15);
  grad.addColorStop(0, '#fef08a');
  grad.addColorStop(0.6, '#facc15');
  grad.addColorStop(1, '#ca8a04');

  ctx.beginPath();
  ctx.arc(x, y, 15, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = '#183048';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.fillStyle = '#713f12';
  ctx.font = '900 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('₽', x, y + 1);
}