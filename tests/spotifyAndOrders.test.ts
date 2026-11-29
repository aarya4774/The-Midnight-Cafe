import { describe, it, expect, beforeEach } from 'vitest';
import { DRINKS_CATALOG, SPOTIFY_PRESETS, WEATHER_PRESETS } from '../src/data/catalog';
import { LocalBackend } from '../src/lib/backend/localBackend';
import { parseSpotifyEmbed } from '../src/lib/spotify';

function makeMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
    removeItem: (k: string) => store.delete(k),
    clear: () => store.clear(),
  };
}

describe('Spotify Embeds, Expanded Menu & Dynamic Table Orders', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', { value: makeMemoryStorage(), configurable: true });
    Object.defineProperty(globalThis, 'sessionStorage', { value: makeMemoryStorage(), configurable: true });
  });

  it('parses Spotify track, playlist, album URLs and URIs into dark embeds', () => {
    const t = parseSpotifyEmbed('https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT?si=123abc');
    expect(t).toEqual({
      kind: 'track',
      id: '4cOdK2wGLETKBW3PvgPWqT',
      embedUrl: 'https://open.spotify.com/embed/track/4cOdK2wGLETKBW3PvgPWqT?utm_source=generator&theme=0',
      openUrl: 'https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT',
    });

    const intl = parseSpotifyEmbed('https://open.spotify.com/intl-en/playlist/0vvXsWCC9xrXsKd4FyS8kM');
    expect(intl?.kind).toBe('playlist');
    expect(intl?.id).toBe('0vvXsWCC9xrXsKd4FyS8kM');

    const uri = parseSpotifyEmbed('spotify:album:1ATL5GLyefJaxhQzSPVrLX');
    expect(uri?.kind).toBe('album');
    expect(uri?.embedUrl).toContain('/embed/album/1ATL5GLyefJaxhQzSPVrLX');

    expect(parseSpotifyEmbed('https://example.com/not-spotify')).toBeNull();
    expect(SPOTIFY_PRESETS.every((p) => parseSpotifyEmbed(p.url) !== null)).toBe(true);
  });

  it('includes 14 menu items with prep durations and tracks order status through table service', async () => {
    expect(DRINKS_CATALOG).toHaveLength(14);
    expect(DRINKS_CATALOG.every((item) => item.prepSeconds >= 3)).toBe(true);

    const backend = new LocalBackend();
    const u = await backend.signUp({ email: 'order@test.com', password: 'password123', displayName: 'Maya', city: 'Seattle' });
    const room = await backend.createPrivateRoom(u.session.userId, 'Cafe');

    const order = await backend.orderDrink({
      roomId: room.id,
      orderedBy: u.session.userId,
      recipientId: u.session.userId,
      drinkType: 'strawberry_shortcake',
    });

    expect(order.status).toBe('preparing');
    expect(order.prepSeconds).toBe(6);

    const ready = await backend.updateDrinkOrder(room.id, order.id, { status: 'ready_for_table' });
    expect(ready.status).toBe('ready_for_table');

    const served = await backend.updateDrinkOrder(room.id, order.id, {
      status: 'served',
      tableId: 'table_window',
      deliveredAt: new Date().toISOString(),
    });
    expect(served.status).toBe('served');
    expect(served.tableId).toBe('table_window');
    expect(served.sipsRemaining).toBe(3);

    const bite1 = await backend.updateDrinkOrder(room.id, order.id, { sipsRemaining: 2 });
    expect(bite1.sipsRemaining).toBe(2);

    const finished = await backend.updateDrinkOrder(room.id, order.id, {
      sipsRemaining: 0,
      status: 'finished',
      finishedAt: new Date().toISOString(),
    });
    expect(finished.status).toBe('finished');
    expect(finished.sipsRemaining).toBe(0);
    expect(WEATHER_PRESETS.map((w) => w.id)).toEqual([
      'gentle_rain',
      'thunderstorm',
      'wind',
      'snowfall',
      'starry_clear',
      'cozy_fog',
    ]);
  });
});
