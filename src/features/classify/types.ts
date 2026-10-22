import type { TagAxis } from "@/features/taxonomy/keys";

/** 분류기 입력: 의견 원문 + 맥락. 출력은 '제안'뿐 — 확정은 운영자가 한다. */
export interface ClassifyInput {
  body: string;
  lang: string;
  topicType?: string;
  topicName?: string;
}

export interface TagSuggestion {
  axis: TagAxis;
  key: string;
  confidence: number; // 0~1. 0.7 미만은 검토 대기열 [가정]
}

export interface ClassifyResult {
  classifier: string; // 예: "rules@1"
  taxonomyVersion: string;
  suggestions: TagSuggestion[];
}

export interface Classifier {
  name: string;
  classify(input: ClassifyInput): Promise<ClassifyResult>;
}
