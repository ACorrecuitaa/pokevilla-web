import React, { useEffect, useRef, useState } from 'react';
import { BUILDING_CATALOG, getCatalogItem } from './data/catalog';
import {
  drawCharacterSprite,
  drawDetailedBuilding,
  drawIsoTile,
  drawPineTree,
  drawPixelCoinBadge,
} from './graphics/pixelArt';
import type { BuildingCatalogItem, GameState, PlacedBuilding } from './types/game';

const GRID_SIZE = 16;
const TILE_W = 64;
const TILE_H = 32;
const STORAGE_KEY = 'pokevilla_kanto_v1';

const ICON_POKEBALL = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/poke-ball.png';
const ICON_COIN = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/amulet-coin.png';
const ICON_CANDY = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/rare-candy.png';
const ICON_MAP = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/town-map.png';

const PLATINUM_FRAME: React.CSSProperties = {
  background: '#f8f8f0',
  color: '#183048',
  border: '3px solid #183048',
  boxShadow: 'inset 0 0 0 3px #70a8d8, 0 4px 0 #102030',
  borderRadius: 6,
};

const INITIAL_STATE: GameState = {
  pokecuartos: 500,
  rareCandies: 10,
  xp: 0,
  level: 1,
  buildings: [
    {
      uid: 'starter-center',
      catalogId: 'pokemon_center',
      gridX: 6,
      gridY: 6,
      lastCollectedAt: Date.now() - 10000,
    },
  ],
  characters: [
    {
      id: 'nurse_joy',
      name: 'Enfermera Joy',
      x: 7.5,
      y: 8.5,
      targetX: 9,
      targetY: 8.5,
      spriteColor: '#ff7eb6',
      accentColor: '#ffffff',
    },
  ],
};

function gridToIso(gx: number, gy: number) {
  return {
    x: (gx - gy) * (TILE_W / 2),
    y: (gx + gy) * (TILE_H / 2),
  };
}

function isoToGrid(ix: number, iy: number) {
  const gx = (ix / (TILE_W / 2) + iy / (TILE_H / 2)) / 2;
  const gy = (iy / (TILE_H / 2) - ix / (TILE_W / 2)) / 2;
  return { gx: Math.floor(gx), gy: Math.floor(gy) };
}

export function App() {
  const [gameState, setGameState] = useState<GameState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved) as GameState;
    } catch {
      // ignorar
    }
    return INITIAL_STATE;
  });

  const [selectedToBuild, setSelectedToBuild] = useState<BuildingCatalogItem | null>(null);
  const [shopOpen, setShopOpen] = useState(false);
  const [hoverTile, setHoverTile] = useState<{ gx: number; gy: number } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cameraRef = useRef({ x: 0, y: 120, zoom: 1.25 });
  const dragRef = useRef({ dragging: false, moved: false, startX: 0, startY: 0, camX: 0, camY: 0 });
  const stateRef = useRef(gameState);
  stateRef.current = gameState;

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 2600);
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(gameState));
    } catch {
      // ignorar
    }
  }, [gameState]);

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now());
      setGameState((prev) => ({
        ...prev,
        characters: prev.characters.map((char) => {
          const dx = char.targetX - char.x;
          const dy = char.targetY - char.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 0.08) {
            return {
              ...char,
              targetX: 2 + Math.random() * (GRID_SIZE - 4),
              targetY: 2 + Math.random() * (GRID_SIZE - 4),
            };
          }
          const speed = 0.03;
          return {
            ...char,
            x: char.x + (dx / dist) * speed,
            y: char.y + (dy / dist) * speed,
          };
        }),
      }));
    }, 50);
    return () => clearInterval(interval);
  }, []);

  const isAreaFree = (gx: number, gy: number, w: number, h: number, buildings: PlacedBuilding[]) => {
    if (gx < 1 || gy < 1 || gx + w > GRID_SIZE - 1 || gy + h > GRID_SIZE - 1) return false;
    for (const b of buildings) {
      const item = getCatalogItem(b.catalogId);
      if (!item) continue;
      const overlapX = gx < b.gridX + item.width && gx + w > b.gridX;
      const overlapY = gy < b.gridY + item.height && gy + h > b.gridY;
      if (overlapX && overlapY) return false;
    }
    return true;
  };

  const handleTileAction = (gx: number, gy: number) => {
    if (selectedToBuild) {
      if (!isAreaFree(gx, gy, selectedToBuild.width, selectedToBuild.height, gameState.buildings)) {
        showToast('¡No puedes construir aquí!');
        return;
      }
      if (gameState.pokecuartos < selectedToBuild.costPokecuartos) {
        showToast('¡No tienes suficientes Pokécuartos!');
        return;
      }
      const candyCost = selectedToBuild.costRareCandies ?? 0;
      if (gameState.rareCandies < candyCost) {
        showToast('¡No tienes suficientes Caramelos Raros!');
        return;
      }

      const newBuilding: PlacedBuilding = {
        uid: `${selectedToBuild.id}-${Date.now()}`,
        catalogId: selectedToBuild.id,
        gridX: gx,
        gridY: gy,
        lastCollectedAt: Date.now(),
      };

      setGameState((prev) => {
        const nextChars = [...prev.characters];
        if (
          selectedToBuild.unlocksCharacter &&
          !nextChars.some((c) => c.id === selectedToBuild.unlocksCharacter!.id)
        ) {
          nextChars.push({
            id: selectedToBuild.unlocksCharacter.id,
            name: selectedToBuild.unlocksCharacter.name,
            x: gx + 0.5,
            y: gy + selectedToBuild.height + 0.3,
            targetX: gx + 2,
            targetY: gy + 2,
            spriteColor: selectedToBuild.unlocksCharacter.spriteColor,
            accentColor: selectedToBuild.unlocksCharacter.accentColor,
          });
          showToast(`¡${selectedToBuild.unlocksCharacter.name} apareció en Kanto!`);
        } else {
          showToast(`¡${selectedToBuild.name} construido!`);
        }

        return {
          ...prev,
          pokecuartos: prev.pokecuartos - selectedToBuild.costPokecuartos,
          rareCandies: prev.rareCandies - candyCost,
          buildings: [...prev.buildings, newBuilding],
          characters: nextChars,
        };
      });
      setSelectedToBuild(null);
      return;
    }

    const clickedBuilding = gameState.buildings.find((b) => {
      const item = getCatalogItem(b.catalogId);
      if (!item) return false;
      return gx >= b.gridX && gx < b.gridX + item.width && gy >= b.gridY && gy < b.gridY + item.height;
    });

    if (clickedBuilding) {
      const item = getCatalogItem(clickedBuilding.catalogId);
      if (!item) return;
      const elapsedSec = (Date.now() - clickedBuilding.lastCollectedAt) / 1000;
      if (elapsedSec >= item.cycleSeconds) {
        setGameState((prev) => {
          const nextXp = prev.xp + item.incomeXp;
          const xpForNext = prev.level * 100;
          const leveledUp = nextXp >= xpForNext;
          if (leveledUp) {
            showToast(`¡Subiste al Nivel ${prev.level + 1}! +1 Caramelo Raro`);
          } else {
            showToast(`+${item.incomeAmount} Pokécuartos · +${item.incomeXp} EXP`);
          }
          return {
            ...prev,
            pokecuartos: prev.pokecuartos + item.incomeAmount,
            rareCandies: leveledUp ? prev.rareCandies + 1 : prev.rareCandies,
            xp: leveledUp ? nextXp - xpForNext : nextXp,
            level: leveledUp ? prev.level + 1 : prev.level,
            buildings: prev.buildings.map((b) =>
              b.uid === clickedBuilding.uid ? { ...b, lastCollectedAt: Date.now() } : b
            ),
          };
        });
      } else {
        const remaining = Math.ceil(item.cycleSeconds - elapsedSec);
        showToast(`${item.name}: listo en ${remaining}s`);
      }
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    const render = () => {
      const width = (canvas.width = window.innerWidth);
      const height = (canvas.height = window.innerHeight);
      const cam = cameraRef.current;
      const current = stateRef.current;
      const currentTime = Date.now();

      ctx.imageSmoothingEnabled = true;

      // Cielo estilo anime Pokémon
      const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
      skyGrad.addColorStop(0, '#38bdf8');
      skyGrad.addColorStop(0.55, '#7dd3fc');
      skyGrad.addColorStop(1, '#bae6fd');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height);

      ctx.save();
      ctx.translate(width / 2 + cam.x, cam.y);
      ctx.scale(cam.zoom, cam.zoom);
      ctx.imageSmoothingEnabled = true;

      // Relieve 3D de tierra bajo la isla
      const cornerRight = gridToIso(GRID_SIZE, 0);
      const cornerBottom = gridToIso(GRID_SIZE, GRID_SIZE);
      const cornerLeft = gridToIso(0, GRID_SIZE);

      ctx.beginPath();
      ctx.moveTo(cornerLeft.x, cornerLeft.y);
      ctx.lineTo(cornerBottom.x, cornerBottom.y);
      ctx.lineTo(cornerBottom.x, cornerBottom.y + 18);
      ctx.lineTo(cornerLeft.x, cornerLeft.y + 18);
      ctx.closePath();
      ctx.fillStyle = '#b45309';
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(cornerBottom.x, cornerBottom.y);
      ctx.lineTo(cornerRight.x, cornerRight.y);
      ctx.lineTo(cornerRight.x, cornerRight.y + 18);
      ctx.lineTo(cornerBottom.x, cornerBottom.y + 18);
      ctx.closePath();
      ctx.fillStyle = '#92400e';
      ctx.fill();

      for (let gx = 0; gx < GRID_SIZE; gx++) {
        for (let gy = 0; gy < GRID_SIZE; gy++) {
          const pos = gridToIso(gx, gy);
          const isPath = gx === 5 || gy === 8;
          drawIsoTile(ctx, pos.x, pos.y, TILE_W, TILE_H, gx, gy, isPath);
        }
      }

      if (selectedToBuild && hoverTile) {
        const valid = isAreaFree(
          hoverTile.gx,
          hoverTile.gy,
          selectedToBuild.width,
          selectedToBuild.height,
          current.buildings
        );
        for (let dx = 0; dx < selectedToBuild.width; dx++) {
          for (let dy = 0; dy < selectedToBuild.height; dy++) {
            const pos = gridToIso(hoverTile.gx + dx, hoverTile.gy + dy);
            ctx.beginPath();
            ctx.moveTo(pos.x, pos.y);
            ctx.lineTo(pos.x + TILE_W / 2, pos.y + TILE_H / 2);
            ctx.lineTo(pos.x, pos.y + TILE_H);
            ctx.lineTo(pos.x - TILE_W / 2, pos.y + TILE_H / 2);
            ctx.closePath();
            ctx.fillStyle = valid ? 'rgba(56, 189, 248, 0.5)' : 'rgba(239, 68, 68, 0.55)';
            ctx.fill();
          }
        }
      }

      type Renderable =
        | { kind: 'tree'; depth: number; x: number; y: number }
        | { kind: 'building'; depth: number; building: PlacedBuilding }
        | { kind: 'character'; depth: number; char: (typeof current.characters)[number] };

      const renderList: Renderable[] = [];

      for (let i = 0; i < GRID_SIZE; i++) {
        if (i !== 5) {
          const pTop = gridToIso(i + 0.5, 0.5);
          renderList.push({ kind: 'tree', depth: i + 0.5, x: pTop.x, y: pTop.y });
          const pBot = gridToIso(i + 0.5, GRID_SIZE - 0.5);
          renderList.push({ kind: 'tree', depth: i + GRID_SIZE, x: pBot.x, y: pBot.y });
        }
        if (i !== 8 && i > 0 && i < GRID_SIZE - 1) {
          const pLeft = gridToIso(0.5, i + 0.5);
          renderList.push({ kind: 'tree', depth: i + 0.5, x: pLeft.x, y: pLeft.y });
          const pRight = gridToIso(GRID_SIZE - 0.5, i + 0.5);
          renderList.push({ kind: 'tree', depth: GRID_SIZE + i, x: pRight.x, y: pRight.y });
        }
      }

      for (const b of current.buildings) {
        const item = getCatalogItem(b.catalogId);
        const w = item ? item.width : 1;
        const h = item ? item.height : 1;
        renderList.push({
          kind: 'building',
          depth: b.gridX + w * 0.5 + b.gridY + h * 0.5,
          building: b,
        });
      }

      for (const char of current.characters) {
        renderList.push({
          kind: 'character',
          depth: char.x + char.y,
          char,
        });
      }

      renderList.sort((a, b) => a.depth - b.depth);

      for (const entry of renderList) {
        if (entry.kind === 'tree') {
          drawPineTree(ctx, entry.x, entry.y);
        } else if (entry.kind === 'building') {
          const b = entry.building;
          const item = getCatalogItem(b.catalogId);
          if (!item) continue;

          const top = gridToIso(b.gridX, b.gridY);
          const right = gridToIso(b.gridX + item.width, b.gridY);
          const bottom = gridToIso(b.gridX + item.width, b.gridY + item.height);
          const left = gridToIso(b.gridX, b.gridY + item.height);

          drawDetailedBuilding(ctx, item, top, right, bottom, left, currentTime);

          const ready = (currentTime - b.lastCollectedAt) / 1000 >= item.cycleSeconds;
          if (ready) {
            const wallHeight = item.category === 'habitat' ? 14 : 44;
            const bounce = Math.sin(currentTime / 200) * 4;
            const centerX = (top.x + bottom.x) / 2;
            const centerY = top.y - wallHeight - 10 + bounce;
            drawPixelCoinBadge(ctx, centerX, centerY);
          }
        } else if (entry.kind === 'character') {
          const pos = gridToIso(entry.char.x, entry.char.y);
          drawCharacterSprite(ctx, entry.char, pos, currentTime);
        }
      }

      ctx.restore();
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [selectedToBuild, hoverTile]);

  const screenToGrid = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    const rect = canvas ? canvas.getBoundingClientRect() : { left: 0, top: 0, width: window.innerWidth };
    const cam = cameraRef.current;
    const worldX = (clientX - rect.left - rect.width / 2 - cam.x) / cam.zoom;
    const worldY = (clientY - rect.top - cam.y) / cam.zoom;
    return isoToGrid(worldX, worldY);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = {
      dragging: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      camX: cameraRef.current.x,
      camY: cameraRef.current.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const grid = screenToGrid(e.clientX, e.clientY);
    if (grid.gx >= 0 && grid.gx < GRID_SIZE && grid.gy >= 0 && grid.gy < GRID_SIZE) {
      setHoverTile(grid);
    } else {
      setHoverTile(null);
    }

    if (!dragRef.current.dragging) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.hypot(dx, dy) > 6) dragRef.current.moved = true;
    cameraRef.current.x = dragRef.current.camX + dx;
    cameraRef.current.y = dragRef.current.camY + dy;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wasClick = !dragRef.current.moved;
    dragRef.current.dragging = false;
    if (wasClick) {
      const grid = screenToGrid(e.clientX, e.clientY);
      handleTileAction(grid.gx, grid.gy);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const factor = e.deltaY < 0 ? 1.1 : 0.9;
    cameraRef.current.zoom = Math.min(2.4, Math.max(0.65, cameraRef.current.zoom * factor));
  };

  const readyCount = gameState.buildings.filter((b) => {
    const item = getCatalogItem(b.catalogId);
    return item && (now - b.lastCollectedAt) / 1000 >= item.cycleSeconds;
  }).length;

  return (
    <div style={{ width: '100vw', height: '100vh', overflow: 'hidden', position: 'relative', fontFamily: 'monospace', userSelect: 'none' }}>
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onWheel={handleWheel}
        style={{ display: 'block', cursor: selectedToBuild ? 'crosshair' : 'grab', touchAction: 'none' }}
      />

      {/* HUD Superior estilo Pokémon (Marco doble crema / azul marino) */}
      <div style={{
        position: 'absolute', top: 12, left: 12, right: 12,
        display: 'flex', justifyContent: 'space-between', alignItems: 'center', pointerEvents: 'none', gap: 10, flexWrap: 'wrap'
      }}>
        <div style={{
          ...PLATINUM_FRAME,
          padding: '8px 16px',
          display: 'flex', gap: 18, alignItems: 'center', pointerEvents: 'auto', fontSize: 13, fontWeight: 700
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#c82038', fontWeight: 900, fontSize: 15 }}>
            <img src={ICON_POKEBALL} alt="" width={22} height={22} />
            <span>KANTO · NV.{gameState.level}</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <span style={{ color: '#2878c8' }}>EXP</span>
            <span>{gameState.xp}/{gameState.level * 100}</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <img src={ICON_COIN} alt="" width={22} height={22} />
            <span>{gameState.pokecuartos} ₽</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <img src={ICON_CANDY} alt="" width={22} height={22} />
            <span>{gameState.rareCandies}</span>
          </div>
        </div>

        {readyCount > 0 && (
          <div style={{
            ...PLATINUM_FRAME,
            background: '#fff8d8',
            padding: '8px 14px', fontWeight: 800, fontSize: 13, display: 'flex', alignItems: 'center', gap: 6
          }}>
            <img src={ICON_COIN} alt="" width={20} height={20} />
            <span>¡{readyCount} {readyCount === 1 ? 'listo' : 'listos'}!</span>
          </div>
        )}
      </div>

      {/* Cuadro de diálogo estilo Pokémon */}
      {toast && (
        <div style={{
          position: 'absolute', top: 72, left: '50%', transform: 'translateX(-50%)',
          ...PLATINUM_FRAME,
          padding: '8px 20px', fontWeight: 800, fontSize: 13
        }}>
          ▶ {toast}
        </div>
      )}

      {/* Aviso de colocación */}
      {selectedToBuild && (
        <div style={{
          position: 'absolute', bottom: 86, left: '50%', transform: 'translateX(-50%)',
          ...PLATINUM_FRAME,
          padding: '8px 16px', display: 'flex', gap: 12, alignItems: 'center', fontSize: 13
        }}>
          <span>▶ Colocar: <strong>{selectedToBuild.name}</strong></span>
          <button
            onClick={() => setSelectedToBuild(null)}
            style={{
              background: '#d83040', color: '#fff', border: '2px solid #183048',
              borderRadius: 4, padding: '4px 10px', cursor: 'pointer', fontWeight: 800, fontFamily: 'monospace'
            }}
          >
            SALIR
          </button>
        </div>
      )}

      {/* Botón Mochila / Construir */}
      <div style={{ position: 'absolute', bottom: 14, right: 14 }}>
        <button
          onClick={() => setShopOpen((o) => !o)}
          style={{
            ...PLATINUM_FRAME,
            background: shopOpen ? '#ffe8e8' : '#f8f8f0',
            padding: '10px 18px', fontSize: 14, fontWeight: 900, cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: 8, fontFamily: 'monospace'
          }}
        >
          <img src={ICON_MAP} alt="" width={24} height={24} />
          <span>{shopOpen ? 'CERRAR MENÚ' : 'CONSTRUIR'}</span>
        </button>
      </div>

      {/* Menú de Tienda */}
      {shopOpen && (
        <div style={{
          position: 'absolute', bottom: 76, left: 14, right: 14,
          ...PLATINUM_FRAME,
          padding: 14, display: 'flex', gap: 12, overflowX: 'auto'
        }}>
          {BUILDING_CATALOG.map((item) => {
            const canAfford =
              gameState.pokecuartos >= item.costPokecuartos &&
              gameState.rareCandies >= (item.costRareCandies ?? 0);
            return (
              <div
                key={item.id}
                style={{
                  minWidth: 215, background: '#eef4f8', borderRadius: 4, padding: 10,
                  color: '#183048', display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
                  border: '2px solid #70a8d8'
                }}
              >
                <div>
                  <div style={{ fontWeight: 900, fontSize: 14, color: '#183048' }}>▶ {item.name}</div>
                  <div style={{ fontSize: 11, color: '#385068', margin: '4px 0 8px' }}>{item.description}</div>
                  <div style={{ fontSize: 11, color: '#187838', fontWeight: 700 }}>
                    +{item.incomeAmount} ₽ / {item.cycleSeconds}s
                  </div>
                </div>
                <button
                  disabled={!canAfford}
                  onClick={() => {
                    setSelectedToBuild(item);
                    setShopOpen(false);
                  }}
                  style={{
                    marginTop: 8, padding: '6px 10px', borderRadius: 4, border: '2px solid #183048',
                    background: canAfford ? '#48b868' : '#b8c4d0', color: canAfford ? '#ffffff' : '#586878',
                    fontWeight: 900, cursor: canAfford ? 'pointer' : 'not-allowed', fontFamily: 'monospace',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4
                  }}
                >
                  <span>{item.costPokecuartos} ₽</span>
                  {item.costRareCandies ? (
                    <>
                      <span>+ {item.costRareCandies}</span>
                      <img src={ICON_CANDY} alt="" width={16} height={16} />
                    </>
                  ) : null}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default App;