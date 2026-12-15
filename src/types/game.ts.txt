export type BuildingCategory = 'building' | 'habitat' | 'decoration';

export interface BuildingCatalogItem {
  id: string;
  name: string;
  description: string;
  category: BuildingCategory;
  costPokecuartos: number;
  costRareCandies?: number;
  width: number;  // casillas en eje X
  height: number; // casillas en eje Y
  incomeAmount: number;
  incomeXp: number;
  cycleSeconds: number;
  unlocksCharacter?: {
    id: string;
    name: string;
    spriteColor: string;
    accentColor: string;
  };
  roofColor: string;
  wallColor: string;
  trimColor: string;
}

export interface PlacedBuilding {
  uid: string;
  catalogId: string;
  gridX: number;
  gridY: number;
  lastCollectedAt: number; // timestamp en ms
}

export interface VillaCharacter {
  id: string;
  name: string;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  spriteColor: string;
  accentColor: string;
}

export interface GameState {
  pokecuartos: number;
  rareCandies: number;
  xp: number;
  level: number;
  buildings: PlacedBuilding[];
  characters: VillaCharacter[];
}