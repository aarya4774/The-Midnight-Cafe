export type SpotifyEntityKind = 'track' | 'playlist' | 'album' | 'episode';

export interface ParsedSpotifyLink {
  kind: SpotifyEntityKind;
  id: string;
  embedUrl: string;
  openUrl: string;
}

const VALID_KINDS = new Set<SpotifyEntityKind>(['track', 'playlist', 'album', 'episode']);

/**
 * Parses a Spotify web URL or URI (e.g., https://open.spotify.com/track/... or spotify:playlist:...)
 * into a clean dark-themed Spotify Embed URL.
 */
export function parseSpotifyEmbed(raw: string): ParsedSpotifyLink | null {
  const input = raw.trim();
  if (!input) return null;

  // 1. URI syntax: spotify:track:4uLU6hMCjMI75M1A2tKUQC
  const uriMatch = /^spotify:(track|playlist|album|episode):([A-Za-z0-9]{10,40})$/i.exec(input);
  if (uriMatch) {
    const kind = uriMatch[1].toLowerCase() as SpotifyEntityKind;
    const id = uriMatch[2];
    return {
      kind,
      id,
      embedUrl: `https://open.spotify.com/embed/${kind}/${id}?utm_source=generator&theme=0`,
      openUrl: `https://open.spotify.com/${kind}/${id}`,
    };
  }

  // 2. HTTP URL syntax (supports /embed/, /intl-xx/, query params)
  try {
    const url = new URL(input);
    if (!url.hostname.toLowerCase().includes('spotify.com')) return null;
    const segments = url.pathname
      .split('/')
      .filter(Boolean)
      .filter((seg) => seg !== 'embed' && !seg.startsWith('intl-'));
    if (segments.length < 2) return null;
    const kind = segments[0].toLowerCase() as SpotifyEntityKind;
    const id = segments[1];
    if (!VALID_KINDS.has(kind) || !/^[A-Za-z0-9]{10,40}$/.test(id)) return null;
    return {
      kind,
      id,
      embedUrl: `https://open.spotify.com/embed/${kind}/${id}?utm_source=generator&theme=0`,
      openUrl: `https://open.spotify.com/${kind}/${id}`,
    };
  } catch {
    return null;
  }
}
