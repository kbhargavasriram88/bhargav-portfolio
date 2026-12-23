import { describe, it, expect } from "vitest";
import {
  evaluateRuleExpression,
  validateQuestionnaireGraph,
  evaluateQuestionnaire,
  inspectRuleExpression,
} from "@/lib/onboarding/rule-engine";
import { SAMPLE_DRAFT_QUESTIONNAIRES } from "@/lib/onboarding/seed-draft-taxonomy";
import type {
  QuestionnaireQuestion,
  QuestionnaireSection,
} from "@/models/onboarding/taxonomy";

describe("Phase 2 — Declarative rule engine truth tables", () => {
  it("evaluates all/any/not and comparison operators deterministically", () => {
    const answers = {
      type: "studio",
      pages: 12,
      tags: ["wedding", "albums"],
      notes: "Need Telugu support",
      emptyField: "",
    };

    expect(evaluateRuleExpression({ field: "type", op: "eq", value: "studio" }, answers)).toBe(true);
    expect(evaluateRuleExpression({ field: "type", op: "neq", value: "restaurant" }, answers)).toBe(true);
    expect(evaluateRuleExpression({ field: "type", op: "in", value: ["studio", "salon"] }, answers)).toBe(true);
    expect(evaluateRuleExpression({ field: "type", op: "not_in", value: ["school"] }, answers)).toBe(true);
    expect(evaluateRuleExpression({ field: "tags", op: "contains", value: "wedding" }, answers)).toBe(true);
    expect(evaluateRuleExpression({ field: "notes", op: "contains", value: "telugu" }, answers)).toBe(true);
    expect(evaluateRuleExpression({ field: "pages", op: "gt", value: 10 }, answers)).toBe(true);
    expect(evaluateRuleExpression({ field: "pages", op: "gte", value: 12 }, answers)).toBe(true);
    expect(evaluateRuleExpression({ field: "pages", op: "lt", value: 20 }, answers)).toBe(true);
    expect(evaluateRuleExpression({ field: "pages", op: "lte", value: 12 }, answers)).toBe(true);
    expect(evaluateRuleExpression({ field: "type", op: "exists" }, answers)).toBe(true);
    expect(evaluateRuleExpression({ field: "emptyField", op: "not_exists" }, answers)).toBe(true);

    expect(
      evaluateRuleExpression(
        {
          all: [
            { field: "type", op: "eq", value: "studio" },
            {
              any: [
                { field: "pages", op: "gt", value: 50 },
                { not: { field: "tags", op: "contains", value: "lms" } },
              ],
            },
          ],
        },
        answers
      )
    ).toBe(true);
  });

  it("rejects arbitrary or unrecognized rule shapes and excessive nesting", () => {
    expect(inspectRuleExpression({ eval: "1+1" }).valid).toBe(false);
    expect(inspectRuleExpression({ field: "a", op: "regex_exec", value: ".*" }).valid).toBe(false);
    expect(inspectRuleExpression({ field: "a", op: "eq", value: 1, extra: "bad" }).valid).toBe(false);

    // Exceeds MAX_RULE_DEPTH (8)
    let deep: Record<string, unknown> = { field: "a", op: "exists" };
    for (let i = 0; i < 12; i++) deep = { not: deep };
    expect(inspectRuleExpression(deep).valid).toBe(false);
  });
});

describe("Phase 2 — Graph validation & cycle/dangling detection", () => {
  const sections: QuestionnaireSection[] = [
    { key: "s1", title: { en: "General", te: "సాధారణ" }, order: 1 },
  ];

  it("rejects cyclic dependencies, self-references, dangling refs, and missing choice options", () => {
    const cyclicQuestions: QuestionnaireQuestion[] = [
      {
        key: "q1",
        sectionKey: "s1",
        order: 1,
        title: { en: "Q1", te: "" },
        inputType: "yes_no",
        visibilityRule: { field: "q2", op: "eq", value: true },
      },
      {
        key: "q2",
        sectionKey: "s1",
        order: 2,
        title: { en: "Q2", te: "" },
        inputType: "yes_no",
        visibilityRule: { field: "q1", op: "eq", value: true },
      },
    ];

    const res = validateQuestionnaireGraph(sections, cyclicQuestions);
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.code === "CYCLIC_DEPENDENCY")).toBe(true);

    const badRefs: QuestionnaireQuestion[] = [
      {
        key: "q_self",
        sectionKey: "missing_section",
        order: 1,
        title: { en: "Self", te: "" },
        inputType: "single_select",
        options: [],
        visibilityRule: { field: "q_self", op: "exists" },
        requiredRule: { field: "ghost_field", op: "exists" },
      },
    ];

    const res2 = validateQuestionnaireGraph(sections, badRefs);
    expect(res2.valid).toBe(false);
    const codes = new Set(res2.errors.map((e) => e.code));
    expect(codes.has("DANGLING_SECTION")).toBe(true);
    expect(codes.has("MISSING_OPTIONS")).toBe(true);
    expect(codes.has("SELF_REFERENCE")).toBe(true);
    expect(codes.has("DANGLING_FIELD_REF")).toBe(true);
  });

  it("validates all initial draft sample questionnaires cleanly", () => {
    for (const [key, qDef] of Object.entries(SAMPLE_DRAFT_QUESTIONNAIRES)) {
      const check = validateQuestionnaireGraph(qDef.sections, qDef.questions);
      expect(check.valid, `Sample questionnaire '${key}' failed validation`).toBe(true);
    }
  });
});

describe("Phase 2 — Hidden answer exclusion, option validation, and feature mappings", () => {
  const sections: QuestionnaireSection[] = [
    { key: "s1", title: { en: "Scope", te: "" }, order: 1 },
  ];
  const questions: QuestionnaireQuestion[] = [
    {
      key: "needs_ecommerce",
      sectionKey: "s1",
      order: 1,
      title: { en: "Sell online?", te: "" },
      inputType: "yes_no",
      validation: { required: true },
    },
    {
      key: "product_tier",
      sectionKey: "s1",
      order: 2,
      title: { en: "Catalog size", te: "" },
      inputType: "single_select",
      options: [
        { value: "small", label: { en: "Up to 50", te: "" } },
        { value: "large", label: { en: "50+", te: "" } },
      ],
      visibilityRule: { field: "needs_ecommerce", op: "eq", value: true },
      requiredRule: { field: "needs_ecommerce", op: "eq", value: true },
      featureMappings: [
        {
          when: { field: "product_tier", op: "eq", value: "large" },
          featureKey: "enterprise_catalog",
          mode: "REQUIRED",
        },
      ],
    },
  ];

  it("strips hidden answers so they are never billed or trigger feature mappings", () => {
    // Client previously selected product_tier="large", then toggled needs_ecommerce to false
    const result = evaluateQuestionnaire(sections, questions, {
      needs_ecommerce: false,
      product_tier: "large",
    });

    expect(result.visibleQuestionKeys).toEqual(["needs_ecommerce"]);
    expect(result.activeAnswers).toEqual({ needs_ecommerce: false });
    expect("product_tier" in result.activeAnswers).toBe(false);
    expect(result.featureRecommendations.required).toEqual([]);
    expect(Object.keys(result.fieldErrors)).toHaveLength(0);
  });

  it("enforces conditional requiredness, option allowlists, and feature mappings when visible", () => {
    const missingReq = evaluateQuestionnaire(sections, questions, {
      needs_ecommerce: true,
    });
    expect(missingReq.fieldErrors.product_tier).toBeDefined();

    const invalidOpt = evaluateQuestionnaire(sections, questions, {
      needs_ecommerce: true,
      product_tier: "hacked_option",
    });
    expect(invalidOpt.fieldErrors.product_tier).toMatch(/invalid/i);

    const valid = evaluateQuestionnaire(sections, questions, {
      needs_ecommerce: true,
      product_tier: "large",
    });
    expect(Object.keys(valid.fieldErrors)).toHaveLength(0);
    expect(valid.featureRecommendations.required).toEqual(["enterprise_catalog"]);
  });
});
