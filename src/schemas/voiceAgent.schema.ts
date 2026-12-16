import { z } from 'zod';
import type { AgentConfiguration, VoiceAgent } from '@/types/voiceAgent.types';

export const agentIdentitySchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, 'Agent name must be at least 3 characters.')
    .max(70, 'Agent name cannot exceed 70 characters.'),
  description: z
    .string()
    .trim()
    .min(12, 'Provide a concise operational description (at least 12 characters).')
    .max(240, 'Description cannot exceed 240 characters.'),
  category: z.enum([
    'Driver Check-in',
    'Breakdown Assistance',
    'Shipment Tracking',
    'Warehouse Coordination',
    'Customer Support',
    'Delivery Confirmation',
    'Freight Booking',
    'Incident Escalation',
    'Custom',
  ]),
});

export const voiceConfigSchema = z.object({
  defaultLanguage: z.enum(['English', 'Tamil', 'Hindi', 'Kannada']),
  supportedLanguages: z
    .array(z.enum(['English', 'Tamil', 'Hindi', 'Kannada']))
    .min(1, 'Select at least one supported language.'),
  voiceProfileId: z.string().min(1, 'Select a simulated voice profile.'),
  openingGreeting: z
    .string()
    .trim()
    .min(10, 'Provide an opening greeting of at least 10 characters.'),
  closingMessage: z.string().trim().min(6, 'Provide a closing message.'),
});

export const instructionsSchema = z.object({
  role: z.string().trim().min(5, 'Define the agent role.'),
  primaryObjective: z.string().trim().min(8, 'Define the primary business objective.'),
  systemInstructions: z
    .string()
    .trim()
    .min(30, 'System instructions must contain at least 30 characters.'),
});

export const callSettingsSchema = z
  .object({
    inboundEnabled: z.boolean(),
    outboundEnabled: z.boolean(),
    browserVoiceEnabled: z.boolean(),
    maxCallDurationSec: z.number().min(60, 'Minimum call duration is 60 seconds.').max(1800),
    silenceTimeoutSec: z.number().min(3).max(60),
    retryAttempts: z.number().min(0).max(5),
    recordCalls: z.boolean(),
    recordingConsentMessage: z.string().trim(),
  })
  .superRefine((val, ctx) => {
    if (!val.inboundEnabled && !val.outboundEnabled && !val.browserVoiceEnabled) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          'Enable at least one simulated communication channel (Inbound, Outbound, or Browser).',
        path: ['inboundEnabled'],
      });
    }
    if (val.silenceTimeoutSec >= val.maxCallDurationSec) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Silence timeout must be strictly shorter than maximum call duration.',
        path: ['silenceTimeoutSec'],
      });
    }
    if (val.recordCalls && val.recordingConsentMessage.length < 10) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Provide a recording consent disclosure when call recording is enabled.',
        path: ['recordingConsentMessage'],
      });
    }
  });

export interface AgentPublishValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateAgentForPublish(agent: VoiceAgent): AgentPublishValidationResult {
  const errors: string[] = [];

  const identityRes = agentIdentitySchema.safeParse({
    name: agent.name,
    description: agent.description,
    category: agent.category,
  });
  if (!identityRes.success) {
    errors.push(...identityRes.error.issues.map((i) => i.message));
  }

  const config: AgentConfiguration = agent.config;
  const voiceRes = voiceConfigSchema.safeParse(config.voice);
  if (!voiceRes.success) {
    errors.push(...voiceRes.error.issues.map((i) => i.message));
  }

  if (!config.voice.supportedLanguages.includes(config.voice.defaultLanguage)) {
    errors.push('Default language must also be included in supported languages.');
  }

  const instRes = instructionsSchema.safeParse(config.instructions);
  if (!instRes.success) {
    errors.push(...instRes.error.issues.map((i) => i.message));
  }

  const callRes = callSettingsSchema.safeParse(config.callSettings);
  if (!callRes.success) {
    errors.push(...callRes.error.issues.map((i) => i.message));
  }

  const mandatoryRulesMissing = config.safety.approvalRules.some((rule) => !rule.mandatory);
  if (mandatoryRulesMissing || config.safety.approvalRules.length === 0) {
    errors.push('Mandatory human approval safety rules must remain enforced before publishing.');
  }

  if (!config.safety.requireRecordingConsent) {
    errors.push('Recording consent safeguard cannot be disabled on published fleet agents.');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
