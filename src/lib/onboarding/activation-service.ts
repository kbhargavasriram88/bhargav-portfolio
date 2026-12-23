export interface ProjectActivationCheckInput {
  requestWorkflowState: string;
  quoteVersionId: string | null;
  quoteState: string | null;
  quoteSuperseded: boolean;
  quoteRequiresCustomQuote: boolean;
  advanceDuePaise: number;
  verifiedAdvancePaise: number;
  documentReleasedByAdmin: boolean;
  documentVersionId: string | null;
  documentState: string | null;
  documentIsCurrentVersion: boolean;
  documentSuperseded: boolean;
  documentQuoteVersionId: string | null;
  approvalExistsOnCurrentVersion: boolean;
  existingProjectId: string | null;
}

export interface ProjectActivationCheckResult {
  eligible: boolean;
  alreadyActive: boolean;
  blockers: Array<{ code: string; message: string }>;
}

/**
 * Pure, atomic-ready evaluator for ALL 8 mandatory project activation invariants (SRS §5.3).
 * Payment evidence submission alone NEVER satisfies verifiedAdvancePaise.
 */
export function evaluateProjectActivationEligibility(
  input: ProjectActivationCheckInput
): ProjectActivationCheckResult {
  if (input.existingProjectId) {
    return {
      eligible: false,
      alreadyActive: true,
      blockers: [
        {
          code: "ALREADY_ACTIVE",
          message: "A project has already been activated for this request.",
        },
      ],
    };
  }

  const blockers: Array<{ code: string; message: string }> = [];

  if (input.requestWorkflowState !== "ACCEPTED") {
    blockers.push({
      code: "REQUEST_NOT_ACCEPTED",
      message: `Request must be ACCEPTED (current: ${input.requestWorkflowState}).`,
    });
  }

  if (
    !input.quoteVersionId ||
    input.quoteState !== "ACCEPTED" ||
    input.quoteSuperseded ||
    input.quoteRequiresCustomQuote
  ) {
    blockers.push({
      code: "QUOTE_NOT_ACCEPTED",
      message:
        "Current accepted, non-superseded, fully priced quotation is required.",
    });
  }

  if (input.verifiedAdvancePaise < input.advanceDuePaise) {
    blockers.push({
      code: "ADVANCE_NOT_VERIFIED",
      message: `Verified non-reversed advance (${input.verifiedAdvancePaise} paise) is below required advance (${input.advanceDuePaise} paise).`,
    });
  }

  if (!input.documentReleasedByAdmin) {
    blockers.push({
      code: "DOCUMENT_NOT_RELEASED",
      message: "Administrator must explicitly release project documents first.",
    });
  }

  if (
    !input.documentVersionId ||
    input.documentState !== "APPROVED" ||
    !input.documentIsCurrentVersion ||
    input.documentSuperseded ||
    !input.approvalExistsOnCurrentVersion
  ) {
    blockers.push({
      code: "DOCUMENT_NOT_APPROVED",
      message:
        "Client must explicitly approve the current, non-superseded document version.",
    });
  }

  if (
    input.quoteVersionId &&
    input.documentQuoteVersionId &&
    input.documentQuoteVersionId !== input.quoteVersionId
  ) {
    blockers.push({
      code: "VERSION_MISMATCH",
      message:
        "Approved document version does not match the current accepted quotation version.",
    });
  }

  return {
    eligible: blockers.length === 0,
    alreadyActive: false,
    blockers,
  };
}

/**
 * Post-activation safeguard: payment reversals or superseding scope revisions
 * place the project ON_HOLD for admin review — NEVER delete project records.
 */
export function evaluatePostActivationHold(params: {
  currentProjectStatus: string;
  verifiedAdvancePaise: number;
  advanceDuePaise: number;
  hasOpenRevisionOnApprovedDoc: boolean;
}): { shouldHold: boolean; reason?: string } {
  if (
    params.currentProjectStatus === "COMPLETED" ||
    params.currentProjectStatus === "CANCELLED"
  ) {
    return { shouldHold: false };
  }
  if (params.verifiedAdvancePaise < params.advanceDuePaise) {
    return {
      shouldHold: true,
      reason:
        "Verified advance fell below required threshold after payment reversal/adjustment. Project placed ON_HOLD for administrative review.",
    };
  }
  if (params.hasOpenRevisionOnApprovedDoc) {
    return {
      shouldHold: true,
      reason:
        "A superseding document revision was requested after activation. Project placed ON_HOLD pending re-authorization.",
    };
  }
  return { shouldHold: false };
}

export function buildDefaultProjectMilestones(kickoffDate = new Date()) {
  const addDays = (d: number) =>
    new Date(kickoffDate.getTime() + d * 24 * 60 * 60 * 1000);
  return [
    {
      sequence: 1,
      title: "Kickoff, Discovery & Architecture Lock",
      description: "Finalize content inventory, sitemap, and approved design direction.",
      targetDate: addDays(3),
      acceptanceCriteria: "Client confirms initial wireframe/sitemap.",
      status: "IN_PROGRESS" as const,
      progressPercent: 10,
    },
    {
      sequence: 2,
      title: "Core UI & Responsive Development",
      description: "Implement pages, bilingual/theme support, and core modules.",
      targetDate: addDays(12),
      acceptanceCriteria: "Staging preview available for review.",
      status: "PENDING" as const,
      progressPercent: 0,
    },
    {
      sequence: 3,
      title: "QA, Performance & Client UAT",
      description: "Verify forms, mobile responsiveness, accessibility, and revisions.",
      targetDate: addDays(18),
      acceptanceCriteria: "All agreed scope items verified on staging.",
      status: "PENDING" as const,
      progressPercent: 0,
    },
    {
      sequence: 4,
      title: "Final Handover & Launch",
      description: "Final balance settlement, domain/hosting launch, and training.",
      targetDate: addDays(21),
      acceptanceCriteria: "Production site live and credentials handed over.",
      status: "PENDING" as const,
      progressPercent: 0,
    },
  ];
}
