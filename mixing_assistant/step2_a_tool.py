"""Step 2: give Claude a tool and watch it decide to use it.

Key idea: Claude does NOT run your Python function. When it wants data a tool
can provide, it returns a structured *request* ("call this tool with these
arguments"), and YOU run the function. That hand-off is the heart of tool use.

Here we only send the request and inspect what Claude asks for — we run the
function in the next step.

Run it with:  uv run mixing_assistant/step2_a_tool.py
"""

import anthropic
from dotenv import load_dotenv

load_dotenv()

# A tool is described to Claude as data: a name, a description, and the shape
# of its arguments (JSON Schema). Claude reads this to decide when/how to call it.
TOOLS = [
    {
        "name": "summarize_measurements",
        "description": (
            "Compute basic statistics (count, mean, min, max) over a list of "
            "numeric measurements from a mixing run."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "values": {
                    "type": "array",
                    "items": {"type": "number"},
                    "description": "The numeric measurements to summarize.",
                },
            },
            "required": ["values"],
        },
    }
]

def main() -> None:
    client= anthropic.Anthropic()

    message = client.messages.create(
        model="claude-haiku-5-5",
          max_tokens=500,
          tools=TOOLS,
          messages=[
              {
                  "role": "user",
                  "content": (
                      "These are the readings from mixing run 7: "
                      "0.8, 1.2, 0.95, 1.1, 0.7. What is the average?"
                  ),
              },
          ],
    )

    print("stop_reason:", message.stop_reason)

    #the response is a list of blocks. A tool request is a 'tool_use' block
    for block in message.content:
        if block.type == "text":
            print("TEXT:", block.text)
        elif block.type == "tool_use":
            print("TOOL CALL ->", block.name, "with", block.input)


if __name__ == "__main__":
    main()