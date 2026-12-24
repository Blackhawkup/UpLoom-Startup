# UpLoom — Premium Technology Company Website

> **"Weaving smart solutions into real-world impact."**

Production-ready digital presence for **UpLoom**, a technology and software solutions company engineering enterprise software, artificial intelligence systems, operational automation, and robust public/private digital infrastructure.

---

## 💎 Brand Identity & Visual Language

- **Primary Background:** Pure White (`#FFFFFF`) & Subtle Clean Slate (`#FAFBFC`)
- **Primary Typography:** Near-black (`#0B0F17`) set in `Inter`
- **Brand Accent:** UpLoom Turquoise (`#00D1B2` / `rgb(0, 209, 178)`)
- **Aesthetic:** Minimalist, high-contrast, mathematically balanced, confident engineering focus
- **Weaving Concept:** Interactive canvas visualizing intersecting horizontal (weft) and vertical (warp) data threads, reflecting UpLoom's core metaphor of weaving complex ideas into resilient real-world software.

---

## 🏛️ Website Architecture

### 1. Header & Navigation (`src/components/Navigation.tsx`)
- Sticky, compact header with `backdrop-blur-md` and scroll progress detection
- Brand logo: Preserves the UpLoom stylized U emblem and wordmark
- Smooth anchor navigation with active section indicator (IntersectionObserver)
- Responsive mobile drawer menu with tactile touch targets (min 44px)
- Distinctive turquoise "Contact Us" CTA button

### 2. Hero Section (`src/components/Hero.tsx` & `WeavingCanvas.tsx`)
- Striking typographic composition: *"Engineering ideas into real-world solutions."*
- Tagline badge with pulsing turquoise indicator: *"Weaving smart solutions into real-world impact."*
- Dual CTAs: *"Explore Our Work"* (anchor to `#projects`) & *"Let's Build Something"* (anchor to `#contact`)
- Original interactive HTML5 Canvas weaving system: responds gently to cursor physics and respects `prefers-reduced-motion`
- Factual capability telemetry strip: Architecture, Intelligence, Reliability (Sub-200ms), and Scope (Private & Public Scale)

### 3. About Section (`src/components/About.tsx`)
- Section heading: *"Technology should solve real problems."*
- Core philosophy:
  - **01 — Engineering First:** Thoughtful architecture, reliable systems, and maintainable code.
  - **02 — Practical Intelligence:** Using AI and automation where they create genuine value.
  - **03 — Built for Impact:** Solutions designed around real requirements, users, and outcomes.

### 4. Capabilities & Services (`src/components/Capabilities.tsx`)
- Section heading: *"From the first idea to production."*
- Interactive blueprint view and quick offerings selector covering:
  - **A. Custom Software & Management Systems:** Tailored software, ERP / CRM solutions, operational dashboards, workflow engines.
  - **B. AI Automation, Voice Agents & Receptionists:** Real-time conversational voice agents, automated virtual receptionists, customer triage bots.
  - **C. Support & Enhancements for Existing Solutions:** Dedicated engineering support, bug fixes, latency optimization, API integrations, and legacy modernization.
  - **D. High-Performance Websites & Web Platforms:** Fast corporate websites, SaaS frontends, mobile-first design, Core Web Vitals optimization.
  - **E. Workflow & Email Automation:** End-to-end multi-step workflow engines, automated email sequences, smart inbox triage, and cloud infrastructure.
- Dedicated **Engagement Spectrum** banner outlining open partnership models.

### 5. Enterprise Systems Experience (`src/components/Experience.tsx`)
- Section heading: *"Experience built through engineering."*
- Systems-first architecture showcase detailing three core enterprise deployments:
  - **System 01 — Automated Financial Document Processing Pipeline:** Azure Document Intelligence, PostgreSQL, Cloud Functions, and event-driven microservices processing 10,000+ monthly documents with 99.9% extraction accuracy and a 35% reduction in manual reconciliation overhead.
  - **System 02 — High-Throughput Analytics & Stream Ingestion Engine:** Asynchronous Python ingestion workers, Redis buffer, and automated integrity validation ingesting 50,000+ records monthly with real-time anomaly detection and K-Means segmentation.
  - **System 03 — Distributed Low-Latency OCR Microservices Pipeline:** Containerized asynchronous OCR engine with Docker and batch worker pools delivering a 40% reduction in processing latency under concurrent loads.
- Strict compliance: Corporate employer and client names are kept strictly confidential with neutral sector framing.

### 6. Featured Projects Portfolio (`src/components/FeaturedProjects.tsx` & `ProjectModal.tsx`)
- Section heading: *"Selected work & experiments."*
- **Swiss/Industrial Editorial Layout:** Clean grid with vertical hairline guides, monospaced metadata badges, dynamic kinetic visual panels, and responsive preview viewports.
- **Dynamic Scroll Animations:** Kinetic blur-glide headings, streaming typewriter text with iridescent gradient cursor, and smooth tile reveals.
- **3 Prominent Showcase Projects:**
  1. **Real-Time Voice Agent Interruption Intelligence:** LiveKit, Python, Silero VAD, state-aware gate distinguishing backchannel sounds ("yeah", "hmm") from true user interruptions.
  2. **SQL Scribe:** React, FastAPI, Azure, Docker, Redis, Transformer Text-to-SQL compiler with 99.9% uptime across 5,000+ monthly queries.
  3. **ALOE: Adaptive LLM Orchestration Engine:** C++ middleware entropy router dynamically directing simple queries to fast models and complex queries to heavy reasoning models.
- **5 Specialized Engineering Deployments:**
  4. **AI-Driven Urban Pricing Intelligence:** 3-stage valuation pipeline with 0.5km geodesic radius spatial clustering.
  5. **Autonomous ML Pipeline Agent & PRD Builder:** Automated exploratory analysis, GPU training loops, and formal PRD generation.
  6. **GitCode:** Chrome Extension DOM observer syncing competitive code directly to GitHub repositories.
  7. **Private AI Development Infrastructure:** Self-hosted Ollama runner with local LLMs and an end-to-end encrypted Telegram bridge.
  8. **Scalable Recruitment Platform:** PERN stack application with composite B-Tree indexing delivering 42% query latency reduction.
- **Deep-Dive Architecture Modal:** Comprehensive problem-solution-impact topology modal with live verification links.

### 7. Conversion-Focused Contact (`src/components/Contact.tsx`)
- Heading: *"Have a problem worth solving?"*
- Verified Corporate Details:
  - **Email:** `official@uploom.co.in`
  - **Phone:** `+91 9878727800`
  - **Office:** 46 SF, The White House, Sector 57, Gurugram, Haryana 122003, India
- Form validation: Client-side validation, error feedback, mailto dispatch fallback, and 1-click clipboard inquiry copy.

### 8. Footer & Legal Pages (`src/components/Footer.tsx`, `PrivacyPolicy.tsx`, `TermsOfService.tsx`)
- Full corporate footer with copyright `© 2026 UpLoom. All rights reserved.`
- Dedicated accessible legal pages at `/privacy-policy` and `/terms-of-service`.

---

## 🛠️ Tech Stack

- **Framework:** React 19 + TypeScript
- **Bundler:** Vite 6
- **Styling:** Tailwind CSS + PostCSS
- **Icons:** Lucide React
- **Graphics & Animation:** HTML5 Canvas Weaving Engine + Framer Motion
- **SEO & Metadata:** JSON-LD Schema.org (Organization, WebSite, ProfessionalService), OpenGraph, Twitter Cards, `robots.txt`, `sitemap.xml`.

---

## 🚀 Development & Build Commands

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Compile TypeScript and build production bundle
npm run build

# Preview production build locally
npm run preview
```

---

## 🌐 Server-Side Form Integration Note

The contact form currently formats all inquiry fields and triggers a client-side `mailto:` dispatch to `official@uploom.co.in` with a 1-click clipboard fallback. When deploying to production with a backend or serverless provider, point the `onSubmit` handler in `src/components/Contact.tsx` to your preferred webhook or API (e.g. Resend, Cloudflare Workers, or FastAPI endpoint).
