import type {
  QuestionnaireQuestion,
  QuestionnaireSection,
} from "@/models/onboarding/taxonomy";

export type RuleOperator =
  | "eq"
  | "neq"
  | "in"
  | "not_in"
  | "contains"
  | "gt"
  | "gte"
  | "lt"
  | "lte"
  | "exists"
  | "not_exists";

export const VALID_RULE_OPERATORS = new Set<RuleOperator>([
  "eq",
  "neq",
  "in",
  "not_in",
  "contains",
  "gt",
  "gte",
  "lt",
  "lte",
  "exists",
  "not_exists",
]);

export type RuleExpression =
  | { all: RuleExpression[] }
  | { any: RuleExpression[] }
  | { not: RuleExpression }
  | { field: string; op: RuleOperator; value?: unknown };

const MAX_RULE_DEPTH = 8;

const CHOICE_TYPES = new Set([
  "radio",
  "checkbox",
  "single_select",
  "multi_select",
]);

export interface GraphValidationError {
  code:
    | "DUPLICATE_SECTION_KEY"
    | "DUPLICATE_QUESTION_KEY"
    | "DANGLING_SECTION"
    | "INVALID_RULE"
    | "DANGLING_FIELD_REF"
    | "SELF_REFERENCE"
    | "CYCLIC_DEPENDENCY"
    | "MISSING_OPTIONS";
  path: string;
  message: string;
}

export interface GraphValidationResult {
  valid: boolean;
  errors: GraphValidationError[];
  topologicalOrder: string[];
}

/**
 * Extracts all referenced field keys and validates AST shape + nesting depth.
 */
export function inspectRuleExpression(
  expr: unknown,
  depth = 0
): { valid: boolean; fields: string[]; error?: string } {
  if (depth > MAX_RULE_DEPTH) {
    return { valid: false, fields: [], error: `Rule exceeds max depth (${MAX_RULE_DEPTH})` };
  }
  if (!expr || typeof expr !== "object" || Array.isArray(expr)) {
    return { valid: false, fields: [], error: "Rule expression must be an object" };
  }

  const obj = expr as Record<string, unknown>;
  const keys = Object.keys(obj);

  if ("all" in obj) {
    if (keys.length !== 1 || !Array.isArray(obj.all) || obj.all.length === 0) {
      return { valid: false, fields: [], error: "'all' must be a non-empty array of rules" };
    }
    const fields: string[] = [];
    for (const child of obj.all) {
      const res = inspectRuleExpression(child, depth + 1);
      if (!res.valid) return res;
      fields.push(...res.fields);
    }
    return { valid: true, fields };
  }

  if ("any" in obj) {
    if (keys.length !== 1 || !Array.isArray(obj.any) || obj.any.length === 0) {
      return { valid: false, fields: [], error: "'any' must be a non-empty array of rules" };
    }
    const fields: string[] = [];
    for (const child of obj.any) {
      const res = inspectRuleExpression(child, depth + 1);
      if (!res.valid) return res;
      fields.push(...res.fields);
    }
    return { valid: true, fields };
  }

  if ("not" in obj) {
    if (keys.length !== 1) {
      return { valid: false, fields: [], error: "'not' must be the only key in its node" };
    }
    return inspectRuleExpression(obj.not, depth + 1);
  }

  if (typeof obj.field === "string" && obj.field.trim().length > 0 && typeof obj.op === "string") {
    if (!VALID_RULE_OPERATORS.has(obj.op as RuleOperator)) {
      return { valid: false, fields: [], error: `Unsupported operator '${obj.op}'` };
    }
    const allowedKeys = new Set(["field", "op", "value"]);
    for (const k of keys) {
      if (!allowedKeys.has(k)) {
        return { valid: false, fields: [], error: `Unexpected rule key '${k}'` };
      }
    }
    return { valid: true, fields: [obj.field] };
  }

  return { valid: false, fields: [], error: "Unrecognized declarative rule shape" };
}

/**
 * Evaluates a validated declarative rule against an answers map.
 * Never evaluates arbitrary code.
 */
export function evaluateRuleExpression(
  expr: RuleExpression | Record<string, unknown> | null | undefined,
  answers: Record<string, unknown>,
  depth = 0
): boolean {
  if (!expr) return true;
  if (depth > MAX_RULE_DEPTH) return false;

  const obj = expr as Record<string, unknown>;
  if ("all" in obj && Array.isArray(obj.all)) {
    return obj.all.every((child) =>
      evaluateRuleExpression(child as RuleExpression, answers, depth + 1)
    );
  }
  if ("any" in obj && Array.isArray(obj.any)) {
    return obj.any.some((child) =>
      evaluateRuleExpression(child as RuleExpression, answers, depth + 1)
    );
  }
  if ("not" in obj) {
    return !evaluateRuleExpression(obj.not as RuleExpression, answers, depth + 1);
  }

  const field = obj.field as string;
  const op = obj.op as RuleOperator;
  const expected = obj.value;
  const actual = answers[field];

  const isPresent =
    actual !== undefined &&
    actual !== null &&
    actual !== "" &&
    !(Array.isArray(actual) && actual.length === 0);

  switch (op) {
    case "exists":
      return isPresent;
    case "not_exists":
      return !isPresent;
    case "eq":
      return actual === expected;
    case "neq":
      return actual !== expected;
    case "in":
      return Array.isArray(expected) && expected.includes(actual);
    case "not_in":
      return Array.isArray(expected) && !expected.includes(actual);
    case "contains":
      if (Array.isArray(actual)) return actual.includes(expected);
      if (typeof actual === "string" && typeof expected === "string") {
        return actual.toLowerCase().includes(expected.toLowerCase());
      }
      return false;
    case "gt":
      return typeof actual === "number" && typeof expected === "number" && actual > expected;
    case "gte":
      return typeof actual === "number" && typeof expected === "number" && actual >= expected;
    case "lt":
      return typeof actual === "number" && typeof expected === "number" && actual < expected;
    case "lte":
      return typeof actual === "number" && typeof expected === "number" && actual <= expected;
    default:
      return false;
  }
}

/**
 * Validates sections, questions, rule ASTs, dangling references, and topological acyclicity.
 */
export function validateQuestionnaireGraph(
  sections: QuestionnaireSection[],
  questions: QuestionnaireQuestion[]
): GraphValidationResult {
  const errors: GraphValidationError[] = [];
  const sectionKeys = new Set<string>();
  const questionKeys = new Set<string>();

  for (const s of sections) {
    if (sectionKeys.has(s.key)) {
      errors.push({
        code: "DUPLICATE_SECTION_KEY",
        path: `sections.${s.key}`,
        message: `Duplicate section key '${s.key}'`,
      });
    }
    sectionKeys.add(s.key);
  }

  for (const q of questions) {
    if (questionKeys.has(q.key)) {
      errors.push({
        code: "DUPLICATE_QUESTION_KEY",
        path: `questions.${q.key}`,
        message: `Duplicate question key '${q.key}'`,
      });
    }
    questionKeys.add(q.key);

    if (!sectionKeys.has(q.sectionKey)) {
      errors.push({
        code: "DANGLING_SECTION",
        path: `questions.${q.key}.sectionKey`,
        message: `Question '${q.key}' references unknown section '${q.sectionKey}'`,
      });
    }

    if (CHOICE_TYPES.has(q.inputType) && (!q.options || q.options.length === 0)) {
      errors.push({
        code: "MISSING_OPTIONS",
        path: `questions.${q.key}.options`,
        message: `Choice question '${q.key}' must define at least one option`,
      });
    }
  }

  // Build dependency adjacency graph (dep -> dependent) for topological sort
  const inDegree = new Map<string, number>();
  const dependents = new Map<string, Set<string>>();
  for (const k of questionKeys) {
    inDegree.set(k, 0);
    dependents.set(k, new Set());
  }

  const registerRule = (
    ownerKey: string,
    rulePath: string,
    rule: Record<string, unknown> | null | undefined,
    addGraphEdge: boolean
  ) => {
    if (!rule) return;
    const inspected = inspectRuleExpression(rule);
    if (!inspected.valid) {
      errors.push({
        code: "INVALID_RULE",
        path: rulePath,
        message: inspected.error || "Invalid rule",
      });
      return;
    }

    for (const refField of inspected.fields) {
      if (!questionKeys.has(refField)) {
        errors.push({
          code: "DANGLING_FIELD_REF",
          path: rulePath,
          message: `Rule references unknown question '${refField}'`,
        });
        continue;
      }
      if (addGraphEdge && refField === ownerKey) {
        errors.push({
          code: "SELF_REFERENCE",
          path: rulePath,
          message: `Question '${ownerKey}' cannot depend on itself`,
        });
        continue;
      }
      if (addGraphEdge) {
        const set = dependents.get(refField)!;
        if (!set.has(ownerKey)) {
          set.add(ownerKey);
          inDegree.set(ownerKey, (inDegree.get(ownerKey) || 0) + 1);
        }
      }
    }
  };

  for (const q of questions) {
    registerRule(q.key, `questions.${q.key}.visibilityRule`, q.visibilityRule, true);
    registerRule(q.key, `questions.${q.key}.requiredRule`, q.requiredRule, true);
    if (q.featureMappings) {
      q.featureMappings.forEach((fm, idx) => {
        registerRule(
          q.key,
          `questions.${q.key}.featureMappings[${idx}].when`,
          fm.when,
          false
        );
      });
    }
  }

  // Kahn's topological sort
  const queue: string[] = [];
  for (const [k, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(k);
  }
  const topologicalOrder: string[] = [];
  while (queue.length > 0) {
    const current = queue.shift()!;
    topologicalOrder.push(current);
    for (const next of dependents.get(current) || []) {
      const nextDeg = (inDegree.get(next) || 1) - 1;
      inDegree.set(next, nextDeg);
      if (nextDeg === 0) queue.push(next);
    }
  }

  if (topologicalOrder.length < questionKeys.size) {
    const cyclic = [...questionKeys].filter((k) => !topologicalOrder.includes(k));
    errors.push({
      code: "CYCLIC_DEPENDENCY",
      path: "questions",
      message: `Cyclic rule dependency detected involving: ${cyclic.join(", ")}`,
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    topologicalOrder,
  };
}

export interface EvaluatedQuestionnaireResult {
  visibleQuestionKeys: string[];
  requiredQuestionKeys: string[];
  /** Answers strictly filtered to visible questions so hidden answers are never billed or persisted as active scope */
  activeAnswers: Record<string, unknown>;
  fieldErrors: Record<string, string>;
  featureRecommendations: {
    recommended: string[];
    defaultSelected: string[];
    required: string[];
  };
}

/**
 * Deterministically evaluates visibility, requiredness, active answers, validation,
 * and conditional feature mappings in topological order.
 */
export function evaluateQuestionnaire(
  sections: QuestionnaireSection[],
  questions: QuestionnaireQuestion[],
  rawAnswers: Record<string, unknown>
): EvaluatedQuestionnaireResult {
  const validation = validateQuestionnaireGraph(sections, questions);
  const byKey = new Map(questions.map((q) => [q.key, q]));
  const evalOrder =
    validation.topologicalOrder.length === questions.length
      ? validation.topologicalOrder
      : questions.map((q) => q.key);

  const visibleQuestionKeys: string[] = [];
  const requiredQuestionKeys: string[] = [];
  const activeAnswers: Record<string, unknown> = {};
  const fieldErrors: Record<string, string> = {};

  const recommended = new Set<string>();
  const defaultSelected = new Set<string>();
  const requiredFeatures = new Set<string>();

  for (const key of evalOrder) {
    const q = byKey.get(key);
    if (!q) continue;

    // Visibility evaluated ONLY against already-resolved active (visible) answers!
    const isVisible = q.visibilityRule
      ? evaluateRuleExpression(q.visibilityRule, activeAnswers)
      : true;

    if (!isVisible) {
      continue;
    }

    visibleQuestionKeys.push(key);
    const val = rawAnswers[key];
    if (val !== undefined) {
      activeAnswers[key] = val;
    }

    const isRequired =
      Boolean(q.validation?.required) ||
      (q.requiredRule ? evaluateRuleExpression(q.requiredRule, activeAnswers) : false);

    if (isRequired) {
      requiredQuestionKeys.push(key);
    }

    const isEmpty =
      val === undefined ||
      val === null ||
      val === "" ||
      (Array.isArray(val) && val.length === 0);

    if (isRequired && isEmpty) {
      fieldErrors[key] = "This field is required.";
      continue;
    }

    if (!isEmpty) {
      // Validate option allowlists
      if (CHOICE_TYPES.has(q.inputType) && q.options && q.options.length > 0) {
        const allowed = new Set(
          q.options.filter((o) => o.active !== false).map((o) => o.value)
        );
        if (q.inputType === "checkbox" || q.inputType === "multi_select") {
          if (!Array.isArray(val) || !val.every((v) => typeof v === "string" && allowed.has(v))) {
            fieldErrors[key] = "One or more selected options are invalid.";
          }
        } else if (typeof val !== "string" || !allowed.has(val)) {
          fieldErrors[key] = "Selected option is invalid.";
        }
      } else if (q.inputType === "integer") {
        if (typeof val !== "number" || !Number.isInteger(val)) {
          fieldErrors[key] = "Must be a whole number.";
        } else {
          if (q.validation?.min !== undefined && val < q.validation.min) {
            fieldErrors[key] = `Minimum value is ${q.validation.min}.`;
          }
          if (q.validation?.max !== undefined && val > q.validation.max) {
            fieldErrors[key] = `Maximum value is ${q.validation.max}.`;
          }
        }
      } else if (q.inputType === "decimal") {
        if (typeof val !== "number" || Number.isNaN(val)) {
          fieldErrors[key] = "Must be a valid number.";
        }
      } else if (q.inputType === "url") {
        if (typeof val !== "string") {
          fieldErrors[key] = "Must be a valid URL.";
        } else {
          try {
            const u = new URL(val);
            if (u.protocol !== "https:" && u.protocol !== "http:") {
              fieldErrors[key] = "URL must start with http:// or https://.";
            }
          } catch {
            fieldErrors[key] = "Must be a valid URL.";
          }
        }
      } else if (q.inputType === "yes_no") {
        if (typeof val !== "boolean" && val !== "yes" && val !== "no") {
          fieldErrors[key] = "Must be yes or no.";
        }
      }
    }

    // Evaluate feature mappings for visible question
    if (q.featureMappings) {
      for (const fm of q.featureMappings) {
        if (evaluateRuleExpression(fm.when, activeAnswers)) {
          if (fm.mode === "RECOMMENDED") recommended.add(fm.featureKey);
          else if (fm.mode === "DEFAULT_SELECTED") defaultSelected.add(fm.featureKey);
          else if (fm.mode === "REQUIRED") requiredFeatures.add(fm.featureKey);
        }
      }
    }
  }

  return {
    visibleQuestionKeys,
    requiredQuestionKeys,
    activeAnswers,
    fieldErrors,
    featureRecommendations: {
      recommended: [...recommended],
      defaultSelected: [...defaultSelected],
      required: [...requiredFeatures],
    },
  };
}
