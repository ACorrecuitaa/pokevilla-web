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
const STORAGE_KEY = 'pokevilla_kanto_v3';

const ICON_POKEBALL = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/poke-ball.png';
const ICON_COIN = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/amulet-coin.png';
const ICON_CANDY = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/rare-candy.png';
const ICON_MAP = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/town-map.png';
const ICON_JOURNAL = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/vs-seeker.png';
const ICON_POKEDEX = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/poke-radar.png';

const PLATINUM_FRAME: React.CSSProperties = {
  background: '#f8f8f0',
  color: '#183048',
  border: '3px solid #183048',
  boxShadow: 'inset 0 0 0 3px #70a8d8, 0 4px 0 #102030',
  borderRadius: 6,
};

interface CharacterMeta {
  id: string;
  name: string;
  familyId: string;
  title: string;
  quote: string;
  unlockHint: string;
  avatarUrl: string;
}

interface CharacterFamily {
  id: string;
  name: string;
  rewardCoins: number;
  memberIds: string[];
}

const CHARACTER_FAMILIES: CharacterFamily[] = [
  {
    id: 'pioneros_kanto',
    name: 'Pioneros de Kanto',
    rewardCoins: 300,
    memberIds: ['nurse_joy', 'prof_oak'],
  },
  {
    id: 'iniciales_paleta',
    name: 'Trío de Pueblo Paleta',
    rewardCoins: 500,
    memberIds: ['bulbasaur', 'charmander', 'squirtle'],
  },
  {
    id: 'iconos_ruta',
    name: 'Iconos de Kanto',
    rewardCoins: 450,
    memberIds: ['pikachu', 'snorlax'],
  },
];

const CHARACTER_DEX: Record<string, CharacterMeta> = {
  nurse_joy: {
    id: 'nurse_joy',
    name: 'Enfermera Joy',
    familyId: 'pioneros_kanto',
    title: 'Guardiana de la Salud Pokémon',
    quote: '“¡Esperamos volver a verte pronto en el Centro Pokémon!”',
    unlockHint: 'Construye un Centro Pokémon',
    avatarUrl: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/potion.png',
  },
  prof_oak: {
    id: 'prof_oak',
    name: 'Prof. Oak',
    familyId: 'pioneros_kanto',
    title: 'Eminencia Pokémon de Pueblo Paleta',
    quote: '“¡Cada Pokémon guarda un misterio esperando ser descubierto!”',
    unlockHint: 'Construye el Lab. del Prof. Oak',
    avatarUrl: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/oaks-parcel.png',
  },
  bulbasaur: {
    id: 'bulbasaur',
    name: 'Bulbasaur',
    familyId: 'iniciales_paleta',
    title: 'N.º 001 · Pokémon Semilla',
    quote: '“¡Bulba-saur! Absorbe la luz del sol para revitalizar la pradera.”',
    unlockHint: 'Construye el Claro de Bulbasaur',
    avatarUrl: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/1.png',
  },
  charmander: {
    id: 'charmander',
    name: 'Charmander',
    familyId: 'iniciales_paleta',
    title: 'N.º 004 · Pokémon Lagartija',
    quote: '“¡Char-mander! La llama de su cola ilumina las noches de Kanto.”',
    unlockHint: 'Construye la Roca de Charmander',
    avatarUrl: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/4.png',
  },
  squirtle: {
    id: 'squirtle',
    name: 'Squirtle',
    familyId: 'iniciales_paleta',
    title: 'N.º 007 · Pokémon Tortuguita',
    quote: '“¡Squirtle-squirt! Patrulla los estanques con gafas de sol invisibles.”',
    unlockHint: 'Construye el Estanque de Squirtle',
    avatarUrl: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/7.png',
  },
  pikachu: {
    id: 'pikachu',
    name: 'Pikachu',
    familyId: 'iconos_ruta',
    title: 'N.º 025 · Pokémon Ratón Eléctrico',
    quote: '“¡Pika-pi! Siempre recargando energía entre las bayas del bosque.”',
    unlockHint: 'Construye el Bosque de Pikachu',
    avatarUrl: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/25.png',
  },
  snorlax: {
    id: 'snorlax',
    name: 'Snorlax',
    familyId: 'iconos_ruta',
    title: 'N.º 143 · Pokémon Dormilón',
    quote: '“Zzz... Solo se despierta si huele comida a tres rutas de distancia.”',
    unlockHint: 'Construye la Siesta de Snorlax',
    avatarUrl: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/143.png',
  },
};

interface DialogLine {
  speakerId: string;
  speakerName: string;
  text: string;
}

interface QuestDef {
  id: string;
  chapter: string;
  title: string;
  script: DialogLine[];
  objectiveText: string;
  target: number;
  rewardCoins: number;
  rewardCandies: number;
  getProgress: (state: GameState, stats: GameStats) => number;
}

interface GameStats {
  totalCollections: number;
  pokemonPets: number;
}

interface FloatingPopup {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  createdAt: number;
}

interface EmoteBubble {
  charId: string;
  text: string;
  expiresAt: number;
}

const KANTO_QUESTS: QuestDef[] = [
  {
    id: 'q_act1_center',
    chapter: 'ACTO I · EL NUEVO PUEBLO',
    title: '¡Faltan suministros en Kanto!',
    script: [
      {
        speakerId: 'nurse_joy',
        speakerName: 'Enfermera Joy',
        text: 'Tras la última tormenta en la Ruta 1, los entrenadores necesitan un refugio seguro.',
      },
      {
        speakerId: 'nurse_joy',
        speakerName: 'Enfermera Joy',
        text: 'El Centro Pokémon ya está operativo. ¡Recauda sus primeros fondos para financiar la reconstrucción!',
      },
    ],
    objectiveText: 'Recauda Pokécuartos del Centro Pokémon 2 veces',
    target: 2,
    rewardCoins: 140,
    rewardCandies: 1,
    getProgress: (_s, stats) => stats.totalCollections,
  },
  {
    id: 'q_act1_oak',
    chapter: 'ACTO I · EL NUEVO PUEBLO',
    title: 'Una llamada desde Pueblo Paleta',
    script: [
      {
        speakerId: 'nurse_joy',
        speakerName: 'Enfermera Joy',
        text: 'El Profesor Oak me ha llamado por el Pokégear: ¡quiere trasladar su investigación aquí!',
      },
      {
        speakerId: 'prof_oak',
        speakerName: 'Prof. Oak',
        text: '¡Exacto! Necesito un laboratorio con molino de viento para estudiar el ecosistema de esta villa.',
      },
    ],
    objectiveText: 'Construye el Lab. del Prof. Oak',
    target: 1,
    rewardCoins: 220,
    rewardCandies: 2,
    getProgress: (s) => s.buildings.filter((b) => b.catalogId === 'oak_lab').length,
  },
  {
    id: 'q_act2_bond',
    chapter: 'ACTO II · VÍNCULO ENTRENADOR',
    title: 'El secreto de los Pokémon felices',
    script: [
      {
        speakerId: 'prof_oak',
        speakerName: 'Prof. Oak',
        text: '¡Magnífico laboratorio! Ahora escucha: en Kanto un pueblo no crece solo con ladrillos.',
      },
      {
        speakerId: 'nurse_joy',
        speakerName: 'Enfermera Joy',
        text: 'Cuando los habitantes y Pokémon reciben cariño, trabajan con el doble de alegría. ¡Salúdalos!',
      },
    ],
    objectiveText: 'Toca y saluda a personajes o Pokémon 3 veces',
    target: 3,
    rewardCoins: 160,
    rewardCandies: 1,
    getProgress: (_s, stats) => stats.pokemonPets,
  },
  {
    id: 'q_act2_starters',
    chapter: 'ACTO II · VÍNCULO ENTRENADOR',
    title: 'El reencuentro de los 3 Iniciales',
    script: [
      {
        speakerId: 'prof_oak',
        speakerName: 'Prof. Oak',
        text: 'He traído tres Poké Balls muy especiales desde Pueblo Paleta: Bulbasaur, Charmander y Squirtle.',
      },
      {
        speakerId: 'nurse_joy',
        speakerName: 'Enfermera Joy',
        text: '¡Qué emoción! Preparemos sus hábitats naturales para desbloquear al trío completo en la Pokédex.',
      },
    ],
    objectiveText: 'Desbloquea a Bulbasaur, Charmander y Squirtle',
    target: 3,
    rewardCoins: 500,
    rewardCandies: 4,
    getProgress: (s) => {
      const ids = new Set(s.characters.map((c) => c.id));
      let count = 0;
      if (ids.has('bulbasaur')) count++;
      if (ids.has('charmander')) count++;
      if (ids.has('squirtle')) count++;
      return count;
    },
  },
  {
    id: 'q_act3_snorlax',
    chapter: 'ACTO III · EL GIGANTE DORMIDO',
    title: '¿Quién ronca en el camino?',
    script: [
      {
        speakerId: 'prof_oak',
        speakerName: 'Prof. Oak',
        text: '¿Oyes ese temblor? ¡Un Snorlax salvaje quiere instalarse en nuestra villa!',
      },
      {
        speakerId: 'nurse_joy',
        speakerName: 'Enfermera Joy',
        text: 'Mientras no bloquee la puerta del Centro Pokémon, será el mejor guardián de Kanto.',
      },
    ],
    objectiveText: 'Desbloquea a Snorlax construyendo su zona de siesta',
    target: 1,
    rewardCoins: 600,
    rewardCandies: 5,
    getProgress: (s) => (s.characters.some((c) => c.id === 'snorlax') ? 1 : 0),
  },
];

const BANTER_PAIRS: Record<string, [string, string]> = {
  'nurse_joy|prof_oak': ['¡No trabajes tanto, Oak!', '¡Solo un estudio más, Joy!'],
  'bulbasaur|charmander': ['¡Bulba-bulba!', '¡Char! ¡Cuidado con la cola!'],
  'charmander|squirtle': ['¡Char-char!', '¡Squirtle-squirt! 😎'],
  'pikachu|prof_oak': ['¡Pika-pi! ⚡', '¡Ajá! ¡Qué buena energía!'],
  'snorlax|nurse_joy': ['Zzz... ¿Hay bayas?', '¡Hora de tu chequeo, Snorlax!'],
};

function playRetroSound(type: 'coin' | 'build' | 'pet' | 'levelup' | 'unlock') {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    osc.type = 'square';

    if (type === 'coin') {
      osc.frequency.setValueAtTime(987.77, now);
      osc.frequency.setValueAtTime(1318.51, now + 0.08);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.start(now);
      osc.stop(now + 0.28);
    } else if (type === 'build') {
      osc.frequency.setValueAtTime(330, now);
      osc.frequency.setValueAtTime(440, now + 0.07);
      osc.frequency.setValueAtTime(659.25, now + 0.14);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
    } else if (type === 'pet') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.setValueAtTime(880, now + 0.06);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.start(now);
      osc.stop(now + 0.2);
    } else if (type === 'unlock') {
      // Fanfarria clásica de captura / personaje desbloqueado
      const notes = [523.25, 523.25, 523.25, 659.25, 587.33, 659.25, 783.99];
      const times = [0, 0.1, 0.2, 0.32, 0.46, 0.56, 0.68];
      notes.forEach((freq, i) => osc.frequency.setValueAtTime(freq, now + times[i]));
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
      osc.start(now);
      osc.stop(now + 0.95);
    } else if (type === 'levelup') {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => osc.frequency.setValueAtTime(freq, now + i * 0.09));
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.start(now);
      osc.stop(now + 0.45);
    }
  } catch {
    // ignorar
  }
}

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

  const [stats, setStats] = useState<GameStats>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_stats`);
      if (saved) return JSON.parse(saved) as GameStats;
    } catch {
      // ignorar
    }
    return { totalCollections: 0, pokemonPets: 0 };
  });

  const [completedQuests, setCompletedQuests] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_quests`);
      if (saved) return JSON.parse(saved) as string[];
    } catch {
      // ignorar
    }
    return [];
  });

  const [claimedFamilies, setClaimedFamilies] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_families`);
      if (saved) return JSON.parse(saved) as string[];
    } catch {
      // ignorar
    }
    return [];
  });

  const [selectedToBuild, setSelectedToBuild] = useState<BuildingCatalogItem | null>(null);
  const [shopOpen, setShopOpen] = useState(false);
  const [questOpen, setQuestOpen] = useState(false);
  const [dexOpen, setDexOpen] = useState(false);
  const [dialogStep, setDialogStep] = useState(0);
  const [unlockedModalChar, setUnlockedModalChar] = useState<CharacterMeta | null>(null);
  const [hoverTile, setHoverTile] = useState<{ gx: number; gy: number } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cameraRef = useRef({ x: 0, y: 120, zoom: 1.25 });
  const dragRef = useRef({ dragging: false, moved: false, startX: 0, startY: 0, camX: 0, camY: 0 });
  const popupsRef = useRef<FloatingPopup[]>([]);
  const emotesRef = useRef<EmoteBubble[]>([]);
  const lastBanterRef = useRef(0);
  const stateRef = useRef(gameState);
  stateRef.current = gameState;

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 2600);
  };

  const addFloatingPopup = (worldX: number, worldY: number, text: string, color = '#facc15') => {
    popupsRef.current.push({
      id: Date.now() + Math.random(),
      x: worldX,
      y: worldY,
      text,
      color,
      createdAt: Date.now(),
    });
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(gameState));
      localStorage.setItem(`${STORAGE_KEY}_stats`, JSON.stringify(stats));
      localStorage.setItem(`${STORAGE_KEY}_quests`, JSON.stringify(completedQuests));
      localStorage.setItem(`${STORAGE_KEY}_families`, JSON.stringify(claimedFamilies));
    } catch {
      // ignorar
    }
  }, [gameState, stats, completedQuests, claimedFamilies]);

  // Movimiento de personajes + charlas espontáneas cuando se cruzan
  useEffect(() => {
    const interval = setInterval(() => {
      const t = Date.now();
      setNow(t);
      setGameState((prev) => {
        // Comprobar si dos personajes cercanos entablan diálogo espontáneo
        if (t - lastBanterRef.current > 9000 && prev.characters.length >= 2) {
          for (let i = 0; i < prev.characters.length; i++) {
            for (let j = i + 1; j < prev.characters.length; j++) {
              const a = prev.characters[i];
              const b = prev.characters[j];
              if (Math.hypot(a.x - b.x, a.y - b.y) < 1.35) {
                const key1 = `${a.id}|${b.id}`;
                const key2 = `${b.id}|${a.id}`;
                const pair = BANTER_PAIRS[key1] ?? (BANTER_PAIRS[key2] ? [BANTER_PAIRS[key2][1], BANTER_PAIRS[key2][0]] : null);
                if (pair) {
                  lastBanterRef.current = t;
                  emotesRef.current = [
                    ...emotesRef.current.filter((e) => e.charId !== a.id && e.charId !== b.id),
                    { charId: a.id, text: pair[0], expiresAt: t + 3200 },
                    { charId: b.id, text: pair[1], expiresAt: t + 3200 },
                  ];
                }
              }
            }
          }
        }

        return {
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
        };
      });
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

  const handleWorldClick = (worldX: number, worldY: number, gx: number, gy: number) => {
    // 1. Modo construcción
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

      const pos = gridToIso(gx + selectedToBuild.width / 2, gy + selectedToBuild.height / 2);
      addFloatingPopup(pos.x, pos.y - 24, `¡${selectedToBuild.name}!`, '#38bdf8');

      const newBuilding: PlacedBuilding = {
        uid: `${selectedToBuild.id}-${Date.now()}`,
        catalogId: selectedToBuild.id,
        gridX: gx,
        gridY: gy,
        lastCollectedAt: Date.now(),
      };

      const unlockId = selectedToBuild.unlocksCharacter?.id;
      const isNewCharacter = Boolean(unlockId && !gameState.characters.some((c) => c.id === unlockId));

      if (isNewCharacter && unlockId && CHARACTER_DEX[unlockId]) {
        playRetroSound('unlock');
        setUnlockedModalChar(CHARACTER_DEX[unlockId]);
      } else {
        playRetroSound('build');
        showToast(`¡${selectedToBuild.name} construido!`);
      }

      setGameState((prev) => {
        const nextChars = [...prev.characters];
        if (isNewCharacter && selectedToBuild.unlocksCharacter) {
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

    // 2. Saludar a un Pokémon o personaje (solo hay 1 único de cada especie/personaje)
    const clickedChar = gameState.characters.find((char) => {
      const cPos = gridToIso(char.x, char.y);
      return Math.hypot(worldX - cPos.x, worldY - (cPos.y - 18)) < 26;
    });

    if (clickedChar) {
      playRetroSound('pet');
      const linesByChar: Record<string, string[]> = {
        nurse_joy: ['¡Hola! ¿Tu equipo está sano?', '¡La villa queda preciosa!'],
        prof_oak: ['¡Fascinante progreso!', '¡Reúne a toda la Pokédex!'],
        bulbasaur: ['¡Bulba-saur! 🌿', '❤️ ¡Feliz al sol!'],
        charmander: ['¡Char-mander! 🔥', '✨ ¡Cola encendida!'],
        squirtle: ['¡Squirtle! 💧', '😎 ¡Todo bajo control!'],
        pikachu: ['¡Pika-pi! ⚡', '❤️ ¡Pika-pikachu!'],
        snorlax: ['Zzz... ¿Ya es hora de comer?', '💤 *Ronquido feliz*'],
      };
      const pool = linesByChar[clickedChar.id] ?? ['❤️ ¡Genial!'];
      const chosen = pool[Math.floor(Math.random() * pool.length)];

      emotesRef.current = [
        ...emotesRef.current.filter((e) => e.charId !== clickedChar.id),
        { charId: clickedChar.id, text: chosen, expiresAt: Date.now() + 2400 },
      ];
      const cPos = gridToIso(clickedChar.x, clickedChar.y);
      addFloatingPopup(cPos.x, cPos.y - 45, '+5 ₽', '#86efac');
      setStats((prev) => ({ ...prev, pokemonPets: prev.pokemonPets + 1 }));
      setGameState((prev) => ({
        ...prev,
        pokecuartos: prev.pokecuartos + 5,
        characters: prev.characters.map((c) =>
          c.id === clickedChar.id ? { ...c, targetX: c.x, targetY: c.y } : c
        ),
      }));
      return;
    }

    // 3. Recaudar edificio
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
        const bPos = gridToIso(clickedBuilding.gridX + item.width / 2, clickedBuilding.gridY + item.height / 2);
        addFloatingPopup(bPos.x, bPos.y - 34, `+${item.incomeAmount} ₽ · +${item.incomeXp} EXP`, '#fef08a');
        setStats((prev) => ({ ...prev, totalCollections: prev.totalCollections + 1 }));

        setGameState((prev) => {
          const nextXp = prev.xp + item.incomeXp;
          const xpForNext = prev.level * 100;
          const leveledUp = nextXp >= xpForNext;
          if (leveledUp) {
            playRetroSound('levelup');
            showToast(`¡Subiste al Nivel ${prev.level + 1}! +1 Caramelo Raro`);
          } else {
            playRetroSound('coin');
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

  const activeQuest = KANTO_QUESTS.find((q) => !completedQuests.includes(q.id)) ?? null;
  const activeQuestProgress = activeQuest ? Math.min(activeQuest.target, activeQuest.getProgress(gameState, stats)) : 0;
  const isQuestReady = activeQuest !== null && activeQuestProgress >= activeQuest.target;

  const claimActiveQuest = () => {
    if (!activeQuest || !isQuestReady) return;
    playRetroSound('levelup');
    setCompletedQuests((prev) => [...prev, activeQuest.id]);
    setDialogStep(0);
    setGameState((prev) => ({
      ...prev,
      pokecuartos: prev.pokecuartos + activeQuest.rewardCoins,
      rareCandies: prev.rareCandies + activeQuest.rewardCandies,
    }));
    showToast(`¡Misión completada! +${activeQuest.rewardCoins} ₽ y +${activeQuest.rewardCandies} Caramelos`);
  };

  const claimFamilyReward = (fam: CharacterFamily) => {
    if (claimedFamilies.includes(fam.id)) return;
    playRetroSound('unlock');
    setClaimedFamilies((prev) => [...prev, fam.id]);
    setGameState((prev) => ({
      ...prev,
      pokecuartos: prev.pokecuartos + fam.rewardCoins,
    }));
    showToast(`¡Colección "${fam.name}" completada! +${fam.rewardCoins} ₽`);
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
      emotesRef.current = emotesRef.current.filter((e) => e.expiresAt > currentTime);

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

          // Bocadillo de diálogo / emoción sobre el personaje
          const emote = emotesRef.current.find((e) => e.charId === entry.char.id);
          if (emote) {
            ctx.font = 'bold 10px monospace';
            const bw = Math.max(36, ctx.measureText(emote.text).width + 14);
            ctx.fillStyle = '#f8f8f0';
            ctx.strokeStyle = '#183048';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.roundRect(pos.x - bw / 2, pos.y - 84, bw, 20, 6);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#183048';
            ctx.textAlign = 'center';
            ctx.fillText(emote.text, pos.x, pos.y - 71);
          }
        }
      }

      popupsRef.current = popupsRef.current.filter((p) => currentTime - p.createdAt < 1100);
      for (const p of popupsRef.current) {
        const progress = (currentTime - p.createdAt) / 1100;
        const py = p.y - progress * 34;
        ctx.save();
        ctx.globalAlpha = 1 - progress;
        ctx.font = '900 13px monospace';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#183048';
        ctx.lineWidth = 3.5;
        ctx.strokeText(p.text, p.x, py);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, py);
        ctx.restore();
      }

      ctx.restore();
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [selectedToBuild, hoverTile]);

  const screenToWorld = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    const rect = canvas ? canvas.getBoundingClientRect() : { left: 0, top: 0, width: window.innerWidth };
    const cam = cameraRef.current;
    const worldX = (clientX - rect.left - rect.width / 2 - cam.x) / cam.zoom;
    const worldY = (clientY - rect.top - cam.y) / cam.zoom;
    return { worldX, worldY, ...isoToGrid(worldX, worldY) };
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
    const pos = screenToWorld(e.clientX, e.clientY);
    if (pos.gx >= 0 && pos.gx < GRID_SIZE && pos.gy >= 0 && pos.gy < GRID_SIZE) {
      setHoverTile({ gx: pos.gx, gy: pos.gy });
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
      const pos = screenToWorld(e.clientX, e.clientY);
      handleWorldClick(pos.worldX, pos.worldY, pos.gx, pos.gy);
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

  const unlockedIds = new Set(gameState.characters.map((c) => c.id));
  const unlockedModalFamily = unlockedModalChar
    ? CHARACTER_FAMILIES.find((f) => f.id === unlockedModalChar.familyId) ?? null
    : null;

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

      {/* HUD Superior estilo Pokémon */}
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

      {/* Aviso flotante */}
      {toast && (
        <div style={{
          position: 'absolute', top: 72, left: '50%', transform: 'translateX(-50%)',
          ...PLATINUM_FRAME,
          padding: '8px 20px', fontWeight: 800, fontSize: 13
        }}>
          ▶ {toast}
        </div>
      )}

      {/* POP-UP TRIUNFAL ESTILO TAPPED OUT AL DESBLOQUEAR PERSONAJE NUEVO */}
      {unlockedModalChar && (
        <div style={{
          position: 'absolute', inset: 0, background: 'rgba(16, 32, 48, 0.72)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 16
        }}>
          <div style={{
            ...PLATINUM_FRAME,
            maxWidth: 440, width: '100%', padding: 20, textAlign: 'center',
            background: 'linear-gradient(180deg, #fffdf2 0%, #eef6fc 100%)'
          }}>
            <div style={{
              background: '#c82038', color: '#fff', fontWeight: 900, fontSize: 12,
              padding: '4px 12px', borderRadius: 4, display: 'inline-block', marginBottom: 10
            }}>
              ★ ¡NUEVO HABITANTE DESBLOQUEADO! ★
            </div>

            <div style={{
              width: 112, height: 112, margin: '4px auto 10px', borderRadius: '50%',
              background: 'radial-gradient(circle, #fef08a 0%, #bae6fd 70%, transparent 72%)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', border: '3px solid #183048'
            }}>
              <img src={unlockedModalChar.avatarUrl} alt={unlockedModalChar.name} width={84} height={84} />
            </div>

            <div style={{ fontSize: 22, fontWeight: 900, color: '#183048' }}>
              {unlockedModalChar.name.toUpperCase()}
            </div>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#2878c8', marginBottom: 8 }}>
              {unlockedModalChar.title}
            </div>
            <div style={{
              fontSize: 12, fontStyle: 'italic', background: '#ffffff', padding: '8px 12px',
              borderRadius: 4, border: '2px solid #70a8d8', marginBottom: 14
            }}>
              {unlockedModalChar.quote}
            </div>

            {/* Familia / Colección estilo Tapped Out */}
            {unlockedModalFamily && (
              <div style={{
                background: '#e2eef8', padding: 10, borderRadius: 6, border: '2px solid #183048', marginBottom: 14
              }}>
                <div style={{ fontSize: 11, fontWeight: 900, color: '#183048', marginBottom: 8 }}>
                  COLECCIÓN: {unlockedModalFamily.name.toUpperCase()} (
                  {unlockedModalFamily.memberIds.filter((id) => unlockedIds.has(id)).length}/
                  {unlockedModalFamily.memberIds.length})
                </div>
                <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
                  {unlockedModalFamily.memberIds.map((mId) => {
                    const m = CHARACTER_DEX[mId];
                    const hasIt = unlockedIds.has(mId);
                    return (
                      <div key={mId} style={{
                        width: 78, padding: 6, borderRadius: 4,
                        background: hasIt ? '#ffffff' : '#cbd5e1',
                        border: mId === unlockedModalChar.id ? '2px solid #c82038' : '2px solid #70a8d8',
                        opacity: hasIt ? 1 : 0.65
                      }}>
                        <img
                          src={m.avatarUrl}
                          alt={m.name}
                          width={40}
                          height={40}
                          style={{ filter: hasIt ? 'none' : 'brightness(0)' }}
                        />
                        <div style={{ fontSize: 10, fontWeight: 800, marginTop: 2 }}>
                          {hasIt ? m.name : '???'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <button
              onClick={() => setUnlockedModalChar(null)}
              style={{
                width: '100%', padding: '10px', borderRadius: 4, border: '2px solid #183048',
                background: '#48b868', color: '#ffffff', fontWeight: 900, fontSize: 14,
                cursor: 'pointer', fontFamily: 'monospace'
              }}
            >
              ▶ ¡GENIAL! CONTINUAR
            </button>
          </div>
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

      {/* Botones inferiores izquierda: Misiones + Colecciones */}
      <div style={{ position: 'absolute', bottom: 14, left: 14, display: 'flex', gap: 10 }}>
        <button
          onClick={() => {
            setQuestOpen((o) => !o);
            setShopOpen(false);
            setDexOpen(false);
            setDialogStep(0);
          }}
          style={{
            ...PLATINUM_FRAME,
            background: isQuestReady ? '#fef08a' : questOpen ? '#e0f2fe' : '#f8f8f0',
            padding: '10px 14px', fontSize: 13, fontWeight: 900, cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: 6, fontFamily: 'monospace'
          }}
        >
          <img src={ICON_JOURNAL} alt="" width={22} height={22} />
          <span>{isQuestReady ? '¡MISIÓN LISTA!' : 'HISTORIA'}</span>
        </button>

        <button
          onClick={() => {
            setDexOpen((o) => !o);
            setShopOpen(false);
            setQuestOpen(false);
          }}
          style={{
            ...PLATINUM_FRAME,
            background: dexOpen ? '#e0f2fe' : '#f8f8f0',
            padding: '10px 14px', fontSize: 13, fontWeight: 900, cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: 6, fontFamily: 'monospace'
          }}
        >
          <img src={ICON_POKEDEX} alt="" width={22} height={22} />
          <span>FAMILIAS ({unlockedIds.size}/{Object.keys(CHARACTER_DEX).length})</span>
        </button>
      </div>

      {/* Panel de Historia con Diálogos entre personajes */}
      {questOpen && (
        <div style={{
          position: 'absolute', bottom: 76, left: 14, maxWidth: 450, width: 'calc(100vw - 28px)',
          ...PLATINUM_FRAME,
          padding: 16
        }}>
          {activeQuest ? (
            <>
              <div style={{ fontSize: 11, fontWeight: 900, color: '#2878c8' }}>{activeQuest.chapter}</div>
              <div style={{ fontWeight: 900, fontSize: 15, color: '#c82038', marginBottom: 10 }}>
                {activeQuest.title}
              </div>

              {/* Caja de diálogo de personaje */}
              {(() => {
                const line = activeQuest.script[Math.min(dialogStep, activeQuest.script.length - 1)];
                const speakerMeta = CHARACTER_DEX[line.speakerId];
                return (
                  <div style={{
                    display: 'flex', gap: 10, alignItems: 'center', background: '#ffffff',
                    padding: 10, borderRadius: 6, border: '2px solid #70a8d8', marginBottom: 10
                  }}>
                    {speakerMeta && (
                      <img src={speakerMeta.avatarUrl} alt={line.speakerName} width={44} height={44} />
                    )}
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 900, fontSize: 12, color: '#183048' }}>{line.speakerName}:</div>
                      <div style={{ fontSize: 12, color: '#183048', lineHeight: 1.35 }}>“{line.text}”</div>
                    </div>
                  </div>
                );
              })()}

              {dialogStep < activeQuest.script.length - 1 ? (
                <button
                  onClick={() => setDialogStep((s) => s + 1)}
                  style={{
                    width: '100%', padding: '7px', borderRadius: 4, border: '2px solid #183048',
                    background: '#38bdf8', color: '#ffffff', fontWeight: 900, cursor: 'pointer', fontFamily: 'monospace'
                  }}
                >
                  SIGUIENTE DIÁLOGO ▶
                </button>
              ) : (
                <>
                  <div style={{ fontSize: 12, fontWeight: 800, background: '#eef4f8', padding: '6px 10px', borderRadius: 4 }}>
                    <div>Objetivo: {activeQuest.objectiveText}</div>
                    <div style={{ marginTop: 4, display: 'flex', justifyContent: 'space-between', color: '#187838' }}>
                      <span>Progreso: {activeQuestProgress} / {activeQuest.target}</span>
                      <span>Premio: {activeQuest.rewardCoins} ₽ + {activeQuest.rewardCandies} 🍬</span>
                    </div>
                  </div>
                  {isQuestReady && (
                    <button
                      onClick={claimActiveQuest}
                      style={{
                        marginTop: 10, width: '100%', padding: '8px', borderRadius: 4, border: '2px solid #183048',
                        background: '#48b868', color: '#ffffff', fontWeight: 900, cursor: 'pointer', fontFamily: 'monospace'
                      }}
                    >
                      ▶ RECLAMAR RECOMPENSA
                    </button>
                  )}
                </>
              )}
            </>
          ) : (
            <div style={{ fontWeight: 800, fontSize: 13 }}>
              ▶ ¡Has completado todos los capítulos actuales de Kanto! Sigue ampliando tu villa.
            </div>
          )}
        </div>
      )}

      {/* Panel de Familias / Colecciones estilo Tapped Out */}
      {dexOpen && (
        <div style={{
          position: 'absolute', bottom: 76, left: 14, right: 14, maxHeight: '62vh', overflowY: 'auto',
          ...PLATINUM_FRAME,
          padding: 16
        }}>
          <div style={{ fontWeight: 900, fontSize: 15, color: '#c82038', marginBottom: 12 }}>
            ▶ COLECCIONES DE HABITANTES DE KANTO (1 ÚNICO POR ESPECIE)
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
            {CHARACTER_FAMILIES.map((fam) => {
              const unlockedInFam = fam.memberIds.filter((id) => unlockedIds.has(id)).length;
              const complete = unlockedInFam === fam.memberIds.length;
              const claimed = claimedFamilies.includes(fam.id);
              return (
                <div key={fam.id} style={{
                  background: '#eef4f8', border: '2px solid #70a8d8', borderRadius: 6, padding: 10
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 900, fontSize: 13, marginBottom: 8 }}>
                    <span>{fam.name}</span>
                    <span>{unlockedInFam}/{fam.memberIds.length}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginBottom: 8 }}>
                    {fam.memberIds.map((mId) => {
                      const m = CHARACTER_DEX[mId];
                      const hasIt = unlockedIds.has(mId);
                      return (
                        <div key={mId} title={hasIt ? m.quote : m.unlockHint} style={{
                          flex: 1, textAlign: 'center', padding: 6, borderRadius: 4,
                          background: hasIt ? '#ffffff' : '#cbd5e1', border: '2px solid #183048'
                        }}>
                          <img
                            src={m.avatarUrl}
                            alt={m.name}
                            width={42}
                            height={42}
                            style={{ filter: hasIt ? 'none' : 'brightness(0)' }}
                          />
                          <div style={{ fontSize: 10, fontWeight: 900, marginTop: 2 }}>
                            {hasIt ? m.name : '???'}
                          </div>
                          {!hasIt && (
                            <div style={{ fontSize: 9, color: '#475569' }}>{m.unlockHint}</div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  {complete && !claimed && (
                    <button
                      onClick={() => claimFamilyReward(fam)}
                      style={{
                        width: '100%', padding: '6px', borderRadius: 4, border: '2px solid #183048',
                        background: '#facc15', color: '#183048', fontWeight: 900, cursor: 'pointer', fontFamily: 'monospace'
                      }}
                    >
                      ★ COBRAR BONUS COLECCIÓN (+{fam.rewardCoins} ₽)
                    </button>
                  )}
                  {claimed && (
                    <div style={{ textAlign: 'center', fontSize: 11, fontWeight: 900, color: '#187838' }}>
                      ✓ COLECCIÓN COMPLETADA
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Botón Construir abajo a la derecha */}
      <div style={{ position: 'absolute', bottom: 14, right: 14 }}>
        <button
          onClick={() => {
            setShopOpen((o) => !o);
            setQuestOpen(false);
            setDexOpen(false);
          }}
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
            const charAlreadyUnlocked = item.unlocksCharacter
              ? unlockedIds.has(item.unlocksCharacter.id)
              : false;
            return (
              <div
                key={item.id}
                style={{
                  minWidth: 220, background: '#eef4f8', borderRadius: 4, padding: 10,
                  color: '#183048', display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
                  border: '2px solid #70a8d8'
                }}
              >
                <div>
                  <div style={{ fontWeight: 900, fontSize: 14, color: '#183048' }}>▶ {item.name}</div>
                  <div style={{ fontSize: 11, color: '#385068', margin: '4px 0 6px' }}>{item.description}</div>
                  {item.unlocksCharacter && (
                    <div style={{
                      fontSize: 10, fontWeight: 800, marginBottom: 6,
                      color: charAlreadyUnlocked ? '#64748b' : '#c82038'
                    }}>
                      {charAlreadyUnlocked
                        ? `✓ ${item.unlocksCharacter.name} ya vive aquí`
                        : `★ Desbloquea a ${item.unlocksCharacter.name}`}
                    </div>
                  )}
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