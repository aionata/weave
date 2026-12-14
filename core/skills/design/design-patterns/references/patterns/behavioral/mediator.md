# Mediator Pattern

## Problem
Objects communicate directly with each other, creating tight coupling and making the system hard to change. You want to centralize complex communications.

## Structure

| Key Element | Role | Responsibility |
|-------------|------|----------------|
| Mediator | Interface | Defines interface for communicating with Colleague objects |
| ConcreteMediator | Implementation | Coordinates Colleague objects, knows and maintains them |
| Colleague | Interface | Defines interface for objects that communicate via Mediator |
| ConcreteColleague | Participant | Communicates with other colleagues through the Mediator |

### Reference implementation
*Add references to your codebase implementations here*

## When to Apply
- A set of objects communicate in well-defined but complex ways
- Reusing an object is difficult because it refers to many other objects
- Behavior distributed among classes should be customizable without subclassing
- You want to reduce the number of direct connections between objects

## Key Principles
- **Centralized communication** — all interaction goes through the mediator
- **Loose coupling** — colleagues don't know about each other
- **Single Responsibility** — communication logic is isolated
- **Trade-off** — mediator can become complex (a "god object")
- **One-to-many replaces many-to-many** — simplifies object relationships
