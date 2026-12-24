"""Centralized v1 API router prepared for future FleetVoice AI domain modules.

Planned v1 domain routers to be mounted in subsequent Phase 2 tasks:
- auth, organizations, workspaces
- fleet, drivers, shipments, trips
- incidents, approvals
- voice_agents, conversations
- workflows, knowledge_base, integrations
- analytics, billing, team, audit_logs, platform_admin
"""

from fastapi import APIRouter

from app.api.v1.endpoints import (
    agents,
    approvals,
    chat,
    demo,
    fleet,
    health,
    language,
    memory,
    organization_settings,
    organizations,
    rbac,
    realtime,
    shipments,
    speech,
    voice_agents,
)

api_v1_router = APIRouter()
api_v1_router.include_router(health.router)
api_v1_router.include_router(organizations.router)
api_v1_router.include_router(organization_settings.router)
api_v1_router.include_router(rbac.router)
api_v1_router.include_router(voice_agents.router)
api_v1_router.include_router(fleet.router)
api_v1_router.include_router(shipments.router)
api_v1_router.include_router(chat.router)
api_v1_router.include_router(memory.router)
api_v1_router.include_router(language.router)
api_v1_router.include_router(speech.router)
api_v1_router.include_router(realtime.router)
api_v1_router.include_router(demo.router)
api_v1_router.include_router(agents.router)
api_v1_router.include_router(approvals.router)
