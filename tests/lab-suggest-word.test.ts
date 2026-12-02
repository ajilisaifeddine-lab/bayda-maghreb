import { describe, it, expect } from "vitest";
import { validateWordSuggestion, buildDialectWordIssueUrl } from "../apps/web-lab/suggest-word.js";

describe("مقترح الكلمات المقنن (Suggest Word)", () => {
  it("يقبل الكلمات المغاربية والأمازيغية الصالحة ويبني رابط GitHub مملوءاً", () => {
    const samples = [
      { dialectId: "ma-arab", kind: "new" as const, word: "اطبع", concept: "print", example: "اطبع 42", termsAccepted: true },
      { dialectId: "tn-latn", kind: "fix" as const, word: "idha kan", concept: "else_if", example: "idha kan x == 1", termsAccepted: true },
      { dialectId: "kab-tifinagh", kind: "new" as const, word: "ⴰⵔⵓ", concept: "print", example: "ⴰⵔⵓ 10", termsAccepted: true },
      { dialectId: "dz-latn", kind: "example" as const, word: "9oul", concept: "print", example: "9oul salam", termsAccepted: true },
    ];
    for (const s of samples) {
      const r = buildDialectWordIssueUrl(s);
      expect(r.ok).toBe(true);
      if (r.ok) {
        expect(r.url).toContain("https://github.com/ajilisaifeddine-lab/bayda-maghreb/issues/new?");
        expect(r.url).toContain("template=dialect-word.yml");
      }
    }
  });

  it("يرفض الطول المخالف والرموز الخطرة والروابط ووسوم HTML", () => {
    const base = { dialectId: "ma-latn", kind: "new" as const, concept: "print", example: "ok", termsAccepted: true };
    expect(validateWordSuggestion({ ...base, word: "a" }).ok).toBe(false);
    expect(validateWordSuggestion({ ...base, word: "a".repeat(33) }).ok).toBe(false);
    expect(validateWordSuggestion({ ...base, word: "1234" }).ok).toBe(false);
    expect(validateWordSuggestion({ ...base, word: "a+b" }).ok).toBe(false);
    expect(validateWordSuggestion({ ...base, word: "foo.bar" }).ok).toBe(false);
    expect(validateWordSuggestion({ ...base, word: "x;alert" }).ok).toBe(false);
    expect(validateWordSuggestion({ ...base, word: "<script>" }).ok).toBe(false);
    expect(validateWordSuggestion({ ...base, word: "https://evil.com" }).ok).toBe(false);
    expect(validateWordSuggestion({ ...base, word: "__proto__" }).ok).toBe(false);
    expect(validateWordSuggestion({ ...base, word: "one two three four" }).ok).toBe(false);
    expect(validateWordSuggestion({ ...base, word: "ktab", concept: "https://x.com" }).ok).toBe(false);
    expect(validateWordSuggestion({ ...base, word: "ktab", example: "<b>bad</b>" }).ok).toBe(false);
    expect(validateWordSuggestion({ ...base, word: "ktab", termsAccepted: false }).ok).toBe(false);
    expect(validateWordSuggestion({ ...base, dialectId: "unknown", word: "ktab" }).ok).toBe(false);
  });
});
