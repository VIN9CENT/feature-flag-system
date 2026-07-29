export type EnvironmentName = string;

export interface EnvironmentConfig {
  enabled: boolean;
  rollout?: number;
  targeting: string[];
}

export interface FlagDefinition {
  key: string;
  description: string;
  createdBy: string;
  environments: Record<EnvironmentName, EnvironmentConfig>;
}

export interface HistoryEntry {
  id: string;
  flagKey: string;
  actor: string;
  environment: string;
  timestamp: string;
  change: string;
  before: unknown;
  after: unknown;
}

export interface EvaluationResult {
  flag: string;
  enabled: boolean;
  reason: string;
  environment: string;
}
