# ai-engineer-lab

A learning lab, built from scratch. Two goals:

1. **Read and write Python fluently** — understand what happens *behind* every
   line (coming from a C#/Java background, where the compiler and types make
   things explicit).
2. Build up to a **capstone** an AI engineer would ship: a LangGraph
   application with multiple architectures, a real ML/DL model as a node, and
   observability traces that explain *why* the model behaves as it does.

Every slice runs on its own and is understood before the next one starts.

## Roadmap

- [ ] **S0 — Python fluency** (`s0_python/`): the data model (dunders,
  callables), dynamic typing vs type hints, dicts & comprehensions,
  first-class functions & decorators.
- [ ] **S1 — LangGraph zoo** (`s1_langgraph/`): one runnable file per
  architecture (prompt chaining, routing, parallelization, orchestrator-workers,
  evaluator-optimizer, ReAct, reflection, supervisor, network, human-in-the-loop,
  persistence).
- [ ] **S2 — A model as a node** (`s2_model/`): an ML/DL model wired into the
  graph as one node among others.
- [ ] **S3 — Observability** (`s3_observability/`): traces that surface *why* —
  feature importance, confidence, grounding.

## Setup

This project uses [uv](https://docs.astral.sh/uv/). It is a collection of
runnable scripts, not an installable package.

```bash
uv run python s0_python/lesson01_callables.py
```
