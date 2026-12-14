# Command Pattern

## Problem
You need to parameterize objects with operations, queue or log operations, or support undoable operations. Directly calling methods couples the invoker to specific receivers.

## Structure

| Key Element | Role | Responsibility |
|-------------|------|----------------|
| Command | Interface | Declares execute interface (and optionally undo) |
| ConcreteCommand | Implementation | Binds a Receiver to an action, implements execute |
| Invoker | Trigger | Asks the command to carry out the request |
| Receiver | Worker | Knows how to perform the actual operation |
| Client | Assembler | Creates commands and sets their receivers |

### Reference implementation
*Add references to your codebase implementations here*

## When to Apply
- You want to parameterize objects with actions to perform
- You need to specify, queue, and execute requests at different times
- You need to support undo/redo operations
- You need to support logging changes for crash recovery
- You want to structure a system around high-level operations built from primitives
- You need to decouple the object that invokes an operation from the one that performs it

## Key Principles
- **Encapsulate a request** — command objects represent actions
- **Decouple invoker from receiver** — invoker doesn't know what action is performed
- **Commands are first-class objects** — can be stored, passed, queued
- **Composable** — macro commands can contain other commands
- **Reversible** — store state needed for undo in the command
