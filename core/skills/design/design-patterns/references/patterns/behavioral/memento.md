# Memento Pattern

## Problem
You need to capture and externalize an object's internal state so it can be restored later, without violating encapsulation.

## Structure

| Key Element | Role | Responsibility |
|-------------|------|----------------|
| Originator | State owner | Creates memento containing snapshot of its state, uses memento to restore |
| Memento | Snapshot | Stores internal state of Originator, protects against access by others |
| Caretaker | Storage | Keeps mementos, never operates on or examines their contents |

### Reference implementation
*Add references to your codebase implementations here*

## When to Apply
- You need to save snapshots of an object's state for later restoration
- A direct interface to obtain state would expose implementation details
- You need to implement undo/redo functionality
- You need checkpoint/rollback capability

## Key Principles
- **Preserve encapsulation** — internal state is captured without exposing it
- **Originator controls access** — only originator can store and retrieve from memento
- **Caretaker is unaware** — doesn't know what's in the memento
- **Memory consideration** — storing many mementos can be expensive
- **Wide vs narrow interface** — originator sees wide interface, others see narrow
