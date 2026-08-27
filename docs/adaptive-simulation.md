# Adaptive simulation reference implementation

## The static scenario problem

Traditional simulations often follow a pre-authored tree: a participant chooses from a fixed set of options, then the system presents a consequence that was written in advance. Designers must anticipate possible behavior, replayability is limited, and scenario complexity grows rapidly as branches multiply.

VENTURE//SHIFT explores a different interaction contract:

```text
Rules + objectives + state + constraints
                  ↓
             Human action
                  ↓
        Persistent simulation state
                  ↓
                WebMCP
                  ↓
           AI scenario Director
                  ↓
          Bounded new situation
                  ↓
       Deterministic consequences
```

## Deterministic rules, adaptive progression

The application owns mathematical calculations, legal actions, scoring, state transitions, success and failure conditions, scenario constraints, safety boundaries, and Director Budget. These remain trusted and measurable.

The AI Director owns adaptive scenario progression: which bounded situation emerges, when it appears, which persistent actor becomes relevant, and how an existing thread escalates. It cannot set cash, valuation, morale, scores, behavior metrics, or success state.

The business simulation is the reference implementation, not a generic training platform. The same architecture can later generalize to leadership development, cybersecurity exercises, incident response, sales, operations, emergency management, workplace safety, compliance, supply-chain planning, or command simulation.

## Training implications

An After Action Review makes the training connection explicit without turning this MVP into courseware. It uses real final state, real history, real Director events, and deterministic leadership and performance metrics to show what the participant did and how the scenario evolved.

## Limitations

The MVP has one business domain, a small actor set, local persistence, and a local fallback for browsers without WebMCP. It does not provide instructors, accounts, LMS integration, multi-tenancy, a scenario builder, or production training analytics. Those are future product directions rather than current claims.
