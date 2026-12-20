"""Verification tests ensuring Task 4 AI architectural modules are cleanly structured."""

import importlib

import pytest


@pytest.mark.parametrize(
    "module_path",
    [
        "app.ai",
        "app.ai.llm",
        "app.ai.speech",
        "app.ai.agents",
        "app.ai.memory",
        "app.ai.tools",
        "app.ai.rag",
        "app.ai.prompts",
        "app.ai.evaluation",
    ],
)
def test_ai_architecture_subpackages_import_cleanly(module_path: str) -> None:
    """All planned AI subsystem packages import cleanly with architectural docstrings."""
    mod = importlib.import_module(module_path)
    assert mod.__doc__ is not None
    assert len(mod.__doc__.strip()) > 20
