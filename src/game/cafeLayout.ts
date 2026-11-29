import type { CafeZone, Direction } from '../types/cafe';

export const TILE_SIZE = 16;
export const MAP_COLS = 58;
export const MAP_ROWS = 36;
export const WORLD_WIDTH = MAP_COLS * TILE_SIZE; // 928
export const WORLD_HEIGHT = MAP_ROWS * TILE_SIZE; // 576

export interface SeatDef {
  id: string;
  tableId: string;
  zone: CafeZone;
  label: string;
  tileX: number;
  tileY: number;
  facing: Direction;
  chairFrame: number; // 0=right, 1=left, 2=up, 3=down
}

export interface TableDef {
  id: string;
  zone: CafeZone;
  tileX: number;
  tileY: number;
}

export type InteractableKind =
  | 'counter'
  | 'memories'
  | 'games'
  | 'jukebox'
  | 'fireplace'
  | 'mailbox'
  | 'wishboard'
  | 'map'
  | 'movie_screen'
  | 'garden_pond'
  | 'pet';

export interface InteractableDef {
  id: string;
  kind: InteractableKind;
  label: string;
  hint: string;
  tileX: number;
  tileY: number;
  radiusPx: number;
}

export const CAFE_TABLES: TableDef[] = [
  { id: 'table_window', zone: 'window_seating', tileX: 6.5, tileY: 9.0 },
  { id: 'table_main_a', zone: 'main_seating', tileX: 15.5, tileY: 13.5 },
  { id: 'table_main_b', zone: 'main_seating', tileX: 26.5, tileY: 14.5 },
  { id: 'table_game', zone: 'game_nook', tileX: 6.5, tileY: 16.5 },
  { id: 'table_fire', zone: 'fireplace', tileX: 35.5, tileY: 14.5 },
  { id: 'table_terrace', zone: 'terrace', tileX: 21.5, tileY: 23.2 },
  { id: 'table_library', zone: 'secret_library', tileX: 50.0, tileY: 11.5 },
  { id: 'table_garden', zone: 'secret_garden', tileX: 7.5, tileY: 27.5 },
  { id: 'table_movie', zone: 'movie_room', tileX: 46.0, tileY: 29.0 },
];

export const CAFE_SEATS: SeatDef[] = [
  // Rainy Window Corner
  { id: 'seat_window_1', tableId: 'table_window', zone: 'window_seating', label: 'Window Armchair (Left)', tileX: 4.5, tileY: 9.0, facing: 'right', chairFrame: 0 },
  { id: 'seat_window_2', tableId: 'table_window', zone: 'window_seating', label: 'Window Armchair (Right)', tileX: 8.5, tileY: 9.0, facing: 'left', chairFrame: 1 },

  // Main Seating Table A
  { id: 'seat_main_a1', tableId: 'table_main_a', zone: 'main_seating', label: 'Café Table A', tileX: 13.5, tileY: 13.5, facing: 'right', chairFrame: 0 },
  { id: 'seat_main_a2', tableId: 'table_main_a', zone: 'main_seating', label: 'Café Table A', tileX: 17.5, tileY: 13.5, facing: 'left', chairFrame: 1 },

  // Main Seating Table B
  { id: 'seat_main_b1', tableId: 'table_main_b', zone: 'main_seating', label: 'Café Table B', tileX: 24.5, tileY: 14.5, facing: 'right', chairFrame: 0 },
  { id: 'seat_main_b2', tableId: 'table_main_b', zone: 'main_seating', label: 'Café Table B', tileX: 28.5, tileY: 14.5, facing: 'left', chairFrame: 1 },

  // Board Game Nook
  { id: 'seat_game_1', tableId: 'table_game', zone: 'game_nook', label: 'Game Table', tileX: 4.5, tileY: 16.5, facing: 'right', chairFrame: 0 },
  { id: 'seat_game_2', tableId: 'table_game', zone: 'game_nook', label: 'Game Table', tileX: 8.5, tileY: 16.5, facing: 'left', chairFrame: 1 },

  // Fireplace Hearth Chairs
  { id: 'seat_fire_1', tableId: 'table_fire', zone: 'fireplace', label: 'Fireside Seat', tileX: 33.5, tileY: 14.0, facing: 'right', chairFrame: 0 },
  { id: 'seat_fire_2', tableId: 'table_fire', zone: 'fireplace', label: 'Fireside Seat', tileX: 33.5, tileY: 15.6, facing: 'right', chairFrame: 0 },

  // Coffee Counter Bar Stools
  { id: 'seat_bar_1', tableId: 'table_bar', zone: 'coffee_counter', label: 'Bar Stool', tileX: 24.5, tileY: 9.6, facing: 'up', chairFrame: 2 },
  { id: 'seat_bar_2', tableId: 'table_bar', zone: 'coffee_counter', label: 'Bar Stool', tileX: 28.5, tileY: 9.6, facing: 'up', chairFrame: 2 },

  // Outdoor Starry Terrace Table
  { id: 'seat_terrace_1', tableId: 'table_terrace', zone: 'terrace', label: 'Terrace Chair', tileX: 19.5, tileY: 23.2, facing: 'right', chairFrame: 0 },
  { id: 'seat_terrace_2', tableId: 'table_terrace', zone: 'terrace', label: 'Terrace Chair', tileX: 23.5, tileY: 23.2, facing: 'left', chairFrame: 1 },

  // Secret Library Wing
  { id: 'seat_library_1', tableId: 'table_library', zone: 'secret_library', label: 'Library Velvet Chair', tileX: 48.0, tileY: 11.5, facing: 'right', chairFrame: 0 },
  { id: 'seat_library_2', tableId: 'table_library', zone: 'secret_library', label: 'Library Velvet Chair', tileX: 52.0, tileY: 11.5, facing: 'left', chairFrame: 1 },

  // Secret Moonlight Garden
  { id: 'seat_garden_1', tableId: 'table_garden', zone: 'secret_garden', label: 'Garden Bench Left', tileX: 5.5, tileY: 27.5, facing: 'right', chairFrame: 0 },
  { id: 'seat_garden_2', tableId: 'table_garden', zone: 'secret_garden', label: 'Garden Bench Right', tileX: 9.5, tileY: 27.5, facing: 'left', chairFrame: 1 },

  // Private Movie Room Sofa
  { id: 'seat_movie_1', tableId: 'table_movie', zone: 'movie_room', label: 'Cinema Sofa Left', tileX: 44.5, tileY: 29.0, facing: 'up', chairFrame: 2 },
  { id: 'seat_movie_2', tableId: 'table_movie', zone: 'movie_room', label: 'Cinema Sofa Right', tileX: 47.5, tileY: 29.0, facing: 'up', chairFrame: 2 },
];

export const CAFE_INTERACTABLES: InteractableDef[] = [
  {
    id: 'int_counter',
    kind: 'counter',
    label: 'Coffee Counter',
    hint: 'Order or customize drinks & pastries',
    tileX: 26.5,
    tileY: 8.6,
    radiusPx: 44,
  },
  {
    id: 'int_memories',
    kind: 'memories',
    label: 'Memories Wall',
    hint: 'View & arrange Polaroid memories',
    tileX: 32.5,
    tileY: 4.5,
    radiusPx: 42,
  },
  {
    id: 'int_games',
    kind: 'games',
    label: 'Board Game Table',
    hint: 'Open 15 two-player mini-games',
    tileX: 6.5,
    tileY: 16.5,
    radiusPx: 40,
  },
  {
    id: 'int_jukebox',
    kind: 'jukebox',
    label: 'Vinyl & Cassettes',
    hint: 'Listen to Spotify or voice tapes',
    tileX: 12.5,
    tileY: 6.0,
    radiusPx: 38,
  },
  {
    id: 'int_mailbox',
    kind: 'mailbox',
    label: 'Café Mailbox & Jar',
    hint: 'Read Open When letters & Memory Jar',
    tileX: 16.5,
    tileY: 19.3,
    radiusPx: 40,
  },
  {
    id: 'int_wishboard',
    kind: 'wishboard',
    label: 'Wish Corkboard',
    hint: 'Pin future dates & travel wishes',
    tileX: 37.5,
    tileY: 4.5,
    radiusPx: 42,
  },
  {
    id: 'int_map',
    kind: 'map',
    label: 'Sangli–Pune Wall Map',
    hint: 'Open distance map & Express countdown',
    tileX: 19.5,
    tileY: 4.5,
    radiusPx: 40,
  },
  {
    id: 'int_movie',
    kind: 'movie_screen',
    label: 'Cinema Screen',
    hint: 'Start synchronized Movie Night',
    tileX: 46.0,
    tileY: 23.0,
    radiusPx: 48,
  },
  {
    id: 'int_pond',
    kind: 'garden_pond',
    label: 'Moonlit Koi Pond',
    hint: 'Fish for rare nocturnal species',
    tileX: 7.5,
    tileY: 32.0,
    radiusPx: 46,
  },
];

export function detectZoneFromPosition(pxX: number, pxY: number): CafeZone {
  const tx = pxX / TILE_SIZE;
  const ty = pxY / TILE_SIZE;
  if (tx >= 43.2 && ty < 20.2) return 'secret_library';
  if (tx >= 36.5 && ty >= 20.5) return 'movie_room';
  if (tx <= 14.5 && ty >= 20.5) return 'secret_garden';
  if (ty >= 20.2) return 'terrace';
  if (tx <= 11 && ty <= 12.5) return 'window_seating';
  if (tx <= 10.5 && ty > 12.5) return 'game_nook';
  if (tx >= 20 && tx <= 35 && ty <= 10.5) return 'coffee_counter';
  if (tx >= 32 && ty >= 11) return 'fireplace';
  if (tx >= 29 && tx <= 36 && ty <= 6.5) return 'memories_wall';
  return 'main_seating';
}

export const ZONE_DISPLAY_NAMES: Record<CafeZone, string> = {
  main_seating: 'Main Café',
  coffee_counter: 'Coffee Bar',
  window_seating: 'Rainy Window Nook',
  terrace: 'Starry Terrace',
  fireplace: 'Fireplace Hearth',
  memories_wall: 'Memories Wall',
  game_nook: 'Game Nook',
  secret_library: 'Secret Library Wing',
  secret_garden: 'Secret Moonlight Garden',
  movie_room: 'Private Movie Room',
};
