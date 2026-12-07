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

export type SupportedChartType =
  | 'bar'
  | 'horizontalBar'
  | 'line'
  | 'area'
  | 'doughnut'
  | 'pie'
  | 'polarArea'
  | 'radar';

export interface ChartDatasetSpec {
  label: string;
  values: number[];
}

export interface ChartAnalysisResult {
  chartType: SupportedChartType;
  title: string;
  subtitle: string;
  labels: string[];
  datasets: ChartDatasetSpec[];
  insight: string;
  recommendedAction?: string;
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
