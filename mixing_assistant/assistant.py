"""The mixing assistant core: a chat loop where Claude can summarize and plot
mixing-run measurements by calling our tools.

This is the full tool-use loop (a while loop) with a small tool registry.
It combines what we built in steps 3 (the loop) and 4 (the plot).

Run it with:  uv run mixing_assistant/assistant.py
"""

import json
from pathlib import Path

import matplotlib

matplotlib.use("Agg")

import anthropic
import matplotlib.pyplot as plt
from dotenv import load_dotenv

load_dotenv()

MODEL = "claude-haiku-4-5"

# Absolute path, so charts always land in the same folder no matter which
# directory the server was started from.

PLOTS_DIR = Path(__file__).resolve().parent.parent / "plots"

# Our tools: plain Python functions


def summarize_measurements(values: list[float]) -> dict:
    return {
        "count": len(values),
        "mean": sum(values) / len(values),
        "min": min(values),
        "max": max(values),
    }


def plot_measurements(values: list[float], run_id: int) -> dict:
    # The arguments come from the model, so they are untrusted. int() accepts
    # 7 or "7" and raises on anything else, which keeps the file name to digits.
    run_id = int(run_id)
    PLOTS_DIR.mkdir(exist_ok=True)
    out_path = PLOTS_DIR / f"run_{run_id}.png"
    sample_index = list(range(1, len(values) + 1))
    plt.figure()
    plt.plot(sample_index, values, marker="o")
    plt.title(f"Mixing run {run_id}")
    plt.xlabel("Measurement #")
    plt.ylabel("Reading")
    plt.grid(True)
    plt.savefig(out_path)
    plt.close()
    return {"url": f"/plots/{out_path.name}"}


# Registry: map each tool name to the function that runs it.
TOOL_FUNCTIONS = {
    "summarize_measurements": summarize_measurements,
    "plot_measurements": plot_measurements,
}

# ---- Tool descriptions for Claude (JSON Schema) ----

TOOLS = [
    {
        "name": "summarize_measurements",
        "description": "Compute basic statistics (count, mean, min, max) over mixing-run measurements.",
        "input_schema": {
            "type": "object",
            "properties": {
                "values": {
                    "type": "array",
                    "items": {"type": "number"},
                    "description": "The numeric measurements.",
                },
            },
            "required": ["values"],
        },
    },
    {
        "name": "plot_measurements",
        "description": "Plot the measurements of a mixing run and save the chart as a PNG. Use when the user asks to see, plot, or visualize a run.",
        "input_schema": {
            "type": "object",
            "properties": {
                "values": {
                    "type": "array",
                    "items": {"type": "number"},
                    "description": "The numeric measurements.",
                },
                "run_id": {"type": "integer", "description": "The mixing run number."},
            },
            "required": ["values", "run_id"],
        },
    },
]


def run_tool(block, plots: list[str]) -> dict:
    """Run the tool Claude asked for and return a tool_result dict.

    Side effect: if the tool saved a chart, its URL is appended to `plots`.
    """
    try:
        function = TOOL_FUNCTIONS[block.name]
        output = function(**block.input)
    except Exception as exc:  # noqa: BLE001
        # Deliberately broad: whatever goes wrong (unknown tool, unexpected or
        # missing argument, bad value, empty list) Claude should hear about it
        # and fix its call, instead of the whole request crashing.
        return {
            "type": "tool_result",
            "tool_use_id": block.id,
            "is_error": True,
            "content": f"{type(exc).__name__}: {exc}",
        }
    if "url" in output:
        plots.append(output["url"])

    return {
        "type": "tool_result",
        "tool_use_id": block.id,
        "content": json.dumps(output),
    }


def ask(client, messages) -> tuple[str, list[str]]:
    """Send the conversation and keep running tools until Claude is done.

    Returns the final text answer and the URLs of any charts created.
    """
    plots: list[str] = []
    while True:
        message = client.messages.create(
            model=MODEL,
            max_tokens=800,
            tools=TOOLS,
            messages=messages,
        )
        messages.append({"role": "assistant", "content": message.content})

        if message.stop_reason != "tool_use":
            # Join every text block: the first block is not guaranteed to be text.
            answer = "".join(b.text for b in message.content if b.type == "text")
            if not answer.strip():
                answer = "The assistant returned no text. Try rephrasing your request."
            return answer, plots

        # Run every tool Claude asked for, then send the results back.
        tool_results = [
            run_tool(b, plots) for b in message.content if b.type == "tool_use"
        ]
        messages.append({"role": "user", "content": tool_results})


def main() -> None:
    client = anthropic.Anthropic()
    messages = [
        {
            "role": "user",
            "content": (
                "Here are the readings from mixing run 7: 0.8, 1.2, 0.95, 1.1, 0.7. "
                "Give me the average and then plot the run."
            ),
        }
    ]
    answer, plots = ask(client, messages)
    print("answer:", answer)
    print("plots:", plots)


if __name__ == "__main__":
    main()
