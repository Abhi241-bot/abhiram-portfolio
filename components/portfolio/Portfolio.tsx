"use client";

/**
 * The page. Same DOM, ids and classes as the reference site, so the original
 * stylesheet (app/gustavo.css) styles it as-is; content comes from lib/content.ts.
 * The 3D world, audio and DOM behaviour are imperative modules wired up once on mount.
 */
import { useEffect, useRef, useState } from "react";
import {
  ABOUT_TEXT,
  EDUCATION,
  EXPERIENCE,
  PRIVACY_POLICY_HTML,
  PROFILE,
  PROJECT_TEXT,
  SERVICES,
  SERVICE_TEXT,
  SKILL_GROUPS,
  UI_TEXT,
  type TimelineItem,
} from "@/lib/content";
import { AudioController } from "./audio";
import Carousel from "./Carousel";
import { initContactForm } from "./contact";
import { initGameFlow } from "./game/GameFlow";
import { initInteractions } from "./interactions";
import { createScene } from "./scene/createScene";

type Tab = "education" | "experience" | "skills";

const SOCIALS = [
  { href: PROFILE.github, cls: "github-logo", icon: "/images/logo/github.svg", label: "GitHub" },
  { href: `mailto:${PROFILE.email}`, cls: "email-logo", icon: "/images/logo/email.svg", label: "Email" },
  { href: PROFILE.linkedin, cls: "linkedIn-logo", icon: "/images/logo/linkedin.svg", label: "LinkedIn" },
  // Kaggle takes the slot (and sizing) of the original WhatsApp link.
  { href: PROFILE.kaggle, cls: "whatsapp-logo", icon: "/images/logo/kaggle.svg", label: "Kaggle" },
];

function Timeline({ items }: { items: TimelineItem[] }) {
  return (
    <ul>
      {items.map((item) =>
        item.children?.length ? (
          <li className="parent" key={item.title}>
            <span>{item.period}</span>
            <button className="toggle-button" type="button">
              +
            </button>
            <br />
            <span className="course-text">{item.title}</span>
            <ul className="child">
              {item.children.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </li>
        ) : (
          <li className="graduation-title" key={item.title}>
            <span>{item.period}</span>
            <br />
            {item.title}
          </li>
        )
      )}
    </ul>
  );
}

const LoaderText = () => (
  <div id="loader-text">
    {PROFILE.firstName} {PROFILE.lastName}
    <div className="loader-desc">{UI_TEXT.loaderDesc}</div>
  </div>
);

export default function Portfolio() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [tab, setTab] = useState<Tab>("education");

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const audio = new AudioController();
    const ui = initInteractions(audio);
    const scene = createScene(canvas, {
      onProgress: ui.setProgress,
      onLoaded: ui.onLoaded,
      playSfx: (name) => audio.play(name),
    });
    const game = initGameFlow({ audio, scene, ui });
    const disposeContact = initContactForm();
    return () => {
      disposeContact();
      game.dispose();
      scene.dispose();
      ui.dispose();
      audio.dispose();
    };
  }, []);

  return (
    <>
      <canvas id="main-content" ref={canvasRef} />

      <span className="circle" id="circle">
        <span className="circle-inner" />
        <div className="label">{UI_TEXT.circleLabel}</div>
      </span>

      <header id="home">
        <nav className="menu">
          <div className="mobile-menu">
            <div className="line1" />
            <div className="line2" />
            <div className="line3" />
          </div>
          <ul className="nav-list">
            {(["home", "about", "service", "projects", "contact"] as const).map((k) => (
              <li key={k}>
                <a className="nav-list-href" href={`#${k}`}>
                  {UI_TEXT.nav[k]}
                </a>
              </li>
            ))}
            <div className="social">
              {SOCIALS.map((s) => (
                <a key={s.cls} href={s.href} rel="noopener noreferrer" target="_blank" aria-label={s.label}>
                  <div className={s.cls}>
                    <img alt="" src={s.icon} />
                  </div>
                </a>
              ))}
            </div>
            <div className="music-credits">
              <a className="music-txt" href={PROFILE.music.href} rel="noopener noreferrer" target="_blank">
                {PROFILE.music.label}
              </a>
              <a href={PROFILE.music.href} rel="noopener noreferrer" target="_blank" aria-label="Open album">
                <img className="externalLink" src="/images/logo/externalLink.svg" alt="" />
              </a>
            </div>
          </ul>
        </nav>

        <ul className="nav__dot">
          {["#home", "#about", "#service", "#projects", "#contact"].map((h, i) => (
            <li key={h} className={i === 0 ? "current" : undefined} data-nav-href={h} />
          ))}
        </ul>

        <a className="speaker" aria-label="Toggle sound">
          <div className="bar-c">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="bar noAnim" id={`bar-${n}`} />
            ))}
          </div>
          <button className="muted" type="button" aria-label="Toggle sound" />
        </a>

        <button aria-label="Open game" className="game-button" type="button">
          <img alt="" src="/images/logo/game.svg" />
        </button>
        <button aria-label="Back" className="back-button" type="button">
          <img alt="" src="/images/logo/back.svg" />
        </button>
      </header>

      <main>
        <section className="section" id="section-home">
          <section className="home" data-nav="data-nav">
            <a className="home-href" href="#home" id="Home">
              <div className="name-container">
                <div className="name-highlight">
                  {/* The whitespace between spans is intentional: the original HTML had it, its CSS
                      compensates with negative margins, and it lets the name wrap on phones. */}
                  <span id="letter">{PROFILE.firstName[0]}</span>
                  {"\u00A0"}
                  <span id="name">{PROFILE.firstName.slice(1)}</span>{" "}
                  <span id="letter2">{PROFILE.lastName[0]}</span>
                  {"\u00A0"}
                  <span className="name2">{PROFILE.lastName.slice(1)}</span>
                </div>
                <div className="typed-wrapper">
                  <span className="typed" id="typed">
                    {PROFILE.heroTagline}
                  </span>
                </div>
                <div className="contact-Btn-wrapper">
                  {/* The original nested an <a href="#contact"> inside this <a>, which is invalid HTML;
                      the button jumps to the contact section itself. */}
                  <button
                    className="contact-Btn"
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      document.getElementById("contact")?.scrollIntoView();
                    }}
                  >
                    {UI_TEXT.contactBtn}
                  </button>
                </div>
                <div id="scroll-down-animation">
                  <span className="mouse">
                    <span className="move" />
                  </span>
                </div>
              </div>
            </a>
          </section>
        </section>

        <section className="section" data-nav="data-nav" id="about">
          <h1 className="about-title">{UI_TEXT.aboutTitle}</h1>
          <h2 className="about-text">{ABOUT_TEXT}</h2>
          <div className="tab-titles">
            <p
              className={`tab-links${tab === "education" ? " active-link" : ""}`}
              onClick={() => setTab("education")}
            >
              <img className="education-icon" src="/images/logo/education.svg" alt="" />
              Education
            </p>
            <p
              className={`tab-links skill-link${tab === "experience" ? " active-link" : ""}`}
              onClick={() => setTab("experience")}
            >
              <img className="skill-icon" src="/images/logo/experience.svg" alt="" />
              Experience
            </p>
            <p
              className={`tab-links skill-link${tab === "skills" ? " active-link" : ""}`}
              onClick={() => setTab("skills")}
            >
              <img className="skill-icon" src="/images/logo/skill.svg" alt="" />
              Skills
            </p>
          </div>
          <div className={`tab-contents${tab === "education" ? " active-tab" : ""}`} id="education">
            <Timeline items={EDUCATION} />
          </div>
          <div className={`tab-contents${tab === "experience" ? " active-tab" : ""}`} id="experience">
            <Timeline items={EXPERIENCE} />
          </div>
          <div className={`tab-contents${tab === "skills" ? " active-tab" : ""}`} id="skills">
            {SKILL_GROUPS.map((g) => (
              <div className="our-skills" key={g.title}>
                <p>{g.title}</p>
                {g.skills.map((s) => (
                  <div className="card" key={s.name}>
                    <img src={s.icon} alt="" />
                    <div className="card-content">
                      <h2>{s.name}</h2>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
          <div className="btn-cv-border">
            <a className="dcv" href={PROFILE.resumeMl} target="_blank" rel="noopener noreferrer">
              <span />
              <span />
              <span />
              <span />
              Download CV
            </a>
          </div>
        </section>

        <section className="section service">
          <section className="content" data-nav="data-nav" id="service">
            <h2 className="service-title">{UI_TEXT.serviceTitle}</h2>
            <p className="service-text">{SERVICE_TEXT}</p>
            <div className="service-card-wrapper">
              {SERVICES.map((s) => (
                <div className="service-card" key={s.key}>
                  <img src={s.icon} alt="" />
                  <h1 className={`service-card-text ${s.key}-title`}>{s.title}</h1>
                  <div className="service-card-content">
                    <p className={`${s.key}-text`}>{s.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </section>

        <section className="section">
          <section className="content" data-nav="data-nav" id="projects">
            <h1 className="project-title">{UI_TEXT.projectTitle}</h1>
            <p className="project-text">{PROJECT_TEXT}</p>
            <Carousel />
          </section>
        </section>

        <section className="section spacer-section">
          <div className="spacer" />
        </section>

        <section className="contact section">
          <section className="content" data-nav="data-nav" id="contact">
            <h2 className="contact-title">{UI_TEXT.contactTitle}</h2>
            <div className="delivering">{UI_TEXT.delivering}</div>
            <div className="positive">
              <div className="check-icon">
                <span className="icon-line line-tip" />
                <span className="icon-line line-long" />
                <div className="icon-circle" />
                <div className="icon-fix" />
                <p className="message">{UI_TEXT.success}</p>
              </div>
            </div>
            <div className="negative">
              <div className="ban-icon">
                <span className="icon-line line-long-invert" />
                <span className="icon-line line-long" />
                <div className="icon-circle" />
                <div className="icon-fix" />
                <p className="message">{UI_TEXT.failed}</p>
              </div>
            </div>
            <form id="contact-form">
              <input name="contact_number" type="hidden" />
              <input minLength={4} name="from_name" placeholder="Name:" required type="text" />
              <input name="email_id" placeholder="Email:" required type="email" />
              <textarea minLength={10} name="message" placeholder="Message:" required />
              <div className="button-container">
                <div className="social-contact">
                  {SOCIALS.map((s) => (
                    <a key={s.cls} href={s.href} rel="noopener noreferrer" target="_blank" aria-label={s.label}>
                      <div className={`${s.cls}-contact`}>
                        <img alt="" src={s.icon} />
                      </div>
                    </a>
                  ))}
                </div>
                <div className="center">
                  <button className="sendBtn" type="submit">
                    <span className="sentSpan">{UI_TEXT.send}</span>
                    <i className="fa fa-paper-plane fa-lg replace" />
                    <i className="fa fa-paper-plane plane fa-lg hidden" />
                    <div className="spinner hidden" />
                  </button>
                </div>
              </div>
            </form>
          </section>
          <h1 className="copyright">{UI_TEXT.copyright}</h1>
          <a className="footer-privacy-link" href="#" id="footer-privacy-link">
            {UI_TEXT.privacyLink}
          </a>
        </section>
      </main>

      <section id="loading-screen">
        <LoaderText />
        <div id="loader" />
        <div className="counter" id="percentage" />
      </section>
      <section id="loading-screen-nav">
        <LoaderText />
        <div id="loader" />
        <div className="counter" id="percentage-nav" />
      </section>
      <section id="loading-screen-start">
        <LoaderText />
        <button className="start-button" id="start-button" type="button">
          {UI_TEXT.start}
        </button>
      </section>

      <div className="device">
        <div className="screen" />
      </div>

      <div className="privacy-banner" id="privacy-banner" style={{ display: "none" }}>
        <p className="privacy-text">
          <span>{UI_TEXT.privacyBannerPrefix} </span>
          <a className="privacy-link" href="#" id="privacy-link">
            {UI_TEXT.privacyLink}
          </a>
          .
        </p>
        <button className="privacy-accept-btn" id="privacy-accept" type="button">
          {UI_TEXT.privacyAccept}
        </button>
      </div>
      <div className="privacy-modal" id="privacy-modal" style={{ display: "none" }}>
        <div className="privacy-modal-content">
          <span className="privacy-modal-close" id="privacy-modal-close">
            ×
          </span>
          <h2>{UI_TEXT.privacyLink}</h2>
          <div className="privacy-modal-body html-content" dangerouslySetInnerHTML={{ __html: PRIVACY_POLICY_HTML }} />
        </div>
      </div>
    </>
  );
}
