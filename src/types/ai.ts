export type AssessmentStatus = 'healthy' | 'possible_issue' | 'uncertain' | 'not_a_plant';

export type SeverityHint = 'low' | 'medium' | 'high' | 'unknown';

export type ImageQuality = 'good' | 'fair' | 'poor' | 'unknown';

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
  imageQuality?: ImageQuality;
  visibleSymptoms?: string[];
  uncertaintyNote?: string;
  consultExpert?: boolean;
};

export type AnalyzePlantInvokeResult = {
  scanId: string;
  analysis: AnalyzePlantResponse;
  model?: { provider: string; name: string };
  isDemo?: boolean;
};
