"""Comprehensive tests for AI Task 12: Human-in-the-Loop Approval & Escalation System."""

import asyncio
import concurrent.futures
import time

import pytest
from fastapi.testclient import TestClient

from app.ai.approvals.exceptions import (
    ApprovalConflictError,
    ApprovalExecutionBlockedError,
    ApprovalExpiredError,
    ApprovalForbiddenError,
    ApprovalInvalidatedError,
    ApprovalUnauthorizedError,
    ApprovalValidationError,
)
from app.ai.approvals.execution_guard import verify_execution_guard
from app.ai.approvals.interrupt_graph import build_approval_interrupt_graph
from app.ai.approvals.manager import ApprovalManager
from app.ai.approvals.messages import get_voice_approval_message
from app.ai.approvals.policies import evaluate_action_policy
from app.ai.approvals.schemas import (
    ApprovalLifecycleStatus,
    ApprovalPermission,
    ApprovalPriority,
    ExecutionStatus,
    ReviewerRole,
)
from app.ai.approvals.service import ApprovalService
from app.ai.approvals.validator import compute_action_fingerprint, validate_transition
from app.core.config import Settings
from app.main import create_app


def _make_settings(**overrides) -> Settings:
    defaults = {
        "APP_ENV": "test",
        "HUMAN_APPROVAL_ENABLED": True,
        "APPROVAL_EXECUTION_MODE": "simulation",
        "APPROVAL_DEFAULT_TTL_SECONDS": 900,
        "APPROVAL_ESCALATION_AFTER_SECONDS": 300,
        "APPROVAL_MAX_PENDING_PER_SESSION": 10,
        "APPROVAL_DEV_REVIEWER_SECRET": "test-reviewer-secret-1234567890",
    }
    defaults.update(overrides)
    return Settings(**defaults)


def _create_sample_approval(manager: ApprovalManager, **overrides):
    kwargs = {
        "session_id": "sess_apr_01",
        "thread_id": "thr_apr_01",
        "agent_run_id": "run_apr_01",
        "action_id": "act_recovery_01",
        "action_type": "REQUEST_RECOVERY",
        "action_description": "Dispatch tow truck for KA-01-AB-1234 near Salem.",
        "validated_parameters": {"vehicle_id": "KA-01-AB-1234", "location": "Salem"},
        "plan_id": "pln_01",
        "plan_version": 1,
        "incident_id": "INC-101",
        "incident_version": 1,
        "workflow": "breakdown",
        "language": "en-IN",
        "priority": ApprovalPriority.HIGH,
        "safety_confirmed": True,
    }
    kwargs.update(overrides)
    return manager.create_request(**kwargs)


def test_policy_engine_deterministic_rules() -> None:
    read_only = evaluate_action_policy(action_type="LOOKUP_SHIPMENT")
    assert read_only.requires_approval is False
    assert read_only.is_read_only is True

    recovery = evaluate_action_policy(action_type="REQUEST_RECOVERY")
    assert recovery.requires_approval is True
    assert recovery.required_permission == ApprovalPermission.APPROVE_RECOVERY
    assert recovery.required_approver_role == ReviewerRole.DISPATCHER

    spend = evaluate_action_policy(action_type="APPROVE_EXPENDITURE", estimated_cost=15000.0)
    assert spend.requires_approval is True
    assert spend.required_permission == ApprovalPermission.APPROVE_EXPENDITURE
    assert spend.required_approver_role == ReviewerRole.FINANCE_APPROVER
    assert spend.priority == ApprovalPriority.HIGH

    unknown = evaluate_action_policy(action_type="MYSTERY_MUTATION")
    assert unknown.requires_approval is True
    assert unknown.required_permission == ApprovalPermission.REVIEW


def test_config_forbids_auto_approve_and_external_execution() -> None:
    with pytest.raises(ValueError, match="APPROVAL_AUTO_APPROVE_ENABLED"):
        _make_settings(APPROVAL_AUTO_APPROVE_ENABLED=True)
    with pytest.raises(ValueError, match="APPROVAL_EXTERNAL_EXECUTION_ENABLED"):
        _make_settings(APPROVAL_EXTERNAL_EXECUTION_ENABLED=True)


def test_dev_reviewer_auth_blocks_public_demo_super_admin_and_production() -> None:
    manager = ApprovalManager(_make_settings())
    token, principal = manager.auth.issue_token(
        reviewer_id="rev_disp_1",
        display_name="Dispatcher One",
        role=ReviewerRole.DISPATCHER,
    )
    verified = manager.auth.verify_token(token)
    assert verified.reviewer_id == principal.reviewer_id
    assert ApprovalPermission.APPROVE_RECOVERY in verified.permissions

    with pytest.raises(ApprovalUnauthorizedError):
        manager.auth.verify_token("demo_visitor_token")

    with pytest.raises(ApprovalUnauthorizedError):
        manager.auth.verify_token(f"{token}tampered")

    sa_token, _ = manager.auth.issue_token(
        reviewer_id="sa_1",
        display_name="Platform SA",
        role=ReviewerRole.PLATFORM_SUPER_ADMIN,
    )
    sa_principal = manager.auth.verify_token(sa_token)
    assert sa_principal.permissions == []

    req, _ = _create_sample_approval(manager)
    with pytest.raises(ApprovalForbiddenError):
        manager.decisions.apply_approve(approval_id=req.approval_id, reviewer=sa_principal)

    prod_manager = ApprovalManager(_make_settings(APP_ENV="production"))
    with pytest.raises(ApprovalForbiddenError):
        prod_manager.auth.issue_token(
            reviewer_id="rev_1",
            display_name="Prod",
            role=ReviewerRole.DISPATCHER,
        )


def test_idempotent_creation_and_fingerprint_validation() -> None:
    manager = ApprovalManager(_make_settings())
    first, created_first = _create_sample_approval(manager)
    second, created_second = _create_sample_approval(manager)
    assert created_first is True
    assert created_second is False
    assert first.approval_id == second.approval_id

    _, dispatcher = manager.auth.issue_token(
        reviewer_id="rev_1", display_name="Disp", role=ReviewerRole.DISPATCHER
    )
    with pytest.raises(ApprovalInvalidatedError):
        manager.decisions.apply_approve(
            approval_id=first.approval_id,
            reviewer=dispatcher,
            expected_fingerprint="deadbeefdeadbeef",
        )

    with pytest.raises(ApprovalConflictError):
        manager.decisions.apply_approve(
            approval_id=first.approval_id,
            reviewer=dispatcher,
            expected_version=99,
        )


def test_lifecycle_transitions_and_mandatory_reasons() -> None:
    manager = ApprovalManager(_make_settings())
    _, dispatcher = manager.auth.issue_token(
        reviewer_id="rev_1", display_name="Disp", role=ReviewerRole.DISPATCHER
    )
    req, _ = _create_sample_approval(manager, action_id="act_rej_01")

    with pytest.raises(ApprovalValidationError):
        manager.decisions.apply_reject(approval_id=req.approval_id, reviewer=dispatcher, reason=" ")

    rejected = manager.decisions.apply_reject(
        approval_id=req.approval_id,
        reviewer=dispatcher,
        reason="Vehicle already moved to safe depot.",
    )
    assert rejected.status == ApprovalLifecycleStatus.REJECTED

    with pytest.raises(ApprovalConflictError):
        validate_transition(rejected.status, ApprovalLifecycleStatus.APPROVED)

    req2, _ = _create_sample_approval(manager, action_id="act_rev_01")
    with pytest.raises(ApprovalValidationError):
        manager.decisions.apply_revision_request(
            approval_id=req2.approval_id, reviewer=dispatcher, feedback=""
        )
    revised = manager.decisions.apply_revision_request(
        approval_id=req2.approval_id,
        reviewer=dispatcher,
        feedback="Provide an alternative flatbed closer to Salem.",
    )
    assert revised.status == ApprovalLifecycleStatus.REVISION_REQUESTED


def test_concurrent_reviewer_decisions_single_winner() -> None:
    manager = ApprovalManager(_make_settings())
    req, _ = _create_sample_approval(manager, action_id="act_conc_01")
    _, rev1 = manager.auth.issue_token(
        reviewer_id="rev_a", display_name="A", role=ReviewerRole.DISPATCHER
    )
    _, rev2 = manager.auth.issue_token(
        reviewer_id="rev_b", display_name="B", role=ReviewerRole.DISPATCHER
    )

    def attempt(rev):
        try:
            manager.decisions.apply_approve(approval_id=req.approval_id, reviewer=rev)
            return "ok"
        except ApprovalConflictError:
            return "conflict"

    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
        results = sorted(pool.map(attempt, [rev1, rev2]))
    assert results == ["conflict", "ok"]


def test_execution_guard_idempotency_and_failure_simulation() -> None:
    asyncio.run(_test_execution_guard_idempotency_and_failure_simulation())


async def _test_execution_guard_idempotency_and_failure_simulation() -> None:
    manager = ApprovalManager(_make_settings())
    _, dispatcher = manager.auth.issue_token(
        reviewer_id="rev_1", display_name="Disp", role=ReviewerRole.DISPATCHER
    )
    req, _ = _create_sample_approval(manager, action_id="act_exec_01")

    # Cannot execute while PENDING
    with pytest.raises(ApprovalExecutionBlockedError):
        verify_execution_guard(
            req=req,
            reviewer=dispatcher,
            execution_mode="simulation",
            external_execution_enabled=False,
            executed_idempotency_keys=set(),
        )

    approved = manager.decisions.apply_approve(approval_id=req.approval_id, reviewer=dispatcher)
    # Tampered parameter fails fingerprint check
    tampered = approved.model_copy(
        update={"validated_parameters": {"vehicle_id": "TAMPERED", "location": "Nowhere"}}
    )
    with pytest.raises(ApprovalExecutionBlockedError):
        verify_execution_guard(
            req=tampered,
            reviewer=dispatcher,
            execution_mode="simulation",
            external_execution_enabled=False,
            executed_idempotency_keys=set(),
        )

    executed, sim_res = await manager.execute_approved(
        approval_id=req.approval_id,
        reviewer=dispatcher,
    )
    assert executed.status == ApprovalLifecycleStatus.EXECUTED
    assert sim_res.status == ExecutionStatus.EXECUTED_SIMULATION
    assert sim_res.external_operation_executed is False

    # Duplicate execution blocked
    with pytest.raises(ApprovalExecutionBlockedError):
        await manager.execute_approved(approval_id=req.approval_id, reviewer=dispatcher)

    # Simulated failure path
    req_fail, _ = _create_sample_approval(manager, action_id="act_exec_fail")
    manager.decisions.apply_approve(approval_id=req_fail.approval_id, reviewer=dispatcher)
    failed, fail_res = await manager.execute_approved(
        approval_id=req_fail.approval_id,
        reviewer=dispatcher,
        simulate_failure=True,
    )
    assert failed.status == ApprovalLifecycleStatus.EXECUTION_FAILED
    assert fail_res.status == ExecutionStatus.EXECUTION_FAILED


def test_langgraph_interrupt_and_resume_end_to_end() -> None:
    asyncio.run(_test_langgraph_interrupt_and_resume_end_to_end())


async def _test_langgraph_interrupt_and_resume_end_to_end() -> None:
    settings = _make_settings()
    manager = ApprovalManager(settings)
    graph = build_approval_interrupt_graph(interrupt_handler=manager.interrupts)
    service = ApprovalService(settings=settings, manager=manager, graph_provider=lambda: graph)

    thread_id = "thr_e2e_01"
    initial = {
        "session_id": "sess_e2e_01",
        "thread_id": thread_id,
        "agent_run_id": "run_e2e_01",
        "action_id": "act_e2e_recovery",
        "action_type": "REQUEST_RECOVERY",
        "action_description": "Simulated roadside recovery for TN-09-ZZ-7788.",
        "validated_parameters": {"vehicle_id": "TN-09-ZZ-7788", "location": "Hosur"},
        "plan_id": "pln_e2e",
        "plan_version": 1,
        "incident_id": "INC-E2E-1",
        "incident_version": 1,
        "workflow": "breakdown",
        "language": "ta-IN",
        "priority": "high",
        "safety_confirmed": True,
    }

    # Step 1: Invoke graph -> pauses at LangGraph interrupt()
    paused = await graph.ainvoke(initial, config={"configurable": {"thread_id": thread_id}})
    assert "__interrupt__" in paused
    pending_list = manager.repository.list_for_session("sess_e2e_01")
    assert len(pending_list) == 1
    approval = pending_list[0]
    assert approval.status == ApprovalLifecycleStatus.PENDING

    # Step 2: Authorized reviewer approves -> executes simulation & resumes LangGraph thread
    _, dispatcher = manager.auth.issue_token(
        reviewer_id="rev_e2e", display_name="Dev Dispatcher", role=ReviewerRole.DISPATCHER
    )
    decision_resp = await service.approve(
        approval_id=approval.approval_id,
        reviewer=dispatcher,
        comment="Verified simulated recovery provider availability.",
    )
    assert decision_resp.resumed_workflow is True
    assert decision_resp.execution_status == ExecutionStatus.EXECUTED_SIMULATION
    assert decision_resp.approval.status == ApprovalLifecycleStatus.EXECUTED
    assert decision_resp.voice_language == "ta-IN"

    # Step 3: Verify no duplicate approval created on node replay
    assert len(manager.repository.list_for_session("sess_e2e_01")) == 1

    # Step 4: Verify audit trail recorded complete lifecycle
    events = [e.event_type for e in manager.audit.list_for_approval(approval.approval_id)]
    assert "approval_requested" in events
    assert "workflow_interrupted" in events
    assert "approval_granted" in events
    assert "execution_started" in events
    assert "execution_completed" in events
    assert "workflow_resumed" in events

    # Step 5: Verify resumed graph final state
    final_snap = graph.get_state({"configurable": {"thread_id": thread_id}})
    assert final_snap.values["decision"] == "APPROVE"
    assert final_snap.values["execution_status"] == "executed_simulation"
    assert final_snap.values["outcome_message"] == get_voice_approval_message(
        "ta-IN", "executed_simulation"
    )


def test_expiration_escalation_and_multilingual_messages() -> None:
    manager = ApprovalManager(
        _make_settings(APPROVAL_DEFAULT_TTL_SECONDS=60, APPROVAL_ESCALATION_AFTER_SECONDS=30)
    )
    req, _ = _create_sample_approval(manager, ttl_seconds=60)
    # Simulate waiting past escalation threshold
    aged = req.model_copy(update={"created_at_epoch": int(time.time()) - 40})
    manager.repository.save(aged)
    manager.sweep_expirations_and_escalations()

    refreshed = manager.repository.get(req.approval_id)
    assert refreshed.escalation_status.value == "escalated"
    assert refreshed.status == ApprovalLifecycleStatus.PENDING  # Never auto-approved

    # Expire via session cleanup
    expired_count = manager.expire_session_approvals(req.session_id)
    assert expired_count == 1
    assert manager.repository.get(req.approval_id).status == ApprovalLifecycleStatus.EXPIRED

    _, dispatcher = manager.auth.issue_token(
        reviewer_id="rev_1", display_name="Disp", role=ReviewerRole.DISPATCHER
    )
    with pytest.raises(ApprovalConflictError):
        manager.decisions.apply_approve(approval_id=req.approval_id, reviewer=dispatcher)

    # Pending approval whose TTL just elapsed raises ApprovalExpiredError
    stale_pending, _ = _create_sample_approval(manager, action_id="act_ttl_elapsed", ttl_seconds=60)
    manager.repository.save(
        stale_pending.model_copy(update={"expires_at_epoch": int(time.time()) - 5})
    )
    with pytest.raises(ApprovalExpiredError):
        manager.decisions.apply_approve(approval_id=stale_pending.approval_id, reviewer=dispatcher)

    for lang in ("en-IN", "ta-IN", "hi-IN", "kn-IN"):
        assert len(get_voice_approval_message(lang, "approval_required")) > 10
        assert len(get_voice_approval_message(lang, "executed_simulation")) > 10


def test_api_endpoints_and_memory_integration() -> None:
    app = create_app(_make_settings())
    client = TestClient(app)

    # Public preview works without reviewer token and cannot approve
    preview = client.get("/api/v1/approvals/public-preview")
    assert preview.status_code == 200
    assert preview.json()["can_approve"] is False

    # Internal queue rejects missing token
    assert client.get("/api/v1/approvals").status_code == 401
    assert client.get("/api/v1/approvals/statistics").status_code == 401

    # Mint dev reviewer session
    tok_resp = client.post(
        "/api/v1/approvals/reviewer-session",
        json={
            "reviewer_id": "rev_api_1",
            "display_name": "API Dispatcher",
            "role": "dispatcher",
        },
    )
    assert tok_resp.status_code == 200
    headers = {"X-Reviewer-Token": tok_resp.json()["token"]}

    # Seed one approval & matching memory session
    approval_svc = app.state.approval_service
    mem_mgr = app.state.memory_manager
    sess_id = mem_mgr.ensure_session("sess_api_01", scope="internal").session_id
    req, _ = _create_sample_approval(
        approval_svc.manager,
        session_id=sess_id,
        action_id="act_api_01",
    )

    stats = client.get("/api/v1/approvals/statistics", headers=headers)
    assert stats.status_code == 200
    assert stats.json()["pending"] >= 1

    listed = client.get("/api/v1/approvals?status=PENDING", headers=headers)
    assert listed.status_code == 200
    assert any(i["approval_id"] == req.approval_id for i in listed.json()["items"])

    esc = client.post(
        f"/api/v1/approvals/{req.approval_id}/escalate",
        headers=headers,
        json={"reason": "High priority highway delay"},
    )
    assert esc.status_code == 200
    assert esc.json()["simulation"] is True

    fp = compute_action_fingerprint(
        action_id=req.action_id,
        action_type=req.action_type,
        validated_parameters=req.validated_parameters,
        plan_id=req.plan_id,
        plan_version=req.plan_version,
        incident_version=req.incident_version,
        workflow=req.workflow,
    )
    approved = client.post(
        f"/api/v1/approvals/{req.approval_id}/approve",
        headers=headers,
        json={
            "comment": "Approved in test simulation.",
            "expected_version": req.version + 1,
            "expected_fingerprint": fp,
        },
    )
    assert approved.status_code == 200
    assert approved.json()["execution_status"] == "executed_simulation"

    timeline = client.get(f"/api/v1/approvals/{req.approval_id}/timeline", headers=headers)
    assert timeline.status_code == 200
    assert len(timeline.json()["events"]) >= 4
    assert len(timeline.json()["escalations"]) == 1

    # Memory manager updated without reviewer PII
    rec = mem_mgr._store.get_session(sess_id, scope="internal")
    assert rec is not None
    assert rec.working_memory.pending_proposed_actions[0]["approval_id"] == req.approval_id
    assert (
        rec.working_memory.pending_proposed_actions[0]["execution_status"] == "executed_simulation"
    )
