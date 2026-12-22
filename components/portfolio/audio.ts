/**
 * Port of the reference site's audio system.
 *
 * - Background track loops muted; the first click after "Start" turns sound on
 *   (the cursor label says "Click To Enable Sounds").
 * - The speaker icon toggles sound and the equaliser bars.
 * - Scene SFX (lamp, gear, shatter) and the section "woosh" only play when sound is on.
 * - Crossfades between the portfolio track and the game playlist.
 * - Pauses while the tab is hidden.
 *
 * State lives on this object, so callers (e.g. the Three.js scene) always read the
 * current value instead of a stale React closure.
 */

type SfxName = "lamp" | "gear" | "shatter" | "woosh";

const SFX_SRC: Record<SfxName, { src: string; volume: number }> = {
  lamp: { src: "/sound/lampSound.wav", volume: 1 },
  gear: { src: "/sound/gearSound.mp3", volume: 0.5 },
  shatter: { src: "/sound/shatter.mp3", volume: 0.5 },
  woosh: { src: "/sound/woosh.mp3", volume: 1 },
};

const PORTFOLIO_TRACK = { src: "/sound/Alphaxone-Ashes-of-Time.mp3", volume: 0.7 };

export const GAME_PLAYLIST = [
  { name: "Aemic - ATM", src: "/sound/Aemic-ATM.mp3" },
  { name: "Cepia - Hoarse", src: "/sound/Cepia-Hoarse.mp3" },
  { name: "Plaid - Dancers", src: "/sound/Plaid-Dancers.mp3" },
  { name: "Proem - Pinching Point", src: "/sound/Proem-Pinching-Point.mp3" },
];
const GAME_VOLUME = 0.3;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export class AudioController {
  soundOn = false;
  private armed = false; // first click after Start enables sound
  private bg: HTMLAudioElement;
  private gameTracks: (HTMLAudioElement | null)[] = GAME_PLAYLIST.map(() => null);
  private gameIndex = 0;
  private mode: "portfolio" | "game" = "portfolio";
  private switching = false;
  private pendingSwitch: { mode: "portfolio" | "game"; index: number } | null = null;
  private sfx: Partial<Record<SfxName, HTMLAudioElement>> = {};
  private listeners = new Set<(on: boolean) => void>();
  private fadeToken = 0;

  constructor() {
    this.bg = new Audio(PORTFOLIO_TRACK.src);
    this.bg.loop = true;
    this.bg.volume = 0;
    this.bg.muted = true;
    this.bg.preload = "auto";
    document.addEventListener("visibilitychange", this.onVisibility);
  }

  /** Called once the Start screen is gone: the next click anywhere enables sound. */
  arm() {
    this.armed = true;
  }

  /** First-click handler (ignores clicks on the speaker, which toggles itself). */
  handleDocumentClick(target: EventTarget | null) {
    if (!this.armed) return;
    this.armed = false;
    const el = target as HTMLElement | null;
    if (el && el.closest && el.closest(".speaker")) return;
    if (!this.soundOn) this.setSound(true);
  }

  toggle() {
    this.armed = false;
    this.setSound(!this.soundOn);
  }

  setSound(on: boolean) {
    this.soundOn = on;
    const track = this.current();
    const target = this.mode === "game" ? GAME_VOLUME : PORTFOLIO_TRACK.volume;
    if (on) {
      track.muted = false;
      track.play().catch(() => {});
      this.fade(track, target, 500);
    } else {
      this.fade(track, 0, 500).then(() => {
        if (!this.soundOn) track.muted = true;
      });
      Object.values(this.sfx).forEach((a) => {
        if (a) {
          a.pause();
          a.currentTime = 0;
        }
      });
    }
    this.listeners.forEach((l) => l(on));
  }

  onChange(fn: (on: boolean) => void) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  play(name: SfxName) {
    if (!this.soundOn) return;
    let a = this.sfx[name];
    if (!a) {
      a = new Audio(SFX_SRC[name].src);
      a.volume = SFX_SRC[name].volume;
      this.sfx[name] = a;
    }
    a.currentTime = 0;
    a.play().catch(() => {});
  }

  /** Crossfade between the portfolio track and the game playlist (original `Lp()`). */
  async switchTo(mode: "portfolio" | "game", index = this.gameIndex): Promise<void> {
    if (this.switching) {
      // Apply the most recent request once the current crossfade finishes.
      this.pendingSwitch = { mode, index };
      return;
    }
    if (mode === this.mode && (mode !== "game" || index === this.gameIndex)) return;
    this.switching = true;
    try {
      const from = this.current();
      await this.fade(from, 0, 500);
      from.pause();
      this.mode = mode;
      if (mode === "game") this.gameIndex = index;
      const to = this.current();
      to.currentTime = 0;
      to.volume = 0;
      to.muted = !this.soundOn;
      if (this.soundOn) {
        await to.play().catch(() => {});
        await this.fade(to, mode === "game" ? GAME_VOLUME : PORTFOLIO_TRACK.volume, 500);
      }
    } finally {
      this.switching = false;
    }
    const next = this.pendingSwitch;
    this.pendingSwitch = null;
    if (next) await this.switchTo(next.mode, next.index);
  }

  async nextGameTrack() {
    if (this.mode !== "game") return;
    await this.switchTo("game", (this.gameIndex + 1) % GAME_PLAYLIST.length);
  }

  get currentTrackName() {
    return this.mode === "game" ? GAME_PLAYLIST[this.gameIndex].name : "Portfolio";
  }

  dispose() {
    document.removeEventListener("visibilitychange", this.onVisibility);
    [this.bg, ...this.gameTracks, ...Object.values(this.sfx)].forEach((a) => {
      if (a) {
        a.pause();
        a.src = "";
      }
    });
    this.listeners.clear();
  }

  private current(): HTMLAudioElement {
    if (this.mode === "portfolio") return this.bg;
    let t = this.gameTracks[this.gameIndex];
    if (!t) {
      t = new Audio(GAME_PLAYLIST[this.gameIndex].src);
      t.loop = true;
      t.preload = "none";
      t.muted = true;
      this.gameTracks[this.gameIndex] = t;
    }
    return t;
  }

  private async fade(a: HTMLAudioElement, to: number, ms: number) {
    const token = ++this.fadeToken;
    const from = a.volume;
    const steps = 10;
    for (let i = 1; i <= steps; i++) {
      if (token !== this.fadeToken) return;
      a.volume = Math.min(1, Math.max(0, from + (to - from) * (i / steps)));
      await wait(ms / steps);
    }
  }

  private onVisibility = () => {
    const t = this.current();
    if (document.visibilityState === "hidden") t.pause();
    else if (this.soundOn) t.play().catch(() => {});
  };
}
