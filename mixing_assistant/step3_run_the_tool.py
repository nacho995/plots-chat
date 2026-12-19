"""Step 3: complete the tool-use loop.

Now we actually RUN the function Claude asked for and send the result back,
so Claude can give a final answer.

The conversation is a growing list of messages:
1. user asks something
2. assistant replies with a tool_use request   <- we append this
3. user sends a tool_result with the output     <- we append this
4. assistant gives the final text answer

Run it with:  uv run mixing_assistant/step3_run_the_tool.py
"""

import anthropic
from dotenv import load_dotenv

load_dotenv()

MODEL = "claude-haiku-4-5"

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

def summarize_measurements(values: list[float]) -> dict:
    """ our code, claude never runs it we do"""
    return {
          "count": len(values),
          "mean": sum(values) / len(values),
          "min": min(values),
          "max": max(values),
      }

def main() -> None:
    client =anthropic.Anthropic()

    #The conversation starts with the users question
    messages = [
          {
              "role": "user",
              "content": (
                  "These are the readings from mixing run 7: "
                  "0.8, 1.2, 0.95, 1.1, 0.7. What is the average, and the max?"
              ),
          }
      ]

    # First call: Claude decides to use the tool.
    message = client.messages.create(
        model=MODEL,
        max_tokens=500,
        tools=TOOLS,
        messages=messages,
    )

    # Append Claude's whole reply (the tool_use request) to the conversation.
    messages.append({"role": "assistant", "content": message.content})

    # Find the tool_use block, run our function, build a tool_result.
    tool_results = []
    for block in message.content:
        if block.type == "tool_use" and block.name == "summarize_measurements":
            output = summarize_measurements(**block.input)  # we run it
            tool_results.append(
                {
                    "type": "tool_result",
                    "tool_use_id": block.id,     # links result to the request
                    "content": str(output),
                }
            )

    # Send the tool output back as a new user turn.
    messages.append({"role": "user", "content": tool_results})

    # Second call: now Claude has the numbers and writes the final answer.
    final = client.messages.create(
        model=MODEL,
        max_tokens=500,
        tools=TOOLS,
        messages=messages,
    )

    print(final.content[0].text)


if __name__ == "__main__":
    main()