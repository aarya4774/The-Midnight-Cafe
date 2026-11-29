import { Howl, Howler } from 'howler';
import { MUSIC_TRACKS, WEATHER_PRESETS } from '../../data/catalog';
import type { AudioVolumes, EmoteAction, MusicTrackId, WeatherType } from '../../types/cafe';

const STORAGE_KEY = 'midnight_cafe_audio_v1';

export const DEFAULT_VOLUMES: AudioVolumes = {
  muted: false,
  master: 0.75,
  music: 0.45,
  rain: 0.45,
  fireplace: 0.35,
  chatter: 0.2,
  sfx: 0.65,
};

function loadSavedVolumes(): AudioVolumes {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_VOLUMES;
    return { ...DEFAULT_VOLUMES, ...(JSON.parse(raw) as Partial<AudioVolumes>) };
  } catch {
    return DEFAULT_VOLUMES;
  }
}

class SoundManager {
  private volumes: AudioVolumes = loadSavedVolumes();
  private unlocked = false;
  private activeTrackId: MusicTrackId = 'track_midnight';
  private windowBoost = false;
  private weather: WeatherType = 'gentle_rain';

  private musicHowls = new Map<MusicTrackId, Howl>();
  private rainHowl: Howl | null = null;
  private fireplaceHowl: Howl | null = null;
  private chatterHowl: Howl | null = null;
  private sfxHowls: Record<string, Howl> = {};

  getVolumes(): AudioVolumes {
    return { ...this.volumes };
  }

  isUnlocked(): boolean {
    return this.unlocked;
  }

  private saveVolumes(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.volumes));
    } catch {
      // ignore storage errors
    }
  }

  private ensureInitialized(): void {
    if (this.rainHowl) return;

    MUSIC_TRACKS.forEach((track) => {
      this.musicHowls.set(
        track.id,
        new Howl({
          src: [track.file],
          loop: true,
          volume: 0,
          preload: true,
        })
      );
    });

    this.rainHowl = new Howl({ src: ['/audio/rain.wav'], loop: true, volume: 0, preload: true });
    this.fireplaceHowl = new Howl({ src: ['/audio/fireplace.wav'], loop: true, volume: 0, preload: true });
    this.chatterHowl = new Howl({ src: ['/audio/chatter.wav'], loop: true, volume: 0, preload: true });

    this.sfxHowls = {
      click: new Howl({ src: ['/audio/sfx-click.wav'], volume: 0.5 }),
      message: new Howl({ src: ['/audio/sfx-message.wav'], volume: 0.5 }),
      chime: new Howl({ src: ['/audio/sfx-chime.wav'], volume: 0.55 }),
      hug: new Howl({ src: ['/audio/sfx-hug.wav'], volume: 0.6 }),
      win: new Howl({ src: ['/audio/sfx-win.wav'], volume: 0.65 }),
      coffeeMachine: new Howl({ src: ['/audio/coffee-machine.wav'], volume: 0.5 }),
      cupSpoon: new Howl({ src: ['/audio/cup-spoon.wav'], volume: 0.5 }),
      bite: new Howl({ src: ['/audio/sfx-bite.wav'], volume: 0.65 }),
      thunder: new Howl({ src: ['/audio/thunder.wav'], volume: 0.55 }),
    };
  }

  unlockAndStart(trackId?: MusicTrackId): void {
    if (trackId) this.activeTrackId = trackId;
    this.ensureInitialized();
    if (Howler.ctx && Howler.ctx.state === 'suspended') {
      Howler.ctx.resume().catch(() => {});
    }
    if (!this.unlocked) {
      this.unlocked = true;
      this.rainHowl?.play();
      this.fireplaceHowl?.play();
      this.chatterHowl?.play();
      const activeMusic = this.musicHowls.get(this.activeTrackId);
      if (activeMusic && !activeMusic.playing()) {
        activeMusic.play();
      }
    }
    this.applyVolumes();
  }

  setTrack(trackId: MusicTrackId): void {
    if (this.activeTrackId === trackId) return;
    const prev = this.musicHowls.get(this.activeTrackId);
    if (prev && prev.playing()) {
      prev.fade(prev.volume(), 0, 500);
      window.setTimeout(() => prev.stop(), 520);
    }
    this.activeTrackId = trackId;
    if (this.unlocked) {
      this.ensureInitialized();
      const next = this.musicHowls.get(trackId);
      if (next) {
        if (!next.playing()) next.play();
        const target = this.volumes.muted ? 0 : this.volumes.master * this.volumes.music;
        next.fade(0, target, 700);
      }
    }
  }

  setWindowRainBoost(boosted: boolean): void {
    if (this.windowBoost === boosted) return;
    this.windowBoost = boosted;
    this.applyVolumes();
  }

  setWeather(weather: WeatherType): void {
    if (this.weather === weather) return;
    this.weather = weather;
    this.applyVolumes();
  }

  updateVolumes(patch: Partial<AudioVolumes>): AudioVolumes {
    this.volumes = { ...this.volumes, ...patch };
    this.saveVolumes();
    this.applyVolumes();
    return this.getVolumes();
  }

  private applyVolumes(): void {
    if (!this.rainHowl) return;
    Howler.mute(this.volumes.muted);
    const m = this.volumes.muted ? 0 : this.volumes.master;

    const weatherPreset = WEATHER_PRESETS.find((w) => w.id === this.weather);
    const weatherScale = weatherPreset?.rainScale ?? 1;
    const rainTarget = Math.min(1, m * this.volumes.rain * weatherScale * (this.windowBoost ? 1.35 : 1));
    this.rainHowl.volume(rainTarget);
    this.fireplaceHowl?.volume(m * this.volumes.fireplace);
    this.chatterHowl?.volume(m * this.volumes.chatter * (this.windowBoost ? 0.55 : 1));

    this.musicHowls.forEach((howl, id) => {
      howl.volume(id === this.activeTrackId ? m * this.volumes.music : 0);
    });
  }

  private playSfx(name: keyof SoundManager['sfxHowls'], scale = 1): void {
    if (!this.unlocked || this.volumes.muted) return;
    this.ensureInitialized();
    const howl = this.sfxHowls[name];
    if (!howl) return;
    howl.volume(Math.min(1, this.volumes.master * this.volumes.sfx * scale));
    howl.play();
  }

  playClick(): void {
    this.playSfx('click', 0.45);
  }

  playMessage(): void {
    this.playSfx('message', 0.7);
  }

  playChime(): void {
    this.playSfx('chime', 0.85);
  }

  playEmote(action: EmoteAction): void {
    if (action === 'coffee') {
      this.playSfx('cupSpoon', 0.85);
    } else if (
      action === 'hug' ||
      action === 'kiss' ||
      action === 'blow_kiss' ||
      action === 'hold_hands' ||
      action === 'shoulder_to_shoulder' ||
      action === 'heart'
    ) {
      this.playSfx('hug', 0.85);
    } else if (action === 'dance' || action === 'high_five' || action === 'laugh') {
      this.playSfx('win', 0.55);
    } else {
      this.playSfx('chime', 0.7);
    }
  }

  playDrinkPreparation(): void {
    this.playSfx('coffeeMachine', 0.75);
    window.setTimeout(() => {
      this.playSfx('cupSpoon', 0.8);
    }, 1500);
  }

  playGameWin(): void {
    this.playSfx('win', 0.9);
  }

  playSip(isIced?: boolean): void {
    this.playSfx(isIced ? 'chime' : 'cupSpoon', isIced ? 0.55 : 0.75);
  }

  playBite(): void {
    this.playSfx('bite', 0.85);
  }

  playThunder(): void {
    if (!this.unlocked || this.volumes.muted) return;
    this.ensureInitialized();
    const howl = this.sfxHowls.thunder;
    if (!howl) return;
    howl.volume(Math.min(1, this.volumes.master * Math.max(0.25, this.volumes.rain) * 0.7));
    howl.play();
  }
}

export const soundManager = new SoundManager();
