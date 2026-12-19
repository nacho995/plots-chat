"""Step 1: the smallest possible call to Claude.

Goal: prove we can talk to the Claude API before adding tools or plots.
Run it with:  uv run mixing_assistant/step1_hello_claude.py
"""

import os
import anthropic
from dotenv import load_dotenv

load_dotenv


def main() -> None:
    client = anthropic.Anthropic()

    message = client.messages.create(
        model= "claude-haiku-4-5",
        max_tokens= 300,
        messages=[
            {"role": "user", "content": "En una frase, qué eres?"}
        ],
    )

    print(message.content[0].text)

if __name__ == "__main__":
    main()