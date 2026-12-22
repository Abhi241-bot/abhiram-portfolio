"use client";

/**
 * Port of the reference site's 3D project carousel and its lightbox.
 * Same maths as the original:
 *   item width  w = max(innerWidth * .25, 275), height = innerHeight * .4 (.3 at ≤ 999px)
 *   slider x    = index * -w + w / 2 + innerWidth / 2
 *   index wraps: < 2 → len - 1, > len - 1 → 2; the active card is index - 1
 * The first and last cards are sentinels that never open the lightbox.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { PROJECTS, TAG_COLORS, UI_TEXT, type Project } from "@/lib/content";
import { mountProjectVisual } from "./ProjectVisual";

const GAP = 20;

const Chevron = ({ dir }: { dir: "left" | "right" }) => (
  <svg
    aria-hidden="true"
    fill="none"
    height="1em"
    width="1em"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="2.5"
    style={{ display: "block" }}
    viewBox="0 0 24 24"
  >
    <polyline points={dir === "left" ? "15 6 9 12 15 18" : "9 6 15 12 9 18"} />
  </svg>
);

function Visual({ project, className }: { project: Project; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => (ref.current ? mountProjectVisual(ref.current, project) : undefined), [project]);
  return <canvas ref={ref} className={className} style={{ width: "100%", height: "100%", display: "block" }} />;
}

/** Tag slot class: reuse the original `.descriptionN` styling, with the colour per technology. */
const tagProps = (tag: string, i: number) => ({
  className: `description${Math.min(i + 1, 21)}`,
  style: { color: TAG_COLORS[tag] ?? "#c2c2c2" },
});

const linkLabel = (kind: Project["links"][number]["kind"]) =>
  kind === "repo" ? UI_TEXT.accessRepo : UI_TEXT.accessProject;
const linkIcon = (kind: Project["links"][number]["kind"]) =>
  kind === "repo" ? "/images/logo/github.svg" : "/images/logo/externalLink.svg";

export default function Carousel() {
  const sliderRef = useRef<HTMLDivElement>(null);
  const lightboxRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(Math.floor(PROJECTS.length / 2));
  const [dims, setDims] = useState({ w: 275, h: 300, vw: 1200 });
  const [open, setOpen] = useState<Project | null>(null);

  const wrap = useCallback((n: number) => {
    const len = PROJECTS.length;
    if (n < 2) return len - 1;
    if (n > len - 1) return 2;
    return n;
  }, []);
  const go = useCallback((delta: number) => setIndex((i) => wrap(i + delta)), [wrap]);

  // Sizes (original `E()`), recomputed on resize.
  useLayoutEffect(() => {
    const measure = () => {
      const small = window.matchMedia("(max-width: 999px)").matches;
      setDims({
        w: Math.max(window.innerWidth * 0.25, 275),
        h: window.innerHeight * (small ? 0.3 : 0.4),
        vw: window.innerWidth,
      });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  // Intro spin, like the original: +2, +2, +1 one second after load.
  useEffect(() => {
    const t = setTimeout(() => setIndex((i) => wrap(wrap(wrap(i + 2) + 2) + 1)), 1000);
    return () => clearTimeout(t);
  }, [wrap]);

  // Lightbox closes once it scrolls out of view.
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(null);
    const onScroll = () => {
      const el = lightboxRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (!(r.bottom > 0 && r.top < window.innerHeight && r.left < window.innerWidth && r.right >= 0)) close();
    };
    // Clicking empty space on the canvas or projects section closes it (original behaviour).
    const onClick = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (
        t.id === "main-content" ||
        t.id === "projects" ||
        t.id === "lightboxBackdrop" ||
        t.classList.contains("carousel") ||
        t.classList.contains("project-title")
      )
        close();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("scroll", onScroll);
    window.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const { w, h, vw } = dims;
  const sliderX = index * -w + w / 2 + vw / 2;

  return (
    <>
      <div className="carousel">
        <div className="carousel__body">
          <div className="prev" onClick={() => go(-1)}>
            <Chevron dir="left" />
          </div>
          <div className="next" onClick={() => go(1)}>
            <Chevron dir="right" />
          </div>
          <div className="carousel__prev carousel__prev--large" onClick={() => go(-1)}>
            <div className="prev_mobile">
              <Chevron dir="left" />
            </div>
          </div>
          <div className="carousel__next carousel__next--large" onClick={() => go(1)}>
            <div className="next_mobile">
              <Chevron dir="right" />
            </div>
          </div>
          <div className="carousel__prev carousel__prev--large carousel__prev--second" onClick={() => go(-2)}>
            <div className="far fa-angle-left">
              <Chevron dir="left" />
            </div>
          </div>
          <div className="carousel__next carousel__next--large carousel__next--second" onClick={() => go(2)}>
            <div className="far fa-angle-right">
              <Chevron dir="right" />
            </div>
          </div>
          <div
            ref={sliderRef}
            className="carousel__slider"
            style={{ width: w * PROJECTS.length, transform: `translate3d(${sliderX}px, 0, 0)` }}
          >
            {PROJECTS.map((p, i) => {
              const active = i === index - 1;
              return (
                <div
                  key={p.id}
                  className={`carousel__slider__item${active ? " carousel__slider__item--active" : ""}`}
                  style={{ width: w - GAP * 2, height: h }}
                >
                  <div
                    className="item__3d-frame"
                    style={{
                      transform: active ? "perspective(1200px)" : `perspective(1200px) rotateY(${i < index - 1 ? 40 : -40}deg)`,
                    }}
                  >
                    <div
                      className="item__3d-frame__box item__3d-frame__box--front"
                      onClick={() => {
                        if (active && !p.sentinel) setOpen(p);
                      }}
                    >
                      <Visual project={p} />
                      <div className="project-card-content">
                        <p className="project-card-text">{UI_TEXT.projectCardText}</p>
                      </div>
                    </div>
                    <div className="item__3d-frame__box item__3d-frame__box--left" />
                    <div className="item__3d-frame__box item__3d-frame__box--right" />
                  </div>
                  <div className="img" />
                  <div className="card-info">
                    <h3 className="title-projects">{p.title}</h3>
                    <p className="description0">{p.summary}</p>
                    {p.tags.map((t, ti) => (
                      <p key={t} {...tagProps(t, ti)}>
                        {t}
                      </p>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="lightbox-backdrop" id="lightboxBackdrop" style={{ display: open ? "block" : "none" }} />
      {open && (
        <div className="lightbox" id="videoLightbox" ref={lightboxRef} style={{ display: "block" }}>
          <span className="close" onClick={() => setOpen(null)}>
            ×
          </span>
          <div className="lightbox-grid">
            <div className="lightbox-video-area">
              <Visual project={open} className="lightbox-content" />
            </div>
            <div className="project-description-container">
              <div className="project-name">{open.title}</div>
              <p className="project-description-text" dangerouslySetInnerHTML={{ __html: open.fullDesc }} />
              <div className="project-tags">
                {open.tags.map((t, ti) => {
                  const { className, style } = tagProps(t, ti);
                  return (
                    <span key={t} className={`tag ${className}`} style={style}>
                      {t}
                    </span>
                  );
                })}
              </div>
            </div>
            <div className="lightbox-logo-container">
              {open.links.map((l) => (
                <a key={l.href} href={l.href} className="lightbox-logo-btn" target="_blank" rel="noopener noreferrer">
                  <img src={linkIcon(l.kind)} alt="" />
                  <span className="logo-btn-label">{linkLabel(l.kind)}</span>
                </a>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
