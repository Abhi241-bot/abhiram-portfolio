/**
 * Single source of truth for every piece of copy on the site.
 * Edit this file to change text, links, projects, skills, etc.
 * Layout / behaviour lives in components/portfolio/*.
 */

// ─── Profile & links ────────────────────────────────────────────────────────
export const PROFILE = {
  firstName: "ABHIRAM",
  lastName: "BOINI",
  fullName: "Abhiram Boini",
  role: "DATA SCIENTIST & AI ENGINEER",
  heroTagline: "| DATA SCIENCE & AI ENGINEER |",
  email: "abhiram04122006@gmail.com",
  github: "https://github.com/Abhi241-bot",
  linkedin: "https://www.linkedin.com/in/abhiram-boini-208828334",
  kaggle: "https://www.kaggle.com/boiniabhiram",
  resumeMl: "/resumes/Abhiram_Boini_ML_Resume.pdf",
  resumeQuant: "/resumes/Abhiram_Boini_Quant_Resume.pdf",
  music: {
    label: "Music: Alphaxone - Ashes Of Time",
    href: "https://cryochamber.bandcamp.com/album/dream-chambers",
  },
};

export const UI_TEXT = {
  loaderDesc: PROFILE.role,
  start: "Start",
  circleLabel: "Click To Enable Sounds",
  contactBtn: "Get in Touch",
  nav: { home: "Home", about: "About", service: "Service", projects: "Projects", contact: "Contact" },
  aboutTitle: "About",
  serviceTitle: "Service",
  projectTitle: "Projects",
  projectCardText: "VIEW PROJECT",
  accessProject: "Access Project",
  accessRepo: "Access Repository",
  contactTitle: "Contact",
  delivering: "Delivering...",
  success: "Your message has been sent, I will respond as soon as possible",
  failed: "Oops, your message could not be sent :/",
  send: "SEND",
  privacyBannerPrefix: "By continuing to use this site, you agree to the",
  privacyLink: "Privacy Policy",
  privacyAccept: "I accept",
  copyright: `© ${new Date().getFullYear()} Abhiram Boini - All rights reserved.`,
  gameModalMessage: "Do you want to continue with a virtual experience?",
  gameModalLater: "Maybe later",
  gameModalContinue: "Continue",
  backModalMessage: "Do you want to leave the virtual experience?",
  backModalYes: "Yes",
  backModalNo: "No",
};

// ─── About ──────────────────────────────────────────────────────────────────
export const ABOUT_TEXT =
  "“Hi, I’m Abhiram, a Data Science & AI undergraduate at IIIT Naya Raipur (CGPA 8.70/10.0), currently researching multi-modal urban semantic segmentation at IIT (BHU) Varanasi. Over the past year I’ve shipped a production voice-logging AI system for the Chhattisgarh Forest Department, built end-to-end ML systems spanning MLOps, causal inference and multi-agent LLM tooling, and, outside coursework, written independent research on option pricing and cross-asset market stress. I care about rigor: honest reporting of negative results, proper out-of-sample validation and statistical significance testing show up throughout my work. Check out my projects in this portfolio or on my GitHub, and if you’d like to work together, contact me via email or LinkedIn.”";

export interface TimelineItem {
  period: string;
  title: string;
  /** Optional expandable children (rendered like the original `.parent` items). */
  children?: string[];
}

export const EDUCATION: TimelineItem[] = [
  {
    period: "2024-2028",
    title: "IIIT Naya Raipur - B.Tech, Data Science & Artificial Intelligence (CGPA 8.70/10.0)",
  },
  {
    period: "2024",
    title: "Class XII: 96.9% | JEE Main: 97.7 percentile | Class X: 95.6%",
  },
  {
    period: "2025-2026",
    title: "Certifications & Achievements",
    children: [
      "Kaggle Expert (Notebooks & Datasets)",
      "IBM Data Science Professional Certificate",
      "Oracle Cloud Infrastructure 2025 Data Science Professional",
      "Google Gen AI Academy 2.0",
      "Intel AI Fundamentals",
      "Quantitative Finance course (finance fundamentals & derivatives)",
    ],
  },
];

// Dates follow Main_Resume (PRD §13.1).
export const EXPERIENCE: TimelineItem[] = [
  {
    period: "May 2026 - July 2026",
    title: "IIT (BHU) Varanasi - Research Intern",
    children: [
      "Urban morphology of India’s Tier-II cities via multi-modal semantic segmentation of satellite imagery",
      "Deep-learning segmentation of land-use, building footprints, road networks and green cover",
      "Optical + SAR fusion to improve accuracy in heterogeneous urban environments",
    ],
  },
  {
    period: "Dec 2025 - March 2026",
    title: "Dept. of Forests, Chhattisgarh Govt. - AI/ML Engineer",
    children: [
      "Built and deployed to production a Hindi voice-based animal-health logging system for a government zoo",
      "Deepgram ASR + Gemini LLM for summarisation and structured record generation",
      "End-to-end audio → database pipeline with inventory, medication and veterinary modules",
    ],
  },
  {
    period: "Dec 2025 - Jan 2026",
    title: "Rochester Institute of Technology (Remote) - AI Data Analyst",
    children: [
      "Modelled student engagement and drop-off on an imbalanced retention dataset",
      "Class weighting, precision/recall and PR-AUC reporting to surface the top-risk cohort",
      "Tableau dashboards translating model output into retention actions",
    ],
  },
  {
    period: "Oct 2025 - Dec 2025",
    title: "Infosys Springboard (Remote) - AI/ML Engineer Intern",
    children: [
      "Built SmileAgeAI, a privacy-first real-time facial-attribute app",
      "Custom CNNs: smile F1 0.87, age MAE 5.55 yrs",
      "Optimised inference with Haar Cascade detection and CLAHE enhancement",
    ],
  },
];

// ─── Skills (rendered as the original `.our-skills .card` grid) ─────────────
export interface Skill {
  name: string;
  icon: string;
}

export const SKILL_GROUPS: { title: string; skills: Skill[] }[] = [
  {
    title: "AI / ML",
    skills: [
      { name: "Python", icon: "/images/skills/python.svg" },
      { name: "PyTorch", icon: "/images/skills/pytorch.svg" },
      { name: "TensorFlow", icon: "/images/skills/tensorflow.svg" },
      { name: "Keras", icon: "/images/skills/keras.svg" },
      { name: "scikit-learn", icon: "/images/skills/scikit-learn.svg" },
      { name: "NumPy", icon: "/images/skills/numpy.svg" },
      { name: "pandas", icon: "/images/skills/pandas.svg" },
      { name: "Hugging Face", icon: "/images/skills/huggingface.svg" },
      { name: "LangGraph", icon: "/images/skills/langgraph.svg" },
    ],
  },
  {
    title: "Data & Engineering",
    skills: [
      { name: "SQL", icon: "/images/skills/mysql.svg" },
      { name: "R", icon: "/images/skills/r.svg" },
      { name: "C++", icon: "/images/skills/cplusplus.svg" },
      { name: "Java", icon: "/images/skills/java.svg" },
      { name: "Docker", icon: "/images/skills/docker.svg" },
      { name: "FastAPI", icon: "/images/skills/fastapi.svg" },
      { name: "MLflow", icon: "/images/skills/mlflow.svg" },
      { name: "Git", icon: "/images/skills/git.svg" },
      { name: "Linux", icon: "/images/skills/linux.svg" },
    ],
  },
];

// ─── Services ───────────────────────────────────────────────────────────────
export const SERVICE_TEXT =
  "“You might be wondering how I can help you. As an AI engineer and quantitative researcher, I turn data and research questions into production systems: scalable MLOps pipelines, agentic LLM tools and statistically rigorous models you can trust.”";

export interface Service {
  key: "api" | "web" | "desktop" | "devops" | "database" | "cloud";
  title: string;
  text: string;
  icon: string;
}

// `key` keeps the original per-card class names (api-title, web-text, …).
export const SERVICES: Service[] = [
  {
    key: "api",
    title: "Production ML & MLOps",
    text: "I build containerised ML services with drift monitoring, automated retraining, MLflow promotion gates and zero-downtime FastAPI serving.",
    icon: "/images/services/mlops.svg",
  },
  {
    key: "web",
    title: "LLM Agents & RAG",
    text: "I design LangGraph multi-agent systems with fine-tuned tools, retrieval over real documents, guardrails and automated evaluations.",
    icon: "/images/services/agents.svg",
  },
  {
    key: "desktop",
    title: "Quantitative Research",
    text: "I build and honestly evaluate pairs strategies, option-pricing models, factor portfolios and market-stress indicators.",
    icon: "/images/services/quant.svg",
  },
  {
    key: "devops",
    title: "Computer Vision",
    text: "I train segmentation and multimodal deep-learning models, from satellite imagery to real-time facial analysis.",
    icon: "/images/services/vision.svg",
  },
  {
    key: "database",
    title: "Causal Inference & A/B",
    text: "I run experiment design checks, CUPED variance reduction and causal estimators to give clear ship / don’t-ship answers.",
    icon: "/images/services/causal.svg",
  },
  {
    key: "cloud",
    title: "Data Analytics",
    text: "I turn messy, imbalanced data into models, metrics and dashboards that stakeholders can act on.",
    icon: "/images/services/analytics.svg",
  },
];

// ─── Projects (carousel) ────────────────────────────────────────────────────
export const PROJECT_TEXT =
  "“Check out some of my projects. They reflect my experience in production AI engineering, MLOps, LLM agents and quantitative finance research, and every result is reported honestly, including the negative ones.”";

/** Colour per technology tag (rendered in the original `.descriptionN` tag slots). */
export const TAG_COLORS: Record<string, string> = {
  Python: "#3776ab",
  MLflow: "#0194e2",
  FastAPI: "#009688",
  Docker: "#1d63ed",
  "CI/CD": "#82a8f6",
  LangGraph: "#ff4500",
  QLoRA: "#f7df1e",
  RAGAS: "#ffbf00",
  DoWhy: "#04c5c5",
  EconML: "#6db33f",
  Streamlit: "#ff4b4b",
  statsmodels: "#777bb4",
  SciPy: "#8caae6",
  pandas: "#e70488",
  PyTorch: "#ee4c2c",
  "3D-CNN": "#68a063",
  Econometrics: "#0ea5e9",
  Bootstrap: "#47a248",
  Heston: "#f0f",
  Merton: "#909",
  "Three.js": "#e34f26",
  GSAP: "#88ce02",
  GLSL: "#5586a4",
  Segmentation: "#1a950e",
  Research: "#c2c2c2",
};

export interface ProjectLink {
  href: string;
  kind: "repo" | "live" | "paper";
}

export interface Project {
  id: string;
  title: string;
  /** Short description under the card (italic, `.description0`). */
  summary: string;
  tags: string[];
  /** Key metric printed on the generated card visual. */
  metric: string;
  /** Which generated canvas visual to draw (see ProjectVisual.ts). */
  visual:
    | "portfolio"
    | "drift"
    | "agents"
    | "ab"
    | "pairs"
    | "options"
    | "factors"
    | "stress"
    | "network"
    | "regimes"
    | "research";
  /** Full HTML shown in the lightbox (same structure as the original). */
  fullDesc: string;
  links: ProjectLink[];
  /** Sentinel cards (first/last) cannot be opened, exactly like the original. */
  sentinel?: boolean;
}

export const PROJECTS: Project[] = [
  {
    id: "portfolio",
    title: "My WebGL Portfolio",
    summary: "My interactive WebGL portfolio. You're looking at it now",
    tags: ["Three.js", "GSAP", "GLSL"],
    metric: "WebGL",
    visual: "portfolio",
    fullDesc: "My interactive WebGL portfolio. You're looking at it now.",
    links: [],
    sentinel: true,
  },
  {
    id: "mlops",
    title: "Real-Time MLOps Fraud Detection",
    summary: "Real-time fraud scoring with drift-triggered retraining and gated model promotion",
    tags: ["Python", "MLflow", "FastAPI", "Docker", "CI/CD"],
    metric: "PR-AUC 0.77",
    visual: "drift",
    fullDesc:
      "An end-to-end production system that serves real-time fraud predictions at test PR-AUC 0.77 (precision 0.87 / recall 0.75) on a ~0.17%-positive dataset, handling imbalance with scale_pos_weight rather than naive resampling.<br><br><div class='ul-title'>About the Project:</div><ul class='ul-description'><li>Evidently drift detection triggers automated retraining</li><li>An MLflow-registry promotion gate promotes the challenger only if it beats the incumbent on the same current data</li><li>The FastAPI service hot-reloads the new model version with zero downtime</li><li>Full stack (API + MLflow + monitoring) runs from a clean clone with <code>docker compose up</code>; ruff + pytest CI via GitHub Actions</li></ul>",
    links: [
      { href: "https://github.com/Abhi241-bot/Datascience1", kind: "repo" },
      { href: "https://huggingface.co/spaces/abhiram3000/fraud-detection-realtime", kind: "live" },
    ],
  },
  {
    id: "agents",
    title: "Multi-Agent Financial Analyst",
    summary: "LangGraph planner → researcher → analyst agents with a QLoRA fine-tuned Text-to-SQL tool",
    tags: ["Python", "LangGraph", "QLoRA", "RAGAS"],
    metric: "SQL acc 49.0% → 54.5%",
    visual: "agents",
    fullDesc:
      "An autonomous LangGraph multi-agent system (planner → researcher → analyst) that plans a task, routes across tools (10-K retrieval, web search, Text-to-SQL) and produces a cited analytical report from real SEC EDGAR data.<br><br><div class='ul-title'>Key Features:</div><ul class='ul-description'><li>QLoRA (4-bit, r=16) fine-tune on Spider lifted Text-to-SQL execution accuracy from 49.0% to 54.5% (+11% rel.) on 200 held-out queries</li><li>Input/output guardrails: prompt-injection, PII and read-only SQL</li><li>Human-in-the-loop checkpoint before final reports</li><li>RAGAS + DeepEval evaluation harness with LangSmith tracing for every run</li></ul>",
    links: [
      { href: "https://github.com/Abhi241-bot/Datascience2", kind: "repo" },
      { href: "https://huggingface.co/spaces/abhiram3000/multi-agent-analyst", kind: "live" },
    ],
  },
  {
    id: "causal",
    title: "Causal Inference & A/B Platform",
    summary: "Self-serve experiment checks, CUPED and causal estimators with a ship / don't-ship verdict",
    tags: ["Python", "DoWhy", "EconML", "statsmodels", "Streamlit"],
    metric: "naive 11.0 vs PSM 1.6",
    visual: "ab",
    fullDesc:
      "A self-serve platform that runs A/B design checks (power, sample-ratio mismatch), frequentist analysis with CUPED variance reduction, and causal methods (difference-in-differences, propensity-score matching, causal forests).<br><br><div class='ul-title'>Highlights:</div><ul class='ul-description'><li>On confounded data the naive A/B estimate overstated the true effect 5× (11.0 vs 2.0); propensity-score matching recovered it (1.6)</li><li>Every method is unit-tested against a known simulated ground-truth effect</li><li>Outputs a plain-English ship / don’t-ship verdict combining significance, effect size and sample adequacy</li></ul>",
    links: [
      { href: "https://github.com/Abhi241-bot/Datascience3", kind: "repo" },
      { href: "https://datascience3-kcveuawt3683cwsstu8qbt.streamlit.app/", kind: "live" },
    ],
  },
  {
    id: "pairs",
    title: "Statistical Arbitrage: NSE Pairs",
    summary: "Cost-aware TCS/INFY cointegration strategy with walk-forward validation",
    tags: ["Python", "statsmodels"],
    metric: "Sharpe 0.97 → -0.72 OOS",
    visual: "pairs",
    fullDesc:
      "A cost-aware pairs strategy on TCS/INFY selected by Engle–Granger cointegration (p = 0.0002, Bonferroni-cleared) with ADF and Johansen confirmation. Hedge ratio and spread parameters were estimated on the training window only and frozen, with a one-bar signal lag and 25bps round-trip costs.<br><br><div class='ul-title'>Honest Results:</div><ul class='ul-description'><li>In-sample Sharpe 0.97 decaying to −0.72 out-of-sample</li><li>Diagnosed via rolling cointegration, a Kalman-filter time-varying hedge ratio and 9-fold walk-forward validation</li><li>Cost-sensitivity sweep proved a signal failure, not a cost artifact (loss persists at 0bps)</li><li>27-test pytest suite enforcing look-ahead invariants</li></ul>",
    links: [{ href: "https://github.com/Abhi241-bot/Quantfin1", kind: "repo" }],
  },
  {
    id: "options",
    title: "Options Pricing & IV Surface",
    summary: "Black-Scholes, CRR and Monte Carlo pricers plus a real SPY implied-volatility skew",
    tags: ["Python", "SciPy"],
    metric: "skew +9.6% → +5.1%",
    visual: "options",
    fullDesc:
      "Black–Scholes (with full Greeks), a CRR binomial tree and Monte Carlo pricers that agree to within MC error, a three-way agreement used as the correctness proof and validated with put-call parity and finite-difference Greeks.<br><br><div class='ul-title'>About the Project:</div><ul class='ul-description'><li>Backed implied volatilities out of a real SPY option chain with a Brent root-finder</li><li>Documented the downward equity skew (+9.6% at 7d → +5.1% at 88d) and term structure</li><li>Delta-hedging simulation: hedging-error std scales as 1/√n and turns negative under transaction costs</li></ul>",
    links: [{ href: "https://github.com/Abhi241-bot/Quantfin2", kind: "repo" }],
  },
  {
    id: "factors",
    title: "Multi-Factor Long-Short (Nifty 100)",
    summary: "Momentum, low-vol and value z-scores in a dollar-neutral book, with a full attribution teardown",
    tags: ["Python", "pandas"],
    metric: "alpha +3.1% → +0.7%",
    visual: "factors",
    fullDesc:
      "Momentum, low-volatility and value factors built as point-in-time cross-sectional z-scores, ranked into a dollar-neutral long-short book and rebalanced monthly with turnover-based costs and a one-period signal lag.<br><br><div class='ul-title'>About the Project:</div><ul class='ul-description'><li>Reported a negative net result honestly</li><li>A point-in-time beta hedge showed the apparent +3.1% static alpha collapse to +0.7% once market exposure was removed</li><li>Full per-factor attribution, alpha/beta/IR vs. benchmark and Information-Coefficient decay</li><li>Survivorship-bias and fundamentals-lag limitations disclosed</li></ul>",
    links: [{ href: "https://github.com/Abhi241-bot/Quantfin3", kind: "repo" }],
  },
  {
    id: "stress",
    title: "Multimodal Stress Detection (IEEE)",
    summary: "Facial + acoustic fusion with 3D-CNN, EfficientNet and Action-Unit gating",
    tags: ["Python", "PyTorch", "3D-CNN", "Research"],
    metric: "94.7% vs 87.3% baseline",
    visual: "stress",
    fullDesc:
      "A non-intrusive multimodal stress-detection system fusing facial-visual and acoustic-speech cues. IEEE paper, in progress.<br><br><div class='ul-title'>Research Contributions:</div><ul class='ul-description'><li>Hybrid 3D-CNN + EfficientNet + Action-Unit gating reached 94.7% accuracy vs. an 87.3% unimodal baseline</li><li>Preprocessing pipeline (MediaPipe face alignment, voice-activity detection, augmentation) reduced error rate 38% over the baseline</li></ul>",
    links: [],
  },
  {
    id: "sfi",
    title: "Cross-Asset Stress-Flow Index",
    summary: "Sole-author manuscript: an estimation-free network early-warning signal for drawdowns",
    tags: ["Python", "Econometrics", "Bootstrap", "Research"],
    metric: "64% of 145 episodes, p = 0.002",
    visual: "network",
    fullDesc:
      "The Stress Flow Index (SFI): a closed-form, estimation-free network statistic aggregating directed, correlation-weighted stress transfer across a 21-asset cross-class panel (equities, EM, commodities, FX, rates, credit; 2000–2024). Sole-author working paper.<br><br><div class='ul-title'>Findings:</div><ul class='ul-description'><li>Does not beat realised volatility on same-day crash discrimination, and the paper says so</li><li>Leads an asset’s own volatility ahead of idiosyncratic drawdowns in 64% of 145 episodes (p = 0.002, block bootstrap), validated in both sample halves</li><li>Near-orthogonal to Diebold–Yilmaz and Billio et al. networks (|ρ| ≤ 0.16), with incremental information beyond volatility (LR test, p = 0.03)</li></ul>",
    links: [],
  },
  {
    id: "jumps",
    title: "Jumps vs. Stochastic Volatility",
    summary: "Out-of-sample option-pricing comparison on 115,709 NSE Nifty 50 option records",
    tags: ["Python", "Heston", "Merton", "Research"],
    metric: "Heston calm · Merton crash",
    visual: "regimes",
    fullDesc:
      "Four pricing models implemented from scratch (Black–Scholes–Merton, CRR binomial, Merton jump-diffusion and Heston with the Little-Heston-Trap characteristic function) and benchmarked on 115,709 NSE Nifty 50 option records across pre-COVID, COVID-shock and recovery regimes. Sole-author working paper.<br><br><div class='ul-title'>Findings:</div><ul class='ul-description'><li>Priced with trailing realised volatility to avoid circular implied-vol logic</li><li>Heston minimises out-of-sample error in calm regimes (40.4% / 18.2% RMSE reduction vs. BSM)</li><li>Merton wins the COVID crash (27.7%), all at p &lt; 0.001 under Diebold–Mariano tests</li></ul>",
    links: [],
  },
  {
    id: "current",
    title: "Current Research",
    summary: "Coming soon: image compression, deepfake detection and urban segmentation",
    tags: ["PyTorch", "Segmentation", "Research"],
    metric: "in progress",
    visual: "research",
    fullDesc: "Coming soon.",
    links: [],
    sentinel: true,
  },
];

// ─── Privacy policy ─────────────────────────────────────────────────────────
export const PRIVACY_POLICY_HTML = `
  <p>This Privacy Policy explains how Abhiram Boini ("I", "my"), the owner of this personal portfolio, collects, uses and protects information from visitors who interact with this site. It is written with India's Digital Personal Data Protection Act, 2023 and the EU General Data Protection Regulation (GDPR) in mind.</p>
  <p><strong>1. Data controller:</strong> This is a personal portfolio maintained by Abhiram Boini. For any matter related to your personal data, contact <a href="mailto:${PROFILE.email}">${PROFILE.email}</a>.</p>
  <p><strong>2. What data is collected:</strong></p>
  <ul class='ul-description'>
    <li>Data you voluntarily provide through the contact form (name, email and message), sent via the EmailJS service solely so I can reply to you;</li>
    <li>Your acceptance of this privacy notice, stored locally in your browser (localStorage). It stays on your device and is never sent to me or third parties;</li>
    <li>Technical data collected automatically by external providers when loading site resources (such as IP address and browser type), as described in item 4.</li>
  </ul>
  <p>This site does not use tracking cookies, advertising pixels or first-party analytics.</p>
  <p><strong>3. Purpose and legal basis:</strong> Contact-form data is used only to respond to your message, based on the consent you give by submitting the form. The locally stored notice acceptance exists only to avoid showing the banner again.</p>
  <p><strong>4. Third-party services:</strong> This site loads resources from the following services, which may process technical data under their own privacy policies:</p>
  <ul class='ul-description'>
    <li><strong>EmailJS</strong>: processes and forwards messages sent through the contact form;</li>
    <li><strong>Google Fonts</strong>: provides the site's typography;</li>
    <li><strong>Font Awesome (cdnjs)</strong>: provides interface icons;</li>
    <li><strong>Vercel</strong>: hosts the site.</li>
  </ul>
  <p>I do not sell, rent or share your personal data for marketing purposes.</p>
  <p><strong>5. Retention:</strong> Contact messages are kept only as long as needed to respond and can be deleted on request. The localStorage entry remains until you clear this site's data in your browser.</p>
  <p><strong>6. Your rights:</strong> You may request access to, correction of or deletion of your personal data, and withdraw consent at any time, by emailing <a href="mailto:${PROFILE.email}">${PROFILE.email}</a>.</p>
  <p><strong>7. Changes:</strong> This policy may be updated from time to time. Please review it periodically.</p>
`;
