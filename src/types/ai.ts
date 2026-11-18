export type AssessmentStatus = 'healthy' | 'possible_issue' | 'uncertain' | 'not_a_plant';

export type SeverityHint = 'low' | 'medium' | 'high' | 'unknown';

export type PlantIssue = {
  name: string;
  description: string;
  severityHint?: SeverityHint;
  possibleCauses?: string[];
};

export type AnalyzePlantResponse = {
  schemaVersion: '1.0';
  plantName: string | null;
  assessmentStatus: AssessmentStatus;
  issues: PlantIssue[];
  educationalNotes: string;
  careSuggestions: string[];
  disclaimer: string;
  sourcesSuggested: string[];
};

export type AnalyzePlantInvokeResult = {
  scanId: string;
  analysis: AnalyzePlantResponse;
  model?: { provider: string; name: string };
  isDemo?: boolean;
};