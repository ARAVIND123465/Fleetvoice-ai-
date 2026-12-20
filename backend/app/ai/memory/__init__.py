"""Conversation turn state and workspace-scoped operational memory boundaries.

Planned responsibilities:
- Short-term active call transcript buffer & speaker turn state
- Strict tenant/workspace isolation preventing cross-organization memory bleed
- Configurable TTL and redaction alignment with AuditGovernanceSettings
"""
