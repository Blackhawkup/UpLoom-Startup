export interface Capability {
  id: string;
  letter: string;
  title: string;
  tagline: string;
  description: string;
  iconName: string;
  items: string[];
  deliverables: string[];
  badge?: string;
}

export interface ExperienceItem {
  id: string;
  number: string;
  role: string;
  sector: string;
  period: string;
  summary: string;
  achievements: string[];
  technologies: string[];
  metrics: { label: string; value: string }[];
}

export interface ProjectItem {
  id: string;
  number: string;
  title: string;
  tagline: string;
  category: string;
  description: string;
  problem: string;
  solution: string;
  engineeringHighlights: string[];
  technologies: string[];
  links?: {
    type: 'live' | 'demo' | 'github' | 'notebook' | 'paper' | 'certificate';
    label: string;
    url: string;
  }[];
  architectureSummary?: string;
  featured?: boolean;
  visualType: 'voice' | 'sql' | 'pricing' | 'pipeline' | 'extension' | 'middleware' | 'recruitment' | 'infrastructure';
}

export interface ContactFormData {
  name: string;
  email: string;
  organization?: string;
  projectType: string;
  budget?: string;
  message: string;
}
