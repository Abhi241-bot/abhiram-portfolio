/**
 * The "virtual experience" entry/exit flow from the reference site:
 *   game button → confirm dialog → camera zoom → black fade → game
 *   back button → confirm dialog → black fade → portfolio
 * The game itself lives in ./startGame (loaded on demand). It's a placeholder
 * until the real game design is ready.
 */
import type { AudioController } from "../audio";
import type { InteractionsHandle } from "../interactions";
import type { SceneHandle } from "../scene/createScene";
import { UI_TEXT } from "@/lib/content";

type GameModule = typeof import("./startGame");

const waitTransition = (el: HTMLElement, fallback = 800) =>
  new Promise<void>((resolve) => {
    let done = false;
    const fin = () => {
      if (done) return;
      done = true;
      resolve();
    };
    el.addEventListener("transitionend", fin, { once: true });
    setTimeout(fin, fallback);
  });

function dialog(message: string, buttons: { label: string; onClick: () => void }[], overlayOpacity: number) {
  const overlay = document.createElement("div");
  overlay.className = "game-modal-overlay";
  overlay.style.cssText = `position:fixed;top:0;left:0;width:100vw;height:100vh;background-color:black;
    opacity:0;transition:opacity 0.5s ease;z-index:100;`;
  const box = document.createElement("div");
  box.className = "game-modal-container";
  box.style.cssText = `position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);background:transparent;
    padding:2rem;border:2px solid #aeaeae;border-radius:8px;text-align:center;color:#aeaeae;opacity:0;
    transition:opacity 0.5s ease;z-index:101;max-width:90%;`;
  const p = document.createElement("p");
  p.className = "game-modal-message";
  p.textContent = message;
  box.appendChild(p);
  const row = document.createElement("div");
  row.className = "game-modal-buttons";
  row.style.cssText = "margin-top:1.5rem;display:flex;gap:1rem;justify-content:center;";
  buttons.forEach((b) => {
    const btn = document.createElement("button");
    btn.className = "game-modal-button";
    btn.textContent = b.label;
    btn.addEventListener("click", b.onClick);
    row.appendChild(btn);
  });
  box.appendChild(row);
  document.body.append(overlay, box);
  requestAnimationFrame(() => {
    overlay.style.opacity = String(overlayOpacity);
    box.style.opacity = "1";
  });
  const close = async () => {
    overlay.style.opacity = "0";
    box.style.opacity = "0";
    await Promise.all([waitTransition(overlay), waitTransition(box)]);
    overlay.remove();
    box.remove();
  };
  return { close, remove: () => (overlay.remove(), box.remove()) };
}

/** Fade the black fader out and remove it, even if `transitionend` never fires. */
function dismissFader(el: HTMLElement) {
  el.style.opacity = "0";
  waitTransition(el, 1000).then(() => el.remove());
}

function fader() {
  const el = document.createElement("div");
  el.id = "scene-fader";
  Object.assign(el.style, {
    position: "fixed",
    top: "0",
    left: "0",
    width: "100vw",
    height: "100vh",
    backgroundColor: "black",
    opacity: "0",
    transition: "opacity 0.6s ease",
    zIndex: "200",
  });
  document.body.appendChild(el);
  void el.offsetWidth;
  el.style.opacity = "1";
  return el;
}

export function initGameFlow(opts: { audio: AudioController; scene: SceneHandle; ui: InteractionsHandle }) {
  const { audio, scene, ui } = opts;
  const gameButton = document.querySelector<HTMLElement>(".game-button");
  const backButton = document.querySelector<HTMLElement>(".back-button");
  let game: ReturnType<GameModule["startGame"]> | null = null;
  let openDialog: { remove: () => void } | null = null;
  let busy = false;

  const enter = () => {
    if (busy) return;
    ui.setHomeUiHidden(true);
    window.scrollTo(0, 0);
    const d = dialog(
      UI_TEXT.gameModalMessage,
      [
        {
          label: UI_TEXT.gameModalLater,
          onClick: () => {
            d.close();
            openDialog = null;
            ui.setHomeUiHidden(false);
          },
        },
        {
          label: UI_TEXT.gameModalContinue,
          onClick: async () => {
            busy = true;
            openDialog = null;
            scene.playGameZoomTransition();
            const closing = d.close();
            scene.hideCanvas();
            await closing;
            const f = fader();
            await waitTransition(f);
            scene.pause(); // the portfolio world sleeps while the game has the GPU
            try {
              void audio.switchTo("game", 0);
              const mod: GameModule = await import("./startGame");
              game = mod.startGame({
                onNextTrack: () => audio.nextGameTrack(),
                trackName: () => audio.currentTrackName,
                soundOn: () => audio.soundOn,
              });
              if (backButton) backButton.style.visibility = "visible";
            } catch (err) {
              console.error("Failed to load the game:", err);
            }
            requestAnimationFrame(() => dismissFader(f));
            busy = false;
          },
        },
      ],
      0.6
    );
    openDialog = d;
  };

  const leave = () => {
    if (busy) return;
    const d = dialog(
      UI_TEXT.backModalMessage,
      [
        {
          label: UI_TEXT.backModalNo,
          onClick: () => {
            d.close();
            openDialog = null;
          },
        },
        {
          label: UI_TEXT.backModalYes,
          onClick: async () => {
            busy = true;
            openDialog = null;
            await d.close();
            scene.resume();
            scene.showCanvas();
            const f = fader();
            await waitTransition(f);
            void audio.switchTo("portfolio");
            game?.dispose();
            game = null;
            ui.setHomeUiHidden(false);
            if (backButton) backButton.style.visibility = "hidden";
            dismissFader(f);
            busy = false;
          },
        },
      ],
      0.8
    );
    openDialog = d;
  };

  gameButton?.addEventListener("click", enter);
  backButton?.addEventListener("click", leave);

  return {
    dispose: () => {
      gameButton?.removeEventListener("click", enter);
      backButton?.removeEventListener("click", leave);
      openDialog?.remove();
      game?.dispose();
      document.getElementById("scene-fader")?.remove();
    },
  };
}
