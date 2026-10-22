import { TAXONOMY_VERSION, type TagAxis } from "@/features/taxonomy/keys";
import { KEYWORDS, NEGATIVE, POSITIVE } from "./keywords";
import type { Classifier, ClassifyInput, TagSuggestion } from "./types";

const count = (text: string, words: string[]) => words.reduce((n, w) => n + (text.includes(w) ? 1 : 0), 0);

/** 기본 분류기: 키워드 매칭 → 축별 태그 제안. 확정하지 않는다. */
export const rulesClassifier: Classifier = {
  name: "rules@1",
  async classify({ body, topicName }: ClassifyInput) {
    const text = `${body} ${topicName ?? ""}`.toLowerCase();
    const suggestions: TagSuggestion[] = [];
    for (const [axis, keys] of Object.entries(KEYWORDS)) {
      for (const [key, words] of Object.entries(keys)) {
        const hits = count(text, words.map((w) => w.toLowerCase()));
        if (hits > 0) suggestions.push({ axis: axis as TagAxis, key, confidence: Math.min(0.5 + 0.15 * hits, 0.9) });
      }
    }
    const pos = count(text, POSITIVE);
    const neg = count(text, NEGATIVE);
    const sentiment = pos && neg ? "mixed" : pos ? "positive" : neg ? "negative" : "neutral";
    suggestions.push({ axis: "sentiment", key: sentiment, confidence: pos || neg ? 0.6 : 0.4 });
    return { classifier: this.name, taxonomyVersion: TAXONOMY_VERSION, suggestions };
  },
};
