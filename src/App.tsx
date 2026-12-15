import React, { useEffect, useRef, useState } from 'react';
import { BUILDING_CATALOG, getCatalogItem } from './data/catalog';
import type { BuildingCatalogItem, GameState, PlacedBuilding } from './types/game';

const GRID_SIZE = 16;
const TILE_W = 64;
const TILE_H = 32;
const STORAGE_KEY = 'pokevilla_save_v1';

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
      lastCollectedAt: Date.now() - 10000, // listo para recoger al entrar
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
      // ignorar errores de lectura
    }
    return INITIAL_STATE;
  });

  const [selectedToBuild, setSelectedToBuild] = useState<BuildingCatalogItem | null>(null);
  const [shopOpen, setShopOpen] = useState(false);
  const [hoverTile, setHoverTile] = useState<{ gx: number; gy: number } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cameraRef = useRef({ x: 0, y: 120, zoom: 1.15 });
  const dragRef = useRef({ dragging: false, moved: false, startX: 0, startY: 0, camX: 0, camY: 0 });
  const stateRef = useRef(gameState);
  stateRef.current = gameState;

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 2600);
  };

  // Guardado automático
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(gameState));
    } catch {
      // ignorar
    }
  }, [gameState]);

  // Reloj de producción y movimiento de personajes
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
    if (gx < 0 || gy < 0 || gx + w > GRID_SIZE || gy + h > GRID_SIZE) return false;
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
    // Modo construcción
    if (selectedToBuild) {
      if (!isAreaFree(gx, gy, selectedToBuild.width, selectedToBuild.height, gameState.buildings)) {
        showToast('¡Espacio ocupado o fuera del terreno!');
        return;
      }
      if (gameState.pokecuartos < selectedToBuild.costPokecuartos) {
        showToast('No tienes suficientes Pokécuartos');
        return;
      }
      const candyCost = selectedToBuild.costRareCandies ?? 0;
      if (gameState.rareCandies < candyCost) {
        showToast('No tienes suficientes Caramelos Raros');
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
          showToast(`¡${selectedToBuild.unlocksCharacter.name} se ha unido a PokéVilla!`);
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

    // Modo recaudación al hacer clic sobre un edificio construido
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
            showToast(`+${item.incomeAmount} Pokécuartos · +${item.incomeXp} XP`);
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

  // Renderizado del Canvas Isométrico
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

      // Cielo de fondo
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(0, 0, width, height);

      ctx.save();
      ctx.translate(width / 2 + cam.x, cam.y);
      ctx.scale(cam.zoom, cam.zoom);

      // Dibujar cuadrícula de terreno
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        for (let gy = 0; gy < GRID_SIZE; gy++) {
          const pos = gridToIso(gx, gy);
          const isPath = gx === 5 || gy === 8;
          ctx.beginPath();
          ctx.moveTo(pos.x, pos.y);
          ctx.lineTo(pos.x + TILE_W / 2, pos.y + TILE_H / 2);
          ctx.lineTo(pos.x, pos.y + TILE_H);
          ctx.lineTo(pos.x - TILE_W / 2, pos.y + TILE_H / 2);
          ctx.closePath();

          ctx.fillStyle = isPath ? '#e7d5a8' : (gx + gy) % 2 === 0 ? '#4ade80' : '#22c55e';
          ctx.fill();
          ctx.strokeStyle = 'rgba(0,0,0,0.12)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      // Previsualización de construcción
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
            ctx.fillStyle = valid ? 'rgba(59, 130, 246, 0.55)' : 'rgba(239, 68, 68, 0.6)';
            ctx.fill();
          }
        }
      }

      // Ordenar edificios por profundidad isométrica
      const sortedBuildings = [...current.buildings].sort(
        (a, b) => a.gridX + a.gridY - (b.gridX + b.gridY)
      );

      for (const b of sortedBuildings) {
        const item = getCatalogItem(b.catalogId);
        if (!item) continue;

        const top = gridToIso(b.gridX, b.gridY);
        const right = gridToIso(b.gridX + item.width, b.gridY);
        const bottom = gridToIso(b.gridX + item.width, b.gridY + item.height);
        const left = gridToIso(b.gridX, b.gridY + item.height);
        const wallHeight = item.category === 'habitat' ? 12 : 34;

        // Cara izquierda
        ctx.beginPath();
        ctx.moveTo(left.x, left.y);
        ctx.lineTo(bottom.x, bottom.y);
        ctx.lineTo(bottom.x, bottom.y - wallHeight);
        ctx.lineTo(left.x, left.y - wallHeight);
        ctx.closePath();
        ctx.fillStyle = item.wallColor;
        ctx.fill();
        ctx.strokeStyle = '#1e293b';
        ctx.stroke();

        // Cara derecha (sombreada)
        ctx.beginPath();
        ctx.moveTo(bottom.x, bottom.y);
        ctx.lineTo(right.x, right.y);
        ctx.lineTo(right.x, right.y - wallHeight);
        ctx.lineTo(bottom.x, bottom.y - wallHeight);
        ctx.closePath();
        ctx.fillStyle = item.trimColor;
        ctx.fill();
        ctx.stroke();

        // Techo
        ctx.beginPath();
        ctx.moveTo(top.x, top.y - wallHeight);
        ctx.lineTo(right.x, right.y - wallHeight);
        ctx.lineTo(bottom.x, bottom.y - wallHeight);
        ctx.lineTo(left.x, left.y - wallHeight);
        ctx.closePath();
        ctx.fillStyle = item.roofColor;
        ctx.fill();
        ctx.stroke();

        // Icono flotante si está listo para recaudar
        const ready = (currentTime - b.lastCollectedAt) / 1000 >= item.cycleSeconds;
        if (ready) {
          const bounce = Math.sin(currentTime / 200) * 4;
          const centerX = (top.x + bottom.x) / 2;
          const centerY = top.y - wallHeight - 16 + bounce;

          ctx.beginPath();
          ctx.arc(centerX, centerY, 13, 0, Math.PI * 2);
          ctx.fillStyle = '#facc15';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#854d0e';
          ctx.stroke();

          ctx.fillStyle = '#713f12';
          ctx.font = 'bold 13px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('₽', centerX, centerY + 1);
        }
      }

      // Dibujar personajes y Pokémon paseando
      for (const char of current.characters) {
        const pos = gridToIso(char.x, char.y);
        // Sombra
        ctx.beginPath();
        ctx.ellipse(pos.x, pos.y + 8, 8, 4, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fill();

        // Cuerpo pixel-style
        ctx.fillStyle = char.spriteColor;
        ctx.fillRect(pos.x - 6, pos.y - 10, 12, 16);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(pos.x - 6, pos.y - 10, 12, 16);

        // Detalle superior
        ctx.fillStyle = char.accentColor;
        ctx.fillRect(pos.x - 4, pos.y - 13, 8, 4);

        // Etiqueta de nombre
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(char.name, pos.x, pos.y - 18);
      }

      ctx.restore();
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [selectedToBuild, hoverTile]);

  const screenToGrid = (clientX: number, clientY: number) => {
    const cam = cameraRef.current;
    const worldX = (clientX - window.innerWidth / 2 - cam.x) / cam.zoom;
    const worldY = (clientY - cam.y) / cam.zoom;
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
    cameraRef.current.zoom = Math.min(2.2, Math.max(0.6, cameraRef.current.zoom * factor));
  };

  const readyCount = gameState.buildings.filter((b) => {
    const item = getCatalogItem(b.catalogId);
    return item && (now - b.lastCollectedAt) / 1000 >= item.cycleSeconds;
  }).length;

  return (
    <div style={{ width: '100vw', height: '100vh', overflow: 'hidden', position: 'relative', fontFamily: 'system-ui, sans-serif', userSelect: 'none' }}>
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onWheel={handleWheel}
        style={{ display: 'block', cursor: selectedToBuild ? 'crosshair' : 'grab', touchAction: 'none' }}
      />

      {/* HUD Superior */}
      <div style={{
        position: 'absolute', top: 14, left: 14, right: 14,
        display: 'flex', justifyContent: 'space-between', alignItems: 'center', pointerEvents: 'none', gap: 8, flexWrap: 'wrap'
      }}>
        <div style={{
          background: 'rgba(15, 23, 42, 0.88)', color: '#fff', padding: '10px 16px',
          borderRadius: 14, display: 'flex', gap: 16, alignItems: 'center', boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
          border: '2px solid #facc15', pointerEvents: 'auto'
        }}>
          <div style={{ fontWeight: 800, fontSize: 16, color: '#facc15' }}>PokéVilla</div>
          <div>⭐ Nv. <strong>{gameState.level}</strong> ({gameState.xp}/{gameState.level * 100} XP)</div>
          <div>🟡 <strong>{gameState.pokecuartos}</strong> Pokécuartos</div>
          <div>🍬 <strong>{gameState.rareCandies}</strong> Caramelos Raros</div>
        </div>

        {readyCount > 0 && (
          <div style={{
            background: '#facc15', color: '#422006', fontWeight: 800, padding: '8px 14px',
            borderRadius: 12, boxShadow: '0 4px 10px rgba(0,0,0,0.25)'
          }}>
            ¡{readyCount} {readyCount === 1 ? 'edificio listo' : 'edificios listos'} para cobrar!
          </div>
        )}
      </div>

      {/* Aviso flotante */}
      {toast && (
        <div style={{
          position: 'absolute', top: 76, left: '50%', transform: 'translateX(-50%)',
          background: '#1e293b', color: '#f8fafc', padding: '8px 18px', borderRadius: 999,
          fontWeight: 600, fontSize: 14, boxShadow: '0 4px 14px rgba(0,0,0,0.35)', border: '1px solid #475569'
        }}>
          {toast}
        </div>
      )}

      {/* Barra de modo colocación */}
      {selectedToBuild && (
        <div style={{
          position: 'absolute', bottom: 90, left: '50%', transform: 'translateX(-50%)',
          background: '#0f172a', color: '#fff', padding: '10px 18px', borderRadius: 14,
          display: 'flex', gap: 12, alignItems: 'center', border: '2px solid #38bdf8'
        }}>
          <span>Haz clic en el césped para colocar: <strong>{selectedToBuild.name}</strong></span>
          <button
            onClick={() => setSelectedToBuild(null)}
            style={{ background: '#ef4444', color: '#fff', border: 'none', borderRadius: 8, padding: '6px 12px', cursor: 'pointer', fontWeight: 700 }}
          >
            Cancelar
          </button>
        </div>
      )}

      {/* Menú inferior estilo Tapped Out */}
      <div style={{
        position: 'absolute', bottom: 16, right: 16, display: 'flex', gap: 10
      }}>
        <button
          onClick={() => setShopOpen((o) => !o)}
          style={{
            background: '#ef4444', color: '#fff', border: '3px solid #fff', borderRadius: 16,
            padding: '12px 20px', fontSize: 16, fontWeight: 800, cursor: 'pointer',
            boxShadow: '0 6px 16px rgba(0,0,0,0.35)'
          }}
        >
          {shopOpen ? 'Cerrar Tienda' : '🏗️ Construir'}
        </button>
      </div>

      {/* Panel de Tienda */}
      {shopOpen && (
        <div style={{
          position: 'absolute', bottom: 82, left: 16, right: 16,
          background: 'rgba(15, 23, 42, 0.95)', borderRadius: 18, padding: 16,
          border: '2px solid #38bdf8', display: 'flex', gap: 12, overflowX: 'auto',
          boxShadow: '0 8px 24px rgba(0,0,0,0.45)'
        }}>
          {BUILDING_CATALOG.map((item) => {
            const canAfford =
              gameState.pokecuartos >= item.costPokecuartos &&
              gameState.rareCandies >= (item.costRareCandies ?? 0);
            return (
              <div
                key={item.id}
                style={{
                  minWidth: 210, background: '#1e293b', borderRadius: 14, padding: 12,
                  color: '#f8fafc', display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
                  border: '1px solid #334155'
                }}
              >
                <div>
                  <div style={{ fontWeight: 800, fontSize: 15, color: '#facc15' }}>{item.name}</div>
                  <div style={{ fontSize: 12, color: '#cbd5e1', margin: '4px 0 8px' }}>{item.description}</div>
                  <div style={{ fontSize: 12, color: '#86efac' }}>
                    Produce: +{item.incomeAmount} ₽ cada {item.cycleSeconds}s
                  </div>
                </div>
                <button
                  disabled={!canAfford}
                  onClick={() => {
                    setSelectedToBuild(item);
                    setShopOpen(false);
                  }}
                  style={{
                    marginTop: 10, padding: '8px 12px', borderRadius: 10, border: 'none',
                    background: canAfford ? '#22c55e' : '#475569', color: '#fff',
                    fontWeight: 800, cursor: canAfford ? 'pointer' : 'not-allowed'
                  }}
                >
                  Comprar: {item.costPokecuartos} ₽
                  {item.costRareCandies ? ` + ${item.costRareCandies} 🍬` : ''}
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