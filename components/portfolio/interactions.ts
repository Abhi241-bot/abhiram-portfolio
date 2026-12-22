/**
 * DOM behaviour of the reference site, ported to plain TypeScript (no jQuery
 * except for the water-ripple plugin, which is loaded client-side only).
 *
 * Covers: loader → Start screen, scroll lock, cursor circle, speaker, fullscreen
 * menu, nav loading transition, dot navigation, scroll fades and reveal timelines,
 * education/experience expanders, card tilt, ripples and the privacy banner.
 */
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import VanillaTilt from "vanilla-tilt";
import type { AudioController } from "./audio";
import { isMobileUA } from "./scene/createScene";

gsap.registerPlugin(ScrollTrigger);

export interface InteractionsHandle {
  setProgress: (percent: number) => void;
  onLoaded: () => void;
  /** Fades the home UI out/in (original `Th()`), used by the game flow. */
  setHomeUiHidden: (hidden: boolean) => void;
  dispose: () => void;
}

const $ = <T extends Element = HTMLElement>(sel: string) => document.querySelector<T>(sel);
const $$ = <T extends Element = HTMLElement>(sel: string) => Array.from(document.querySelectorAll<T>(sel));

const inView = (el: Element) => {
  const r = el.getBoundingClientRect();
  return r.bottom > 0 && r.top < window.innerHeight && r.left < window.innerWidth && r.right >= 0;
};

/** jQuery-style fadeOut("slow"). */
function fadeOut(el: HTMLElement | null, ms = 600) {
  if (!el) return;
  el.style.transition = `opacity ${ms}ms`;
  el.style.opacity = "0";
  setTimeout(() => (el.style.display = "none"), ms);
}

/** Animate the window scroll position (original jQuery `animate({scrollTop}, 700)`). */
function animateScroll(to: number, ms = 700) {
  const from = window.scrollY;
  const start = performance.now();
  const step = (now: number) => {
    const p = Math.min(1, (now - start) / ms);
    const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; // jQuery "swing"-like
    window.scrollTo(0, from + (to - from) * e);
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

export function initInteractions(audio: AudioController): InteractionsHandle {
  const mobile = isMobileUA();
  const disposers: (() => void)[] = [];
  const on = (
    target: EventTarget,
    type: string,
    fn: (e: any) => void,
    opts?: AddEventListenerOptions | boolean
  ) => {
    target.addEventListener(type, fn, opts);
    disposers.push(() => target.removeEventListener(type, fn, opts));
  };
  const timers: number[] = [];
  const later = (fn: () => void, ms: number) => {
    timers.push(window.setTimeout(fn, ms));
  };
  const animations: (gsap.core.Animation | undefined)[] = [];

  // ── Page setup ───────────────────────────────────────────────────────────
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.scrollTo(0, 0);
  if (mobile) document.body.classList.add("is-mobile-device");

  const gameButton = $(".game-button");
  if (gameButton && mobile) gameButton.style.display = "none";

  // Scrolling is blocked for the first 4 s (original behaviour).
  let scrollUnlocked = false;
  later(() => (scrollUnlocked = true), 4000);
  const blockScroll = (e: Event) => {
    if (!scrollUnlocked) e.preventDefault();
  };
  on(window, "wheel", blockScroll, { passive: false });
  on(window, "touchmove", blockScroll, { passive: false });

  // ── Loader → Start screen ────────────────────────────────────────────────
  const loading = $("#loading-screen");
  const startScreen = $("#loading-screen-start");
  const sectionHome = $("#section-home");
  let startStyle: HTMLStyleElement | null = null;

  const setProgress = (p: number) => {
    const el = $("#percentage");
    if (el) el.innerText = String(p);
  };

  const afterStart = () => {
    audio.arm();
    // Cursor circle follows the mouse.
    const circle = $("#circle");
    if (circle) {
      const move = (e: MouseEvent) => {
        circle.style.top = `${e.clientY - circle.offsetHeight / 2}px`;
        circle.style.left = `${e.clientX - circle.offsetWidth / 2}px`;
      };
      on(document, "mousemove", move);
    }
    // First click anywhere: enable sound, fade the "Click To Enable Sounds" label.
    const first = (e: MouseEvent) => {
      document.removeEventListener("click", first);
      audio.handleDocumentClick(e.target);
      fadeOut($(".label"));
      fadeOut($(".circle-inner"));
      if (mobile) fadeOut($(".circle"));
      if (typeof (DeviceOrientationEvent as any)?.requestPermission === "function") {
        (DeviceOrientationEvent as any).requestPermission().catch(() => {});
      }
    };
    document.addEventListener("click", first);
    disposers.push(() => document.removeEventListener("click", first));
  };

  const hideOnTransition = (el: HTMLElement | null, cb?: () => void) => {
    if (!el) return;
    let done = false;
    const fin = () => {
      if (done) return;
      done = true;
      el.style.display = "none";
      cb?.();
    };
    el.addEventListener("transitionend", fin, { once: true });
    later(fin, 4500); // safety net if transitionend never fires
  };

  const onStart = () => {
    if (!startScreen) return;
    startScreen.classList.add("fade-out-start");
    hideOnTransition(startScreen, afterStart);
    if (mobile) {
      ScrollTrigger.normalizeScroll(true);
      ScrollTrigger.config({ ignoreMobileResize: true });
    }
    startStyle = document.createElement("style");
    startStyle.innerHTML = `
      body { overflow-y: scroll; }
      .mobile-menu { z-index: 6; }
      #loading-screen-nav { z-index: 7; }
    `;
    document.head.appendChild(startStyle);
    if (sectionHome) sectionHome.style.visibility = "visible";
  };

  const onLoaded = () => {
    window.dispatchEvent(new Event("resize"));
    loading?.classList.add("fade-out");
    startScreen?.classList.add("visible");
    hideOnTransition(loading);
    const btn = $("#start-button");
    if (btn) on(btn, "click", onStart);
    ScrollTrigger.refresh();
  };

  // ── Speaker ──────────────────────────────────────────────────────────────
  const speaker = $(".speaker");
  if (speaker) {
    on(speaker, "click", (e: MouseEvent) => {
      e.preventDefault();
      audio.toggle();
    });
  }
  disposers.push(
    audio.onChange((soundOn) => {
      // In the original the `.mute` class marks the *playing* state.
      speaker?.classList.toggle("mute", soundOn);
      $$(".bar").forEach((b) => b.classList.toggle("noAnim", !soundOn));
    })
  );

  // ── Fullscreen menu (original `WR` class + visibility toggling) ─────────
  const mobileMenu = $(".mobile-menu");
  const navList = $(".nav-list");
  const navItems = $$(".nav-list li");
  const hideables = () =>
    [
      $("main"),
      sectionHome,
      $(".name-container"),
      $("#typed"),
      $("#scroll-down-animation"),
      $(".speaker"),
      gameButton,
      $(".nav__dot"),
    ].filter(Boolean) as HTMLElement[];
  let menuOpen = false;
  const toggleMenu = () => {
    menuOpen = !menuOpen;
    navList?.classList.toggle("active", menuOpen);
    mobileMenu?.classList.toggle("active", menuOpen);
    navItems.forEach((li, i) => {
      li.style.animation = menuOpen ? `navLinkFade 0.5s ease forwards ${i / 7 + 0.3}s` : "";
    });
    hideables().forEach((el) => (el.style.visibility = menuOpen ? "hidden" : "visible"));
    document.body.style.overflowY = menuOpen ? "hidden" : "visible";
    if (mobile) ScrollTrigger.normalizeScroll(!menuOpen);
    navList?.classList.toggle("fade-in-nav", menuOpen);
    navList?.classList.toggle("fade-out-nav", !menuOpen);
  };
  if (mobileMenu) on(mobileMenu, "click", toggleMenu);
  if (navList) on(navList, "click", toggleMenu);

  // Nav links + "Get in Touch": loading-screen flash with a counter.
  const navLoader = $("#loading-screen-nav");
  const navFlash = () => {
    if (!navLoader) return;
    navLoader.classList.add("fadeinout");
    navLoader.style.visibility = "visible";
    let t = 0;
    const counter = $("#percentage-nav");
    const iv = window.setInterval(() => {
      if (t > 100) {
        clearInterval(iv);
        later(() => counter && (counter.textContent = "0"), 1000);
      } else {
        if (counter) counter.textContent = String(t);
        t++;
      }
    }, 10);
    disposers.push(() => clearInterval(iv));
    later(() => {
      navLoader.style.visibility = "hidden";
      navLoader.classList.remove("fadeinout");
      history.pushState("", document.title, window.location.pathname);
    }, 2100);
  };
  $$("ul.nav-list > li > a, .contact-Btn").forEach((a) => on(a, "click", navFlash));

  // ── Dot navigation ───────────────────────────────────────────────────────
  const dots = $$(".nav__dot li");
  let currentDot = 0;
  const spy = () => {
    const tops = $$("[data-nav]").map((el) => el.getBoundingClientRect().top + window.scrollY);
    const n = tops.filter((top) => window.scrollY + window.innerHeight > top).length;
    if (n !== currentDot) {
      currentDot = n;
      dots.forEach((d, i) => d.classList.toggle("current", i === n - 1));
    }
  };
  on(window, "scroll", spy);
  on(window, "resize", spy);
  spy();
  dots.forEach((d) =>
    on(d, "click", (e: MouseEvent) => {
      e.preventDefault();
      const href = d.getAttribute("data-nav-href") || "";
      const target = href ? $(href) : document.documentElement;
      if (target) animateScroll(target.getBoundingClientRect().top + window.scrollY);
    })
  );

  // ── Scroll fades (name/hero) + section fade-ins with the woosh ───────────
  const samsungOrOpera = /SamsungBrowser/i.test(navigator.userAgent) ||
    (/OPR\/|Opera Mobi|Opera Mini/i.test(navigator.userAgent) && /Mobile|Android|iPhone|iPad|iPod/i.test(navigator.userAgent));
  if (!samsungOrOpera) {
    const tl = gsap.timeline();
    const fade = (sel: string, vars: gsap.TweenVars, start: string) =>
      tl.to(sel, { duration: 6, ...vars, scrollTrigger: { trigger: ".name-container", start, end: "bottom 20%", scrub: 2 } });
    fade(".name-container", { opacity: 0 }, "top 10%");
    fade(".game-button", { autoAlpha: 0 }, "top 10%");
    fade(".mouse", { opacity: 0 }, "top 50%");
    fade(".move", { opacity: 0 }, "top 50%");
    ["#about", "#service", "#projects", "#contact"].forEach((sel) =>
      tl.from(sel, {
        duration: 6,
        opacity: 0,
        scrollTrigger: { trigger: sel, start: "top 60%", end: "top", scrub: 2, onEnter: () => audio.play("woosh") },
      })
    );
    animations.push(tl);
  }

  // Reveal timelines (original `Eh()`).
  const reveal = (
    trigger: string,
    o: { title?: string; text?: string; cards?: string[]; footer?: string; start?: string; toggleActions?: string }
  ) => {
    const cards = (o.cards ?? []).flatMap((s) => $$(s));
    const title = o.title ? $(o.title) : null;
    const text = o.text ? $(o.text) : null;
    const footer = o.footer ? $(o.footer) : null;
    if (!title && !text && !cards.length && !footer) return;
    const tl = gsap.timeline({
      defaults: { ease: "power3.out", duration: 0.6 },
      scrollTrigger: {
        trigger,
        start: o.start ?? "top 80%",
        scrub: false,
        toggleActions: o.toggleActions ?? "play none none reverse",
      },
    });
    if (title) tl.from(title, { opacity: 0, y: 50 }, 0);
    if (text) tl.from(text, { opacity: 0, x: -60, scale: 0.97, duration: 0.66 }, "-=0.4");
    if (cards.length) {
      gsap.set(cards, { opacity: 0, y: 80, scale: 0.92 });
      tl.to(cards, { opacity: 1, y: 0, scale: 1, stagger: 0.02, clearProps: "all" }, "-=0.2");
    }
    if (footer) tl.from(footer, { opacity: 0, y: 30, scale: 0.95, duration: 0.42 }, "-=0.1");
    animations.push(tl);
    return tl;
  };
  const aboutTl = reveal("#about", {
    title: ".about-title",
    text: ".about-text",
    cards: [".tab-titles", ".tab-links", ".tab-contents .parent", ".tab-contents .graduation-title", ".our-skills .card"],
    footer: ".btn-cv-border",
    start: "clamp(top 80%)",
    toggleActions: "restart none none reverse",
  });
  reveal("#service", { title: ".service-title", text: ".service-text", cards: [".service-card"] });
  reveal("#projects", { title: ".project-title", text: ".project-text", cards: [".carousel"] });
  reveal("#contact", { title: ".contact-title", cards: ["#contact-form", ".social-contact"] });

  const about = $("#about");
  if (about && "ResizeObserver" in window) {
    let t = 0;
    const ro = new ResizeObserver(() => {
      clearTimeout(t);
      t = window.setTimeout(() => (aboutTl?.scrollTrigger ? aboutTl.scrollTrigger.refresh() : ScrollTrigger.refresh()), 150);
    });
    ro.observe(about);
    disposers.push(() => ro.disconnect());
  }

  // ── Expandable timeline items (education certificates, experience bullets) ─
  const collapse = (child: HTMLElement) => {
    child.style.opacity = "0";
    child.style.maxHeight = "0";
    const btn = child.parentElement?.querySelector(".toggle-button");
    if (btn) btn.textContent = "+";
  };
  const expand = (child: HTMLElement) => {
    child.style.opacity = "1";
    child.style.maxHeight = "500px";
    const btn = child.parentElement?.querySelector(".toggle-button");
    if (btn) btn.textContent = "-";
  };
  const bindParents = () => {
    $$(".parent").forEach((p) => {
      if (p.dataset.bound) return;
      p.dataset.bound = "1";
      const btn = p.querySelector<HTMLElement>(".toggle-button");
      const child = p.querySelector<HTMLElement>(".child");
      if (!btn || !child) return;
      on(p, "mouseover", () => {
        expand(child);
        if (about) about.style.height = "150%";
      });
      on(p, "mouseout", () => {
        collapse(child);
        if (about) about.style.height = "auto";
      });
      on(btn, "click", (e: MouseEvent) => {
        $$(".child").forEach((c) => c !== child && collapse(c));
        if (child.style.opacity === "1") collapse(child);
        else expand(child);
        e.stopPropagation();
      });
    });
  };
  bindParents();
  on(document, "click", () => $$(".child").forEach(collapse));
  const nameContainer = $(".name-container");
  on(window, "scroll", () => {
    if ((about && !inView(about)) || (nameContainer && inView(nameContainer))) $$(".child").forEach(collapse);
  });

  // ── Card tilt with glare ─────────────────────────────────────────────────
  const tiltCards = $$(".card");
  const tiltServices = $$(".service-card");
  VanillaTilt.init(tiltCards, { max: mobile ? 5 : 25, speed: 400, glare: true, "max-glare": 0.5 });
  VanillaTilt.init(tiltServices, { max: mobile ? 10 : 30, speed: 400, glare: true, "max-glare": 0.5 });
  disposers.push(() =>
    [...tiltCards, ...tiltServices].forEach((el) => (el as unknown as { vanillaTilt?: { destroy(): void } }).vanillaTilt?.destroy())
  );

  // ── Water ripples on the Start screen and the menu ───────────────────────
  let rippleTargets: string[] = [];
  let cancelled = false;
  const firefox = /Firefox/i.test(navigator.userAgent);
  if (mobile || !firefox) {
    (async () => {
      try {
        const jq = (await import("jquery")).default;
        const w = window as unknown as { jQuery: typeof jq; $: typeof jq };
        w.jQuery = w.$ = jq;
        await import("jquery.ripples");
        if (cancelled) return;
        const opts = (resolution: number) => ({ resolution, dropRadius: 10, perturbance: 1 });
        rippleTargets = mobile ? ["#loading-screen-start"] : [".nav-list", "#loading-screen-start"];
        rippleTargets.forEach((sel) => (jq(sel) as any).ripples(opts(mobile ? 250 : 500)));
        disposers.push(() =>
          rippleTargets.forEach((sel) => {
            try {
              (jq(sel) as any).ripples("destroy");
            } catch {
              /* element already gone */
            }
          })
        );
      } catch {
        /* ripples are decorative; ignore WebGL/plugin failures */
      }
    })();
  }

  // ── Privacy banner + modal ───────────────────────────────────────────────
  const KEY = "privacyAccepted";
  const banner = $("#privacy-banner");
  const modal = $("#privacy-modal");
  if (banner && !localStorage.getItem(KEY)) banner.style.display = "flex";
  const openModal = (e: Event) => {
    e.preventDefault();
    if (modal) modal.style.display = "flex";
  };
  const closeModal = () => modal && (modal.style.display = "none");
  const accept = $("#privacy-accept");
  if (accept)
    on(accept, "click", (e: Event) => {
      e.preventDefault();
      localStorage.setItem(KEY, "true");
      if (banner) banner.style.display = "none";
    });
  [$("#privacy-link"), $("#footer-privacy-link")].forEach((l) => l && on(l, "click", openModal));
  const closeBtn = $("#privacy-modal-close");
  if (closeBtn) on(closeBtn, "click", closeModal);
  if (modal) on(modal, "click", (e: MouseEvent) => e.target === modal && closeModal());
  on(document, "keydown", (e: KeyboardEvent) => {
    if (e.key === "Escape" && modal?.style.display === "flex") closeModal();
  });
  // The modal scrolls on touch devices without the page underneath reacting.
  const stopInModal = (e: Event) => {
    if ((e.target as HTMLElement)?.closest?.(".privacy-modal-content")) e.stopImmediatePropagation();
  };
  on(window, "touchstart", stopInModal, { capture: true, passive: true });
  on(window, "touchmove", stopInModal, { capture: true, passive: true });

  // ── Home UI fade used by the game flow (original `Th()`) ────────────────
  const setHomeUiHidden = (hidden: boolean) => {
    ["#section-home", ".name-container", "#typed", "#scroll-down-animation", ".game-button", ".nav__dot", ".mobile-menu"].forEach(
      (sel) =>
        $$(sel).forEach((el) => {
          el.style.transition = "opacity 0.5s ease";
          el.style.opacity = hidden ? "0" : "1";
          el.style.pointerEvents = hidden ? "none" : "auto";
        })
    );
    document.body.style.overflowY = hidden ? "hidden" : "visible";
    if (mobile) ScrollTrigger.normalizeScroll(!hidden);
  };

  on(window, "load", () => ScrollTrigger.refresh());

  return {
    setProgress,
    onLoaded,
    setHomeUiHidden,
    dispose: () => {
      cancelled = true;
      disposers.forEach((d) => d());
      timers.forEach(clearTimeout);
      animations.forEach((a) => {
        if (!a) return;
        (a as gsap.core.Timeline).getChildren?.(true, true, false).forEach((t) => t.scrollTrigger?.kill());
        a.scrollTrigger?.kill();
        a.kill();
      });
      startStyle?.remove();
      ScrollTrigger.normalizeScroll(false);
      document.body.classList.remove("is-mobile-device");
    },
  };
}
