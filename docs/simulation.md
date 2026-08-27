# Simulation rules

Every new run starts with the same Meridian Systems state. Different futures come from CEO decisions, deterministic calculations, persistent history, and bounded Director interventions.

## Quarter progression

At quarter end, the engine applies three months of recurring revenue minus expenses, updates customer health, adjusts morale and burnout, changes technical debt and product quality, advances time, regenerates Director Budget by 15, and recalculates financials.

Runway is derived from cash divided by monthly net burn. If revenue covers expenses, runway is shown as profitable.

## CEO behavior

Behavior metrics are derived from actions and clamped to 0–100. Rejecting financing increases control preference and risk tolerance. Product investment increases product focus and innovation. Cost reduction increases financial discipline but reduces morale and employee loyalty. Raising capital increases growth aggression while reducing founder control and ownership.

## Director Budget

The Director starts with 100 points, regains 15 per quarter, and spends points on semantic interventions. A competitor move costs 12–15 points, a customer opportunity costs 7, an employee event costs 10, investor interest costs 18, and acquisition interest costs 35. The engine rejects an intervention when the budget is insufficient.
