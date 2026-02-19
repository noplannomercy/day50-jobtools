export interface CalculationHistory {
  id: string;
  toolId: string;
  input: Record<string, unknown>;
  result: Record<string, unknown>;
  createdAt: string;
}

export interface Settings {
  theme: 'light' | 'dark';
  recentTools: string[];
}

export interface ToolInfo {
  id: string;
  name: string;
  path: string;
  icon: string;
  description: string;
  color: string;
}
