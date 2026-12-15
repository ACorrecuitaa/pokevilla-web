import type { BuildingCatalogItem, VillaCharacter } from '../types/game';

const spriteCache: Record<string, HTMLImageElement> = {};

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
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w / 2, y + h / 2);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x - w / 2, y + h / 2);
  ctx.closePath();

  if (isPath) {
    ctx.fillStyle = (gx + gy) % 2 === 0 ? '#e6cfa3' : '#dcc18e';
    ctx.fill();
    // Piedrecitas pixel-art en el camino
    ctx.fillStyle = '#c4a66d';
    ctx.fillRect(x - 6, y + h / 2 - 1, 3, 2);
    ctx.fillRect(x + 5, y + h / 2 + 2, 2, 2);
  } else {
    const shade = (gx * 7 + gy * 13) % 3;
    ctx.fillStyle = shade === 0 ? '#5ec269' : shade === 1 ? '#52b55d' : '#68cc73';
    ctx.fill();

    // Briznas de hierba y florecitas silvestres deterministas
    const hash = (gx * 31 + gy * 17) % 19;
    if (hash === 2 || hash === 9) {
      ctx.fillStyle = '#3b9645';
      ctx.fillRect(x - 4, y + h / 2 - 2, 2, 3);
      ctx.fillRect(x - 1, y + h / 2 - 1, 2, 2);
    } else if (hash === 5) {
      // Flor amarilla/blanca
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(x + 2, y + h / 2 - 1, 3, 3);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(x + 3, y + h / 2, 1, 1);
    }
  }

  ctx.strokeStyle = 'rgba(20, 60, 30, 0.14)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

export function drawPineTree(ctx: CanvasRenderingContext2D, x: number, y: number) {
  // Sombra
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 14, 7, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(15, 45, 25, 0.28)';
  ctx.fill();

  // Tronco
  ctx.fillStyle = '#78350f';
  ctx.fillRect(x - 4, y - 6, 8, 12);
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 1;
  ctx.strokeRect(x - 4, y - 6, 8, 12);

  // Tres niveles de copa estilo Pokémon GBA/DS
  const layers = [
    { dy: -8, rx: 16, ry: 10, color: '#15803d', highlight: '#22c55e' },
    { dy: -19, rx: 13, ry: 9, color: '#16a34a', highlight: '#4ade80' },
    { dy: -29, rx: 9, ry: 7, color: '#22c55e', highlight: '#86efac' },
  ];

  for (const l of layers) {
    ctx.beginPath();
    ctx.ellipse(x, y + l.dy, l.rx, l.ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = l.color;
    ctx.fill();
    ctx.strokeStyle = '#14532d';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Brillo superior
    ctx.beginPath();
    ctx.ellipse(x - 2, y + l.dy - 2, l.rx * 0.55, l.ry * 0.45, 0, 0, Math.PI * 2);
    ctx.fillStyle = l.highlight;
    ctx.fill();
  }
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
  const cx = (top.x + bottom.x) / 2;
  const cy = (top.y + bottom.y) / 2;

  // Sombra base proyectada
  ctx.beginPath();
  ctx.moveTo(top.x, top.y + 4);
  ctx.lineTo(right.x + 6, right.y + 4);
  ctx.lineTo(bottom.x, bottom.y + 6);
  ctx.lineTo(left.x - 6, left.y + 4);
  ctx.closePath();
  ctx.fillStyle = 'rgba(10, 35, 20, 0.28)';
  ctx.fill();

  if (item.id === 'pokemon_center') {
    const wallH = 32;
    // Paredes blancas con zócalo rojo
    drawIsoPrism(ctx, top, right, bottom, left, wallH, '#f8fafc', '#e2e8f0', '#ef4444');

    // Zócalo inferior rojo
    drawIsoPrism(ctx, top, right, bottom, left, 7, '#dc2626', '#b91c1c', '#dc2626');

    // Tejado abovedado rojo brillante
    const roofTop = { x: top.x, y: top.y - wallH - 10 };
    const roofRight = { x: right.x, y: right.y - wallH - 4 };
    const roofBottom = { x: bottom.x, y: bottom.y - wallH - 4 };
    const roofLeft = { x: left.x, y: left.y - wallH - 4 };

    ctx.beginPath();
    ctx.moveTo(roofLeft.x, roofLeft.y);
    ctx.lineTo(roofBottom.x, roofBottom.y);
    ctx.lineTo(roofRight.x, roofRight.y);
    ctx.lineTo(roofTop.x, roofTop.y);
    ctx.closePath();
    ctx.fillStyle = '#ef4444';
    ctx.fill();
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Claraboya blanca superior
    ctx.beginPath();
    ctx.ellipse(cx, cy - wallH - 7, 18, 9, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.strokeStyle = '#991b1b';
    ctx.stroke();

    // Emblema Poké Ball en la fachada frontal izquierda
    const emblemX = (left.x + bottom.x) / 2;
    const emblemY = (left.y + bottom.y) / 2 - wallH - 1;
    ctx.beginPath();
    ctx.arc(emblemX, emblemY, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(emblemX, emblemY, 8, Math.PI, 0);
    ctx.fillStyle = '#dc2626';
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(emblemX, emblemY, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(emblemX, emblemY, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.stroke();

    // Puerta automática de cristal azul en la cara frontal izquierda
    const doorX = (left.x + bottom.x) / 2;
    const doorY = (left.y + bottom.y) / 2;
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(doorX - 8, doorY - 4);
    ctx.lineTo(doorX + 8, doorY + 4);
    ctx.lineTo(doorX + 8, doorY - 14);
    ctx.lineTo(doorX - 8, doorY - 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Ventana lateral derecha
    const winX = (bottom.x + right.x) / 2;
    const winY = (bottom.y + right.y) / 2;
    ctx.fillStyle = '#7dd3fc';
    ctx.beginPath();
    ctx.moveTo(winX - 9, winY - 10);
    ctx.lineTo(winX + 9, winY - 19);
    ctx.lineTo(winX + 9, winY - 29);
    ctx.lineTo(winX - 9, winY - 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (item.id === 'oak_lab') {
    const wallH = 30;
    drawIsoPrism(ctx, top, right, bottom, left, wallH, '#fef3c7', '#fde68a', '#d97706');

    // Tejado a dos aguas terracota
    const ridgeLeft = { x: (top.x + left.x) / 2, y: (top.y + left.y) / 2 - wallH - 14 };
    const ridgeRight = { x: (right.x + bottom.x) / 2, y: (right.y + bottom.y) / 2 - wallH - 14 };

    // Faldón frontal
    ctx.beginPath();
    ctx.moveTo(left.x, left.y - wallH);
    ctx.lineTo(bottom.x, bottom.y - wallH);
    ctx.lineTo(ridgeRight.x, ridgeRight.y);
    ctx.lineTo(ridgeLeft.x, ridgeLeft.y);
    ctx.closePath();
    ctx.fillStyle = '#ea580c';
    ctx.fill();
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Faldón trasero
    ctx.beginPath();
    ctx.moveTo(top.x, top.y - wallH);
    ctx.lineTo(right.x, right.y - wallH);
    ctx.lineTo(ridgeRight.x, ridgeRight.y);
    ctx.lineTo(ridgeLeft.x, ridgeLeft.y);
    ctx.closePath();
    ctx.fillStyle = '#c2410c';
    ctx.fill();
    ctx.stroke();

    // Puerta doble de madera
    const doorX = (left.x + bottom.x) / 2;
    const doorY = (left.y + bottom.y) / 2;
    ctx.fillStyle = '#92400e';
    ctx.strokeStyle = '#451a03';
    ctx.beginPath();
    ctx.moveTo(doorX - 8, doorY - 4);
    ctx.lineTo(doorX + 8, doorY + 4);
    ctx.lineTo(doorX + 8, doorY - 14);
    ctx.lineTo(doorX - 8, doorY - 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Molino de viento girando en el tejado (icónico de Pueblo Paleta)
    const hubX = cx + 8;
    const hubY = cy - wallH - 16;
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(hubX, hubY);
    ctx.lineTo(hubX, hubY + 12);
    ctx.stroke();

    const angle = timeMs / 700;
    for (let i = 0; i < 4; i++) {
      const a = angle + (i * Math.PI) / 2;
      const bx = hubX + Math.cos(a) * 14;
      const by = hubY + Math.sin(a) * 14;
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(hubX, hubY);
      ctx.lineTo(bx, by);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(hubX, hubY, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#ef4444';
    ctx.fill();
    return;
  }

  if (item.id === 'pikachu_meadow') {
    // Pradera de hierba alta con valla de madera y arbusto de bayas
    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.lineTo(right.x, right.y);
    ctx.lineTo(bottom.x, bottom.y);
    ctx.lineTo(left.x, left.y);
    ctx.closePath();
    ctx.fillStyle = '#4ade80';
    ctx.fill();
    ctx.strokeStyle = '#15803d';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Parche de hierba alta Pokémon
    ctx.fillStyle = '#16a34a';
    for (let i = -10; i <= 10; i += 6) {
      ctx.fillRect(cx + i - 2, cy - 3, 3, 6);
      ctx.fillRect(cx + i, cy + 2, 3, 5);
    }

    // Arbusto con bayas Aranja (azules) y Zidra (amarillas)
    ctx.beginPath();
    ctx.arc(cx - 6, cy - 4, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#15803d';
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(cx - 9, cy - 6, 3, 3);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(cx - 5, cy - 3, 3, 3);

    // Postes de valla en las esquinas
    const posts = [top, right, bottom, left];
    for (const p of posts) {
      ctx.fillStyle = '#a16207';
      ctx.fillRect(p.x - 2, p.y - 8, 4, 9);
      ctx.strokeStyle = '#422006';
      ctx.lineWidth = 1;
      ctx.strokeRect(p.x - 2, p.y - 8, 4, 9);
    }
    return;
  }

  if (item.id === 'squirtle_pond') {
    // Borde de arena/piedra
    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.lineTo(right.x, right.y);
    ctx.lineTo(bottom.x, bottom.y);
    ctx.lineTo(left.x, left.y);
    ctx.closePath();
    ctx.fillStyle = '#fde68a';
    ctx.fill();
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Agua azul cristalina interior
    ctx.beginPath();
    ctx.ellipse(cx, cy, 22, 11, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#0ea5e9';
    ctx.fill();
    ctx.strokeStyle = '#0369a1';
    ctx.stroke();

    // Onda animada en el agua
    const waveR = 6 + ((timeMs / 80) % 10);
    ctx.beginPath();
    ctx.ellipse(cx - 2, cy, waveR, waveR * 0.5, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.75)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Nenúfar verde con flor rosa
    ctx.beginPath();
    ctx.ellipse(cx + 8, cy + 2, 5, 3, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#22c55e';
    ctx.fill();
    ctx.fillStyle = '#f472b6';
    ctx.fillRect(cx + 7, cy, 3, 3);
    return;
  }

  if (item.id === 'pokeball_statue') {
    // Pedestal de mármol
    drawIsoPrism(ctx, top, right, bottom, left, 8, '#e2e8f0', '#cbd5e1', '#94a3b8');

    // Esfera Poké Ball gigante encima
    const ballY = cy - 16;
    ctx.beginPath();
    ctx.arc(cx, ballY, 12, 0, Math.PI * 2);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, ballY, 12, Math.PI, 0);
    ctx.fillStyle = '#ef4444';
    ctx.fill();

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, ballY, 12, 0, Math.PI * 2);
    ctx.stroke();

    // Banda central
    ctx.beginPath();
    ctx.moveTo(cx - 12, ballY);
    ctx.lineTo(cx + 12, ballY);
    ctx.stroke();

    // Botón central brillante
    ctx.beginPath();
    ctx.arc(cx, ballY, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.stroke();
    return;
  }

  drawIsoPrism(ctx, top, right, bottom, left, 24, item.wallColor, item.trimColor, item.roofColor);
}

function drawIsoPrism(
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
  ctx.lineWidth = 1.5;

  // Cara izquierda
  ctx.beginPath();
  ctx.moveTo(left.x, left.y);
  ctx.lineTo(bottom.x, bottom.y);
  ctx.lineTo(bottom.x, bottom.y - height);
  ctx.lineTo(left.x, left.y - height);
  ctx.closePath();
  ctx.fillStyle = leftColor;
  ctx.fill();
  ctx.stroke();

  // Cara derecha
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

export function drawCharacterSprite(
  ctx: CanvasRenderingContext2D,
  char: VillaCharacter,
  pos: { x: number; y: number },
  timeMs: number
) {
  const bob = Math.abs(Math.sin(timeMs / 150)) * 3;
  const facingLeft = char.targetX < char.x;

  // Sombra
  ctx.beginPath();
  ctx.ellipse(pos.x, pos.y + 8, 9, 4.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.fill();

  const pokemonImg = getPokemonSprite(char.id);
  if (pokemonImg) {
    ctx.save();
    ctx.translate(pos.x, pos.y - 12 - bob);
    // Los sprites frontales de PokéAPI miran ligeramente a la izquierda; volteamos si camina a la derecha
    if (!facingLeft) ctx.scale(-1, 1);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(pokemonImg, -22, -22, 44, 44);
    ctx.restore();
  } else {
    // Sprite pixel-art detallado para personajes humanos (Enfermera Joy, Prof. Oak)
    const yBase = pos.y - bob;

    // Piernas animadas
    const step = Math.sin(timeMs / 150) * 2;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(pos.x - 4, yBase + 1 + step, 3, 6);
    ctx.fillRect(pos.x + 1, yBase + 1 - step, 3, 6);

    // Bata / Uniforme
    ctx.fillStyle = char.id === 'prof_oak' ? '#f8fafc' : '#fbcfe8';
    ctx.fillRect(pos.x - 6, yBase - 9, 12, 11);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(pos.x - 6, yBase - 9, 12, 11);

    // Camisa interior de Oak o delantal de Joy
    ctx.fillStyle = char.id === 'prof_oak' ? '#991b1b' : '#ffffff';
    ctx.fillRect(pos.x - 2, yBase - 8, 4, 8);

    // Cabeza
    ctx.fillStyle = '#fed7aa';
    ctx.fillRect(pos.x - 5, yBase - 18, 10, 9);
    ctx.strokeRect(pos.x - 5, yBase - 18, 10, 9);

    // Pelo y gorro característico
    if (char.id === 'nurse_joy') {
      ctx.fillStyle = '#f472b6';
      ctx.fillRect(pos.x - 6, yBase - 20, 12, 4);
      ctx.fillRect(pos.x - 7, yBase - 17, 2, 6);
      ctx.fillRect(pos.x + 5, yBase - 17, 2, 6);
      // Cofia blanca con cruz rosa
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(pos.x - 4, yBase - 23, 8, 4);
      ctx.fillStyle = '#ec4899';
      ctx.fillRect(pos.x - 1, yBase - 22, 2, 2);
    } else {
      // Pelo castaño/gris de Prof. Oak
      ctx.fillStyle = '#78716c';
      ctx.fillRect(pos.x - 6, yBase - 20, 12, 4);
    }

    // Ojos
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(pos.x - 3, yBase - 14, 1.5, 2);
    ctx.fillRect(pos.x + 1.5, yBase - 14, 1.5, 2);
  }

  // Etiqueta flotante limpia
  ctx.font = 'bold 9px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const textW = ctx.measureText(char.name).width + 8;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
  ctx.fillRect(pos.x - textW / 2, pos.y - 34, textW, 13);
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(char.name, pos.x, pos.y - 25);
}