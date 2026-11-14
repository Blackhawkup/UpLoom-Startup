import { Capability } from '../types';

export const capabilities: Capability[] = [
  {
    id: 'custom-software',
    letter: 'A',
    title: 'Custom Software Development',
    tagline: 'Tailored digital systems engineered around exact organizational workflows.',
    description: 'We design and build purpose-crafted software tailored to specific business requirements, delivering scalable architecture from Day One.',
    iconName: 'Code2',
    badge: 'Core Competency',
    items: [
      'Business Management Systems',
      'Enterprise Applications',
      'Internal Operational Dashboards',
      'Custom Web Platforms',
      'Workflow & Approval Engines',
    ],
    deliverables: [
      'High-throughput backend architectures',
      'Type-safe, componentized interfaces',
      'Auditable data pipelines & relational schemas',
    ],
  },
  {
    id: 'ai-automation',
    letter: 'B',
    title: 'Artificial Intelligence & Automation',
    tagline: 'Intelligent automation systems that eliminate manual bottlenecks.',
    description: 'Developing deterministic and autonomous intelligent systems that automate repetitive business processes and elevate operational throughput.',
    iconName: 'Cpu',
    badge: 'Intelligent Systems',
    items: [
      'Context-Aware AI Chatbots',
      'AI Voice & Telecommunications Agents',
      'Intelligent Document & OCR Processing',
      'AI-Powered Business Automation',
      'Data Intelligence & Predictive Models',
    ],
    deliverables: [
      'Real-time voice activity detection & interruption logic',
      'Transformer-based extraction pipelines',
      'Private, local LLM inference infrastructure',
    ],
  },
  {
    id: 'system-enhancement',
    letter: 'C',
    title: 'Existing System Enhancement',
    tagline: 'Modernizing, optimizing, and fortifying mission-critical software.',
    description: 'Software maintenance and evolution: resolving deep defects, eliminating latency regressions, modernizing tech debt, and integrating modern APIs.',
    iconName: 'Wrench',
    badge: 'Modernization',
    items: [
      'Critical Bug Fixes & Technical Support',
      'Performance & Latency Optimization',
      'Third-Party API & Webhook Integration',
      'Database Schema Refactoring & Indexing',
      'Legacy-to-Cloud System Modernization',
    ],
    deliverables: [
      'Sub-200ms latency tuning & cache engineering',
      'Fault-tolerant validation layers',
      'Zero-downtime database migration strategies',
    ],
  },
  {
    id: 'deployment-infrastructure',
    letter: 'D',
    title: 'Deployment & Infrastructure',
    tagline: 'Taking software from local machines to resilient production environments.',
    description: 'Complete operational readiness: robust cloud infrastructure, container orchestration, CI/CD automation pipelines, and continuous monitoring.',
    iconName: 'Server',
    badge: 'Production Engineering',
    items: [
      'Multi-Cloud & Bare Metal Deployment',
      'Application Hosting & Containerization',
      'Production Infrastructure Setup',
      'Automated CI/CD Delivery Pipelines',
      '24/7 Monitoring, Logging & Maintenance',
    ],
    deliverables: [
      'Dockerized microservices & edge caching',
      'Automated rollback & health-check gates',
      'Cost-optimized compute & storage topologies',
    ],
  },
  {
    id: 'private-government',
    letter: 'E',
    title: 'Private & Government Projects',
    tagline: 'High-security, compliant engineering for institutions and private enterprises.',
    description: 'Delivering dependable technology solutions for enterprise organizations and government entities with strict compliance, security, and uptime demands.',
    iconName: 'ShieldCheck',
    badge: 'Institutional Scale',
    items: [
      'National & Regional Digital Platforms',
      'Secure Administrative Record Systems',
      'Citizen & Public Service Software',
      'Custom Technology Solutions',
      'Institutional Automation & Archival Systems',
    ],
    deliverables: [
      'Role-based access control (RBAC) & audit ledgers',
      'Strict air-gapped / sovereign data compliance',
      'Fault-tolerant architectural redundancy',
    ],
  },
];

export const projectEngagementTypes = [
  {
    title: 'New Software Requirements',
    description: 'Greenfield product design, architecture, and end-to-end production delivery.',
  },
  {
    title: 'Software Support & Maintenance',
    description: 'Dedicated engineering cycles to maintain, patch, and stabilize existing systems.',
  },
  {
    title: 'Fixing & Improving Existing Solutions',
    description: 'Diagnosing architectural bottlenecks, fixing regressions, and accelerating throughput.',
  },
  {
    title: 'Deployment & Infrastructure Rollout',
    description: 'Transitioning completed codebases to hardened, monitored cloud infrastructure.',
  },
  {
    title: 'Private-Sector Enterprise Engagements',
    description: 'Scalable commercial applications with business-critical reliability.',
  },
  {
    title: 'Government & Institutional Projects',
    description: 'Compliant, verifiable, and secure software built for public impact.',
  },
];
