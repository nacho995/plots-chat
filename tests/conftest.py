"""Shared test setup.

No test talks to the real Anthropic API. Setting a placeholder key before any
project module is imported guarantees it: `load_dotenv()` does not override a
variable that already exists, so the real key in `.env` is never picked up.
"""

import os
from types import SimpleNamespace

import pytest

os.environ["ANTHROPIC_API_KEY"] = "test-key-not-real"


@pytest.fixture
def plots_dir(tmp_path, monkeypatch):
    """Send charts to a throwaway folder instead of the project's plots/."""
    monkeypatch.setattr("mixing_assistant.assistant.PLOTS_DIR", tmp_path)
    return tmp_path


def text_block(text: str) -> SimpleNamespace:
    """A stand-in for the SDK's text content block."""
    return SimpleNamespace(type="text", text=text)


def tool_use_block(name: str, tool_input: dict, block_id: str = "toolu_1"):
    """A stand-in for the SDK's tool_use content block."""
    return SimpleNamespace(type="tool_use", name=name, id=block_id, input=tool_input)


class FakeClient:
    """Plays back scripted replies in place of `anthropic.Anthropic()`.

    Each reply is `(stop_reason, [content blocks])`. `calls` keeps a snapshot of
    the messages sent on every round, because `ask()` mutates its list in place.
    """

    def __init__(self, replies):
        self._replies = list(replies)
        self.calls: list[list[dict]] = []
        self.messages = SimpleNamespace(create=self._create)

    def _create(self, **kwargs):
        self.calls.append(list(kwargs["messages"]))
        stop_reason, content = self._replies.pop(0)
        return SimpleNamespace(stop_reason=stop_reason, content=content)
