import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import {
  ACCESSORY_OPTIONS,
  CHEEK_STYLES,
  DRINKS_CATALOG,
  EYE_STYLES,
  HAIR_STYLES,
  MUSIC_TRACKS,
  OUTFIT_STYLES,
  SPECIAL_ACTIONS,
  UNLOCKABLE_ITEMS,
} from '../src/data/catalog';
import { CAFE_SEATS, CAFE_TABLES, detectZoneFromPosition, TILE_SIZE } from '../src/game/cafeLayout';

describe('Café Layout, Catalog & Audio Assets', () => {
  it('verifies all audio WAV files exist and have valid RIFF/WAVE headers', () => {
    const expectedFiles = [
      'rain.wav',
      'fireplace.wav',
      'chatter.wav',
      'coffee-machine.wav',
      'cup-spoon.wav',
      'music-midnight.wav',
      'music-waltz.wav',
      'music-terrace.wav',
      'sfx-click.wav',
      'sfx-message.wav',
      'sfx-chime.wav',
      'sfx-hug.wav',
      'sfx-win.wav',
      'sfx-bite.wav',
      'thunder.wav',
    ];

    for (const file of expectedFiles) {
      const fullPath = path.resolve(process.cwd(), 'public', 'audio', file);
      expect(fs.existsSync(fullPath), `Missing audio asset ${file}`).toBe(true);
      const buf = fs.readFileSync(fullPath);
      expect(buf.length).toBeGreaterThan(44);
      expect(buf.subarray(0, 4).toString('ascii')).toBe('RIFF');
      expect(buf.subarray(8, 12).toString('ascii')).toBe('WAVE');
    }

    expect(MUSIC_TRACKS).toHaveLength(3);
  });

  it('verifies all seats have unique IDs and valid table/zone mappings', () => {
    const seatIds = new Set(CAFE_SEATS.map((s) => s.id));
    expect(seatIds.size).toBe(CAFE_SEATS.length);

    const tableIds = new Set([...CAFE_TABLES.map((t) => t.id), 'table_bar']);
    for (const seat of CAFE_SEATS) {
      expect(tableIds.has(seat.tableId)).toBe(true);
    }

    expect(detectZoneFromPosition(6 * TILE_SIZE, 9 * TILE_SIZE)).toBe('window_seating');
    expect(detectZoneFromPosition(21 * TILE_SIZE, 23 * TILE_SIZE)).toBe('terrace');
    expect(detectZoneFromPosition(26 * TILE_SIZE, 9 * TILE_SIZE)).toBe('coffee_counter');
    expect(detectZoneFromPosition(15 * TILE_SIZE, 14 * TILE_SIZE)).toBe('main_seating');
  });

  it('includes all 14 expanded menu items, 14 couple emote actions, and unlockable decor', () => {
    expect(DRINKS_CATALOG.map((d) => d.id)).toEqual([
      'espresso',
      'cappuccino',
      'latte',
      'americano',
      'vanilla_latte',
      'hot_chocolate',
      'caramel_macchiato',
      'matcha_latte',
      'lavender_tea',
      'strawberry_milkshake',
      'iced_coffee',
      'butter_croissant',
      'cinnamon_roll',
      'strawberry_shortcake',
    ]);
    expect(SPECIAL_ACTIONS.map((a) => a.id)).toEqual([
      'hug',
      'hold_hands',
      'kiss',
      'blow_kiss',
      'wave',
      'dance',
      'high_five',
      'sit_together',
      'shoulder_to_shoulder',
      'laugh',
      'cry',
      'sleep',
      'coffee',
      'heart',
    ]);
    expect(UNLOCKABLE_ITEMS.some((i) => i.id === 'decor_fireplace_cat')).toBe(true);
    expect(HAIR_STYLES.length).toBeGreaterThanOrEqual(9);
    expect(OUTFIT_STYLES.length).toBeGreaterThanOrEqual(8);
    expect(ACCESSORY_OPTIONS.length).toBeGreaterThanOrEqual(10);
    expect(EYE_STYLES).toHaveLength(4);
    expect(CHEEK_STYLES).toHaveLength(3);
  });
});
