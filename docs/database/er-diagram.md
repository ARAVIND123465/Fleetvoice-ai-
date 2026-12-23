# Entity Relationship Diagrams

## 1. High-Level Platform ER Diagram
```mermaid
erDiagram
  ORGANIZATIONS ||--o{ ORGANIZATION_MEMBERSHIPS : has
  USERS ||--o{ ORGANIZATION_MEMBERSHIPS : joins
  ORGANIZATIONS ||--o{ VOICE_AGENTS : owns
  ORGANIZATIONS ||--o{ DRIVERS : employs
  ORGANIZATIONS ||--o{ VEHICLES : operates
  ORGANIZATIONS ||--o{ CUSTOMERS : serves
  ORGANIZATIONS ||--o{ SHIPMENTS : tracks
  ORGANIZATIONS ||--o{ CONVERSATIONS : records
  ORGANIZATIONS ||--o{ INCIDENTS : logs
  ORGANIZATIONS ||--o{ WORKFLOWS : automates
  ORGANIZATIONS ||--o{ APPROVAL_REQUESTS : governs
  ORGANIZATIONS ||--o{ KNOWLEDGE_BASES : curates
  ORGANIZATIONS ||--o{ INTEGRATIONS : connects
  ORGANIZATIONS ||--o{ SUBSCRIPTIONS : bills
  ORGANIZATIONS ||--o{ AUDIT_LOGS : audits

  VOICE_AGENTS ||--o{ AGENT_VERSIONS : versions
  AGENT_VERSIONS ||--o{ CONVERSATIONS : handles
  SHIPMENTS ||--o{ CONVERSATIONS : discussed_in
  CONVERSATIONS ||--o{ CONVERSATION_MESSAGES : contains
  CONVERSATIONS ||--o{ CONVERSATION_MEMORY : remembers
  CONVERSATIONS ||--o{ INCIDENTS : triggers
  INCIDENTS ||--o{ APPROVAL_REQUESTS : requires
  APPROVAL_REQUESTS ||--o{ APPROVAL_DECISIONS : records
  APPROVAL_REQUESTS ||--o{ ESCALATION_REQUESTS : escalates
```

## 2. Fleet & Shipment Module
```mermaid
erDiagram
  DEPOTS ||--o{ VEHICLES : houses
  DRIVERS ||--o{ VEHICLE_ASSIGNMENTS : assigned
  VEHICLES ||--o{ VEHICLE_ASSIGNMENTS : assigned
  VEHICLES ||--o{ VEHICLE_LOCATION_EVENTS : emits
  CUSTOMERS ||--o{ SHIPMENTS : places
  ROUTES ||--o{ SHIPMENTS : guides
  SHIPMENTS ||--o{ SHIPMENT_STOPS : visits
  SHIPMENTS ||--o{ SHIPMENT_EVENTS : logs
  SHIPMENTS ||--o{ SHIPMENT_ASSIGNMENTS : dispatches
  SHIPMENTS ||--o{ DELIVERY_EXCEPTIONS : flags
```

## 3. Voice, Memory & Governance Module
```mermaid
erDiagram
  CONVERSATIONS ||--o{ CALL_SESSIONS : sessions
  CONVERSATIONS ||--o{ TRANSCRIPTS : transcribes
  CONVERSATIONS ||--o{ CALL_EVENTS : emits
  CONVERSATIONS ||--o| CALL_OUTCOMES : concludes
  CONVERSATIONS ||--o{ CONVERSATION_SUMMARIES : summarizes
  CONVERSATIONS ||--o{ EXTRACTED_ENTITIES : extracts
  CONVERSATIONS ||--o{ AGENT_CHECKPOINTS : checkpoints
  WORKFLOWS ||--o{ WORKFLOW_VERSIONS : versions
  WORKFLOW_VERSIONS ||--o{ WORKFLOW_EXECUTIONS : runs
  WORKFLOW_EXECUTIONS ||--o{ TOOL_EXECUTIONS : executes
```
