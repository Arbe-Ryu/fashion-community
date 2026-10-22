import { llmClassifier } from "./llm";
import { rulesClassifier } from "./rules";
import type { Classifier } from "./types";

export function getClassifier(): Classifier {
  return process.env.CLASSIFIER_PROVIDER === "llm" ? llmClassifier : rulesClassifier;
}
export type { ClassifyResult, TagSuggestion } from "./types";
