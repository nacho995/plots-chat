"""Tests for the tools and the tool-use loop. Nothing here calls the API."""

import json

import pytest

from mixing_assistant.assistant import (
    TOOL_FUNCTIONS,
    TOOLS,
    ask,
    plot_measurements,
    run_tool,
    summarize_measurements,
)
from tests.conftest import FakeClient, text_block, tool_use_block

PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"


class TestSummarizeMeasurements:
    def test_computes_count_mean_min_max(self):
        assert summarize_measurements([1.0, 2.0, 3.0, 6.0]) == {
            "count": 4,
            "mean": 3.0,
            "min": 1.0,
            "max": 6.0,
        }

    def test_empty_list_raises(self):
        with pytest.raises(ZeroDivisionError):
            summarize_measurements([])


class TestPlotMeasurements:
    def test_saves_a_png_and_returns_its_url(self, plots_dir):
        result = plot_measurements([0.8, 1.2, 0.95], run_id=7)

        assert result == {"url": "/plots/run_7.png"}
        saved = plots_dir / "run_7.png"
        assert saved.read_bytes().startswith(PNG_SIGNATURE)

    def test_accepts_the_run_id_as_a_numeric_string(self, plots_dir):
        assert plot_measurements([1, 2], run_id="12") == {"url": "/plots/run_12.png"}

    @pytest.mark.parametrize("run_id", ["x/../../pwn", "../7", "7.png", None])
    def test_rejects_a_run_id_that_is_not_an_integer(self, plots_dir, run_id):
        with pytest.raises((ValueError, TypeError)):
            plot_measurements([1, 2], run_id=run_id)

        assert list(plots_dir.iterdir()) == []

    def test_creates_the_plots_folder_when_missing(self, tmp_path, monkeypatch):
        missing = tmp_path / "plots"
        monkeypatch.setattr("mixing_assistant.assistant.PLOTS_DIR", missing)

        plot_measurements([1, 2], run_id=1)

        assert (missing / "run_1.png").exists()


class TestRunTool:
    def test_returns_the_tool_output_as_json(self):
        plots: list[str] = []
        block = tool_use_block("summarize_measurements", {"values": [2, 4]}, "toolu_9")

        result = run_tool(block, plots)

        assert result["type"] == "tool_result"
        assert result["tool_use_id"] == "toolu_9"
        assert "is_error" not in result
        assert json.loads(result["content"]) == {
            "count": 2,
            "mean": 3.0,
            "min": 2,
            "max": 4,
        }
        assert plots == []

    def test_collects_the_url_of_a_chart(self, plots_dir):
        plots: list[str] = []
        block = tool_use_block("plot_measurements", {"values": [1, 2], "run_id": 3})

        run_tool(block, plots)

        assert plots == ["/plots/run_3.png"]

    @pytest.mark.parametrize(
        ("name", "tool_input", "error_name"),
        [
            ("no_such_tool", {}, "KeyError"),
            ("summarize_measurements", {"values": []}, "ZeroDivisionError"),
            ("summarize_measurements", {}, "TypeError"),
            (
                "plot_measurements",
                {"values": [1], "run_id": 1, "out_dir": "/tmp/elsewhere"},
                "TypeError",
            ),
            ("plot_measurements", {"values": [1], "run_id": "../x"}, "ValueError"),
        ],
    )
    def test_reports_a_failure_instead_of_raising(
        self, plots_dir, name, tool_input, error_name
    ):
        plots: list[str] = []

        result = run_tool(tool_use_block(name, tool_input), plots)

        assert result["is_error"] is True
        assert result["content"].startswith(error_name)
        assert plots == []
        assert list(plots_dir.iterdir()) == []


class TestToolDefinitions:
    def test_every_described_tool_has_a_function(self):
        assert {tool["name"] for tool in TOOLS} == set(TOOL_FUNCTIONS)


class TestAsk:
    def test_returns_the_text_when_no_tool_is_needed(self):
        client = FakeClient([("end_turn", [text_block("Hello.")])])
        messages = [{"role": "user", "content": "hi"}]

        answer, plots = ask(client, messages)

        assert answer == "Hello."
        assert plots == []
        assert len(client.calls) == 1

    def test_runs_the_tool_and_sends_its_result_back(self, plots_dir):
        client = FakeClient(
            [
                (
                    "tool_use",
                    [
                        text_block("Plotting."),
                        tool_use_block(
                            "plot_measurements",
                            {"values": [1, 2, 3], "run_id": 7},
                            "toolu_42",
                        ),
                    ],
                ),
                ("end_turn", [text_block("Here is run 7.")]),
            ]
        )

        answer, plots = ask(client, [{"role": "user", "content": "plot run 7"}])

        assert answer == "Here is run 7."
        assert plots == ["/plots/run_7.png"]
        # The second request carries: the question, Claude's tool call, our result.
        second_request = client.calls[1]
        assert [m["role"] for m in second_request] == ["user", "assistant", "user"]
        tool_result = second_request[2]["content"][0]
        assert tool_result["tool_use_id"] == "toolu_42"
        assert json.loads(tool_result["content"]) == {"url": "/plots/run_7.png"}

    def test_a_failing_tool_does_not_stop_the_conversation(self):
        client = FakeClient(
            [
                (
                    "tool_use",
                    [tool_use_block("summarize_measurements", {"values": []})],
                ),
                ("end_turn", [text_block("The list was empty.")]),
            ]
        )

        answer, _ = ask(client, [{"role": "user", "content": "average of nothing"}])

        assert answer == "The list was empty."
        assert client.calls[1][2]["content"][0]["is_error"] is True

    def test_joins_every_text_block(self):
        client = FakeClient([("end_turn", [text_block("Mean: "), text_block("2.0")])])

        answer, _ = ask(client, [{"role": "user", "content": "mean?"}])

        assert answer == "Mean: 2.0"

    @pytest.mark.parametrize("content", [[], [text_block("   ")]])
    def test_falls_back_to_a_notice_when_there_is_no_text(self, content):
        client = FakeClient([("end_turn", content)])

        answer, _ = ask(client, [{"role": "user", "content": "hi"}])

        assert answer == "The assistant returned no text. Try rephrasing your request."
