export type QualityCriterionKey =
  | 'greeting_quality'
  | 'driver_safety_verification'
  | 'identity_verification'
  | 'information_accuracy'
  | 'conversation_clarity'
  | 'tool_execution_correctness'
  | 'policy_compliance'
  | 'approval_compliance'
  | 'escalation_correctness'
  | 'resolution_completeness';

export type QualityReviewStatus = 'Pending Review' | 'Approved' | 'Needs Coaching';

export interface QualityCriterionScore {
  key: QualityCriterionKey;
  label: string;
  passed: boolean;
}

export interface QualityReview {
  id: string;
  conversationId: string;
  workspaceId: string;
  reviewerName: string;
  reviewedAt: string;
  manualRating: 1 | 2 | 3 | 4 | 5;
  status: QualityReviewStatus;
  criteria: QualityCriterionScore[];
  reviewerNotes: string;
  recommendations: string;
}
