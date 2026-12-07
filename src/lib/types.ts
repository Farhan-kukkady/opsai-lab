export type JobStatus = 'Pending' | 'Prepress' | 'In Production' | 'Quality Check' | 'Dispatched';

export interface MisJob {
  id: string;
  userId: string;
  clientName: string;
  productType: string;
  substrate: string;
  quantity: number;
  colors: string;
  finishes: string;
  targetDeliveryDays: number;
  estimatedRevenueAed: number;
  wastePercent: number;
  status: JobStatus;
  missingDetails: string[];
  notes: string;
  createdAt: number;
}

export interface ExtractedJobDraft {
  clientName: string;
  productType: string;
  substrate: string;
  quantity: number;
  colors: string;
  finishes: string;
  targetDeliveryDays: number;
  estimatedRevenueAed: number;
  missingDetails: string[];
  notes: string;
}

export interface ChartAnalysisResult {
  chartType: 'bar' | 'line' | 'doughnut';
  title: string;
  subtitle: string;
  labels: string[];
  datasetLabel: string;
  values: number[];
  insight: string;
}

export interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
  timestamp: number;
}

export type LeadStatus = 'New' | 'Contacted' | 'Quoted' | 'Won';

export interface CapturedLead {
  id: string;
  userId: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  intentSummary: string;
  sourceTool: string;
  transcript: string;
  chatMessages?: ChatTurn[];
  status?: LeadStatus;
  createdAt: number;
}

export interface SopDocument {
  id: string;
  title: string;
  category: string;
  content: string;
}
