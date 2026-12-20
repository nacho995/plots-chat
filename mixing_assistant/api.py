"""Step A: expose the mixing assistant as a web service with FastAPI.

This wraps the exact same brain (assistant.ask) behind an HTTP endpoint, so a
NestJS backend — or a browser — can talk to it. We do NOT rewrite the logic.

Run it with (from the project root):
uv run uvicorn mixing_assistant.api:app --reload
Then open http://127.0.0.1:8000/docs to try it in the browser.
"""

from pathlib import Path
from typing import Literal

import anthropic
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from mixing_assistant.assistant import ask

app = FastAPI(title="Mixing Assistant")


# Make sure the folder exists, then serve plots at /plots/<file>.png
Path("plots").mkdir(exist_ok=True)
app.mount("/plots", StaticFiles(directory="plots"), name="plots")


client= anthropic.Anthropic()

class ChatMessage(BaseModel):
    """one turn of conversation"""
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1)

class ChatRequest(BaseModel):
    """The json body the client must send: the whole conversation"""
    
    messages: list[ChatMessage] = Field(min_length=1)

class ChatResponse(BaseModel):
    answer: str
    plots: list[str]

@app.post("/chat")
def chat(request: ChatRequest) -> ChatResponse:
    # The service keeps no memory: the client sends the full history every time
    messages = [m.model_dump() for m in request.messages]
    answer, plots = ask(client, messages)
    return ChatResponse(answer=answer, plots=plots)