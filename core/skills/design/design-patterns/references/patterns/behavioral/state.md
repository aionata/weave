# State Pattern

## Problem
An object's behavior depends on its state, and it must change behavior at runtime based on that state. Large conditionals checking state become hard to maintain.

## Structure

| Key Element | Role | Responsibility |
|-------------|------|----------------|
| Context | Host | Maintains instance of ConcreteState, delegates state-specific behavior |
| State | Interface | Defines interface for encapsulating behavior associated with a state |
| ConcreteState | Implementation | Implements behavior for a specific state of the Context |

### Reference implementation
*Add references to your codebase implementations here*

## When to Apply
- An object's behavior depends on its state, and must change at runtime
- Operations have large conditionals that depend on object state
- You want to make state transitions explicit
- You want to localize state-specific behavior and partition behavior by state

## Key Principles
- **Encapsulate state-specific behavior** — each state is a class
- **Make transitions explicit** — state changes are clear, not hidden in conditionals
- **Single Responsibility** — each state class handles one state's behavior
- **Open/Closed** — new states can be added without changing existing ones
- **State objects can be shared** — if they have no instance variables (flyweight)
