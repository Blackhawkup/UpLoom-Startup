import { ExperienceItem } from '../types';

export const experienceData: ExperienceItem[] = [
  {
    id: 'exp-01',
    number: '01',
    role: 'Enterprise Financial Document Processing & Reconciliation Pipeline',
    sector: 'Financial Technology & Automated Cloud Systems',
    period: 'Production Deployment',
    summary: 'Architected and deployed an automated enterprise document ingestion and financial reconciliation pipeline operating on Microsoft Azure.',
    achievements: [
      'Engineered an automated financial document processing pipeline using Microsoft Azure cloud services.',
      'Processed 10,000+ monthly mission-critical documents with verified 99.9% data extraction accuracy.',
      'Reduced manual operational reconciliation overhead by 35% across integrated enterprise accounting workflows.',
      'Designed enterprise-grade REST and event-driven API schemas for legacy-to-cloud infrastructure integration.',
    ],
    technologies: ['Microsoft Azure', 'PostgreSQL', 'API Design', 'Enterprise Automation'],
    metrics: [
      { label: 'Monthly Documents', value: '10,000+' },
      { label: 'Extraction Accuracy', value: '99.9%' },
      { label: 'Overhead Reduction', value: '35%' },
    ],
  },
  {
    id: 'exp-02',
    number: '02',
    role: 'High-Throughput Ingestion & Behavioral Telemetry Platform',
    sector: 'High-Scale Ingestion & Behavioral Analytics',
    period: 'Production Deployment',
    summary: 'Engineered high-scale data ingestion microservices and automated validation pipelines analyzing cross-sector behavioral telemetry.',
    achievements: [
      'Developed high-throughput Python APIs engineered to ingest and normalize 50,000+ records monthly.',
      'Built automated data integrity verification and anomaly detection pipelines.',
      'Conducted advanced exploratory data analysis and unsupervised machine learning models on high-dimensional datasets.',
      'Engineered pattern clustering models analyzing accommodation metrics and streaming platform utilization.',
    ],
    technologies: ['Python', 'High-Throughput APIs', 'Data Analytics', 'K-Means Clustering', 'NumPy'],
    metrics: [
      { label: 'Monthly Ingested Records', value: '50,000+' },
      { label: 'Pipeline Integrity', value: 'Automated' },
      { label: 'Model Domain', value: 'Unsupervised ML' },
    ],
  },
  {
    id: 'exp-03',
    number: '03',
    role: 'Low-Latency Computer Vision & Multimodal OCR Architecture',
    sector: 'Enterprise Document Intelligence & Media Services',
    period: 'Production Deployment',
    summary: 'Specialized backend microservice optimization for optical character recognition and multimodal document inference pipelines.',
    achievements: [
      'Optimized backend OCR microservices handling complex multi-column document layouts.',
      'Achieved a verified 40% reduction in document processing latency through asynchronous batching.',
      'Streamlined continuous integration and container deployment workflows across production nodes.',
      'Hardened inference workers against corrupt payloads and edge-case rendering formats.',
    ],
    technologies: ['Computer Vision', 'OCR Models', 'Microservices', 'CI/CD', 'Docker'],
    metrics: [
      { label: 'Latency Reduction', value: '40%' },
      { label: 'Workflows', value: 'Streamlined CI/CD' },
      { label: 'Service Model', value: 'Microservices' },
    ],
  },
];
