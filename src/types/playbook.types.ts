import type { BusinessToolId } from './agentTool.types';
import type { ExtendedIncidentCategory } from './incident.types';

export interface IncidentPlaybook {
  id: string;
  workspaceId: string;
  name: string;
  applicableCategory: ExtendedIncidentCategory;
  description: string;
  triggerConditions: string[];
  requiredInformation: string[];
  verificationSteps: string[];
  recommendedActions: string[];
  requiredToolIds: BusinessToolId[];
  approvalRequirements: string[];
  mandatorySafetyLocks: string[];
  escalationConditions: string[];
  completionChecklist: string[];
  isTemplate: boolean;
  updatedAt: string;
}
