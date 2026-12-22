import { analyzePlantResponseSchema, type AnalyzePlantResponse, type Locale } from "./schemas.ts";
import { AiProviderError } from "./errors.ts";

/**
 * Only the readable text is sent for translation. The assessment, severity,
 * image quality and expert advice flags are always taken from the original,
 * so a translation cannot change what a scan concluded.
 */
export interface TranslatableText {
  plantName: string;
  visibleSymptoms: string[];
  issues: { name: string; description: string; possibleCauses: string[] }[];
  educationalNotes: string;
  uncertaintyNote: string;
  careSuggestions: string[];
  disclaimer: string;
  sourcesSuggested: string[];
}

export function translatableText(analysis: AnalyzePlantResponse): TranslatableText {
  return {
    plantName: analysis.plantName ?? "",
    visibleSymptoms: analysis.visibleSymptoms ?? [],
    issues: analysis.issues.map((issue) => ({
      name: issue.name,
      description: issue.description,
      possibleCauses: issue.possibleCauses ?? [],
    })),
    educationalNotes: analysis.educationalNotes,
    uncertaintyNote: analysis.uncertaintyNote ?? "",
    careSuggestions: analysis.careSuggestions,
    disclaimer: analysis.disclaimer,
    sourcesSuggested: analysis.sourcesSuggested,
  };
}

const text = { type: "string" };
const list = { type: "array", items: text };

/** JSON Schema for the provider's strict mode. */
export const TRANSLATION_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  required: [
    "plantName",
    "visibleSymptoms",
    "issues",
    "educationalNotes",
    "uncertaintyNote",
    "careSuggestions",
    "disclaimer",
    "sourcesSuggested",
  ],
  properties: {
    plantName: text,
    visibleSymptoms: list,
    issues: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "description", "possibleCauses"],
        properties: { name: text, description: text, possibleCauses: list },
      },
    },
    educationalNotes: text,
    uncertaintyNote: text,
    careSuggestions: list,
    disclaimer: text,
    sourcesSuggested: list,
  },
};

const SCRIPT: Partial<Record<Locale, RegExp>> = {
  te: /[\u0C00-\u0C7F]/,
  hi: /[\u0900-\u097F]/,
};

function invalid(reason: string): AiProviderError {
  return new AiProviderError("AI_INVALID_RESPONSE", `Translation rejected: ${reason}`);
}

function sameText(value: unknown, original: string): string {
  if (typeof value !== "string") throw invalid("a text is missing");
  if (original.trim() !== "" && value.trim() === "") throw invalid("a text is empty");
  return original.trim() === "" ? original : value.trim();
}

function sameList(value: unknown, original: string[]): string[] {
  if (!Array.isArray(value) || value.length !== original.length) {
    throw invalid("a list has a different length");
  }
  return original.map((item, index) => sameText(value[index], item));
}

/** Puts translated text into the original result. Throws when anything is missing or added. */
export function applyTranslation(
  original: AnalyzePlantResponse,
  raw: unknown,
  locale: Locale,
): AnalyzePlantResponse {
  if (typeof raw !== "object" || raw === null) throw invalid("not an object");
  const value = raw as Record<string, unknown>;
  if (!Array.isArray(value.issues) || value.issues.length !== original.issues.length) {
    throw invalid("the issues do not match");
  }
  const issues = value.issues as unknown[];

  const merged: AnalyzePlantResponse = {
    ...original,
    plantName: original.plantName === null ? null : sameText(value.plantName, original.plantName),
    issues: original.issues.map((issue, index) => {
      const item = (issues[index] ?? {}) as Record<string, unknown>;
      return {
        ...issue,
        name: sameText(item.name, issue.name),
        description: sameText(item.description, issue.description),
        ...(issue.possibleCauses
          ? { possibleCauses: sameList(item.possibleCauses, issue.possibleCauses) }
          : {}),
      };
    }),
    educationalNotes: sameText(value.educationalNotes, original.educationalNotes),
    careSuggestions: sameList(value.careSuggestions, original.careSuggestions),
    disclaimer: sameText(value.disclaimer, original.disclaimer),
    sourcesSuggested: sameList(value.sourcesSuggested, original.sourcesSuggested),
    ...(original.visibleSymptoms
      ? { visibleSymptoms: sameList(value.visibleSymptoms, original.visibleSymptoms) }
      : {}),
    ...(original.uncertaintyNote === undefined
      ? {}
      : { uncertaintyNote: sameText(value.uncertaintyNote, original.uncertaintyNote) }),
  };

  const parsed = analyzePlantResponseSchema.safeParse(merged);
  if (!parsed.success) throw invalid("it does not fit the result schema");
  const script = SCRIPT[locale];
  if (script && !script.test(JSON.stringify(translatableText(parsed.data)))) {
    throw invalid("it is not in the requested language");
  }
  return parsed.data;
}
