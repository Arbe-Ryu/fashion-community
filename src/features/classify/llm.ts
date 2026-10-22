import { rulesClassifier } from "./rules";
import type { Classifier } from "./types";

/**
 * LLM 분류기 어댑터 (스텁). 구현 시: 고정 태그 목록만 출력하도록 JSON 스키마를 강제하고,
 * 결과는 항상 suggested 로 저장. 키는 서버 env(LLM_API_KEY)로만. 현재는 rules 로 대체.
 */
export const llmClassifier: Classifier = {
  name: "llm-stub",
  async classify(input) {
    const r = await rulesClassifier.classify(input);
    return { ...r, classifier: "llm-stub(rules@1)" };
  },
};
