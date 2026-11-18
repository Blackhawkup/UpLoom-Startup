import { Capability } from '../types';

export const capabilities: Capability[] = [
  {
    id: 'custom-software',
    letter: 'A',
    title: 'Custom Software & Management Systems',
    tagline: 'Tailored digital architectures, operational ERPs, and business management engines.',
    description: 'We design and build purpose-crafted software tailored to specific business requirements, delivering scalable architecture from Day One — from full-featured management systems (ERP, CRM, operational portals) to bespoke enterprise web platforms.',
    iconName: 'Code2',
    badge: 'Core Competency',
    items: [
      'Custom Software Development',
      'Business Management Systems (ERP / CRM)',
      'Internal Operational Dashboards & Portals',
      'Custom Web Platforms & Backend Services',
      'Enterprise Workflow & Approval Engines',
    ],
    deliverables: [
      'High-throughput backend architectures (FastAPI, Node.js, Go)',
      'Type-safe, componentized interfaces with modern state management',
      'Auditable data pipelines, relational schemas & role-based access control',
    ],
  },
  {
    id: 'ai-automation',
    letter: 'B',
    title: 'AI Automation, Voice Agents & Receptionists',
    tagline: 'Real-time conversational voice agents, automated receptionists, and intelligent business automation.',
    description: 'Developing deterministic and conversational AI systems that eliminate manual overhead: natural voice agents that handle phone calls with real-time interruption handling, automated virtual receptionists for customer onboarding, and intelligent process automation.',
    iconName: 'Headphones',
    badge: 'Intelligent Systems',
    items: [
      'Real-Time AI Voice Agents (Telephony & Web)',
      'Automated Virtual Receptionists & Booking',
      'Context-Aware Customer Support Agents',
      'Intelligent Document & OCR Processing',
      'Autonomous Business Process Automation',
    ],
    deliverables: [
      'Acoustic voice activity detection (VAD) & conversational state gates',
      'Sub-second telephony turn-taking with live human escalation logic',
      'Private, secure LLM inference infrastructure with guaranteed fallbacks',
    ],
  },
  {
    id: 'system-enhancement',
    letter: 'C',
    title: 'Support & Enhancements for Existing Solutions',
    tagline: 'Helping companies stabilize, troubleshoot, optimize, and modernize existing software.',
    description: 'Providing dedicated engineering support and maintenance for your existing systems: diagnosing elusive bugs, eliminating latency regressions, modernizing tech debt, refactoring databases, and integrating modern third-party APIs without service downtime.',
    iconName: 'Wrench',
    badge: 'Dedicated Support',
    items: [
      'Hands-On Support for Existing Solutions',
      'Critical Bug Fixes & Codebase Audits',
      'Performance & Latency Optimization',
      'Third-Party API & Webhook Integrations',
      'Database Refactoring & Zero-Downtime Migration',
    ],
    deliverables: [
      'Comprehensive codebase audits, bottleneck profiling & remediation',
      'Sub-200ms API latency tuning and high-efficiency cache layers',
      'Fault-tolerant validation wrappers and automated regression test suites',
    ],
  },
  {
    id: 'websites-platforms',
    letter: 'D',
    title: 'High-Performance Websites & Web Platforms',
    tagline: 'Fast, responsive, conversion-engineered modern websites and web applications.',
    description: 'Crafting authoritative, high-performance websites and web platforms that reflect engineering excellence. Designed with Swiss architectural precision, fluid animations, mobile-first responsiveness, and strict Core Web Vitals optimization.',
    iconName: 'Globe',
    badge: 'Web Architecture',
    items: [
      'Modern Corporate & Startup Websites',
      'High-Conversion Landing Pages & Portals',
      'Interactive Web Applications (React / Next.js / Vite)',
      'Mobile-First Responsive Layouts',
      'Technical SEO, Schema Metadata & Speed Optimization',
    ],
    deliverables: [
      'Sub-second First Contentful Paint & 95+ Google Lighthouse scores',
      'Tactile micro-interactions and scroll-driven typography animations',
      'Complete OpenGraph, Twitter Cards, and JSON-LD structured schemas',
    ],
  },
  {
    id: 'workflows-email',
    letter: 'E',
    title: 'Workflow & Email Automation',
    tagline: 'End-to-end multi-step workflow engines, automated email pipelines, and cloud infrastructure.',
    description: 'Unifying fragmented business tools into reliable automated pipelines: automated transactional and drip email sequences, smart inbox triage, cross-platform webhook synchronization, and resilient cloud infrastructure that runs unattended 24/7.',
    iconName: 'Workflow',
    badge: 'Process Automation',
    items: [
      'End-to-End Business Workflow Automation',
      'Automated Email Sequences & Drip Campaigns',
      'Smart Inbox Triage & Auto-Dispatch',
      'Multi-App Webhook & API Synchronization',
      'Cloud Deployment, Containerization & 24/7 Monitoring',
    ],
    deliverables: [
      'Resilient workflow state machines with idempotent retries & queue workers',
      'Deliverability-first email pipelines with SPF, DKIM, and DMARC compliance',
      'Hardened cloud deployment with automated rollbacks and health monitoring',
    ],
  },
];

export const projectEngagementTypes = [
  {
    title: 'Custom Software & Management Systems',
    description: 'Bespoke software platforms, ERPs, CRMs, and management portals tailored to business operations.',
  },
  {
    title: 'AI Voice Agents & Automated Receptionists',
    description: 'Conversational telephony, natural voice AI with real-time interruption handling, and virtual front-desks.',
  },
  {
    title: 'Workflow & Email Automation Pipelines',
    description: 'Connecting business apps, automating transactional & nurture emails, and eliminating manual bottlenecks.',
  },
  {
    title: 'High-Performance Websites & Web Apps',
    description: 'Fast, responsive, polished digital web experiences engineered for credibility, speed, and conversion.',
  },
  {
    title: 'Support & Fixes for Existing Solutions',
    description: 'Providing dedicated engineering cycles, troubleshooting, bug fixing, optimization, and modernization.',
  },
  {
    title: 'Private & Institutional Deployments',
    description: 'Secure, compliant, and scalable deployments for growing businesses, enterprises, and public entities.',
  },
];
