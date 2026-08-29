# Adaptive simulation reference implementation

## The static scenario problem

Traditional simulations often follow a pre-authored tree. Designers must anticipate possible behavior, and complexity grows as branches multiply.

LIFE//SHIFT uses a different contract:

```text
Rules + state + constraints
        ↓
   Human action
        ↓
 Persistent simulation state
        ↓
      WebMCP
        ↓
   Director Cycle
   observe or intervene once
        ↓
  Bounded circumstance
        ↓
 Deterministic consequences
```

## Deterministic rules, adaptive progression

The application owns calculations, legal actions, scoring, state transitions, constraints, safety boundaries, and Director Budget.

The AI Director owns adaptive scenario progression: which bounded circumstance emerges, when it appears, and how a thread escalates. It cannot set cash, income, debt, net worth, skills, freedom, stability, wellbeing, or career scores.

Life strategy is the reference experience because the decisions are universally understandable. The same architecture can support leadership training, cybersecurity exercises, incident response, emergency management, sales training, and other decision environments.

## Guardrails

The hackathon MVP does not model death, suicide, severe disease, pregnancy, divorce, or crime. It does not ingest real medical or financial-account data.

## Limitations

Native WebMCP still requires a capable Chrome + ChatGPT session. The local adapter is a fallback that uses the same tools, not a fake auto-invoke of ChatGPT.
