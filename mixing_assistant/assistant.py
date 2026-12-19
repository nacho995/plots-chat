"""The mixing assistant core: a chat loop where Claude can summarize and plot
mixing-run measurements by calling our tools.

This is the full tool-use loop (a while loop) with a small tool registry.
It combines what we built in steps 3 (the loop) and 4 (the plot).

Run it with:  uv run mixing_assistant/assistant.py
"""

from pathlib import Path

import matplotlib

matplotlib.use("Agg")

import matplotlib.pyplot as plt

import anthropic
from dotenv import load_dotenv

load_dotenv()

MODEL = "claude-haiku-4-5"

# Our tools: plain Python functions

def summarize_measurements(values: list[float]) -> dict:
    return {
          "count": len(values),
          "mean": sum(values) / len(values),
          "min": min(values),
          "max": max(values),
      }

def plot_measurements(values: list[float], run_id: int, out_dir: str = "plots") -> dict:
      Path(out_dir).mkdir(exist_ok=True)
      out_path = f"{out_dir}/run_{run_id}.png"
      sample_index = list(range(1, len(values) + 1))
      plt.figure()
      plt.plot(sample_index, values, marker="o")
      plt.title(f"Mixing run {run_id}")
      plt.xlabel("Measurement #")
      plt.ylabel("Reading")
      plt.grid(True)
      plt.savefig(out_path)
      plt.close()
      return {"saved_to": out_path}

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
                "values": {"type": "array", "items": {"type": "number"},
                            "description": "The numeric measurements."},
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
                "values": {"type": "array", "items": {"type": "number"},
                            "description": "The numeric measurements."},
                "run_id": {"type": "integer", "description": "The mixing run number."},
            },
            "required": ["values", "run_id"],
        },
    },
]

def run_tool(block) -> dict:
    """Run the tool Claude asked for and return a tool_result dict."""
    function = TOOL_FUNCTIONS[block.name]
    output = function(**block.input)
    return {
          "type": "tool_result",
          "tool_use_id": block.id,
          "content": str(output),
      }
def ask(client, messages) -> str:
      """Send the conversation and keep running tools until Claude is done."""
      while True:
          message = client.messages.create(
              model=MODEL, max_tokens=800, tools=TOOLS, messages=messages,
          )
          messages.append({"role": "assistant", "content": message.content})

          if message.stop_reason != "tool_use":
              # No more tools wanted: return the final text answer.
              return message.content[0].text

          # Run every tool Claude asked for, then send the results back.
          tool_results = [run_tool(b) for b in message.content if b.type == "tool_use"]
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
    print(ask(client, messages))


if __name__ == "__main__":
    main()