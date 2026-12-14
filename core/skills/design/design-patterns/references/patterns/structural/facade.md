# Facade Pattern

## Problem
A subsystem is complex with many interdependent classes. Clients need a simplified interface to the most common use cases without losing access to lower-level functionality.

## Structure

| Key Element | Role | Responsibility |
|-------------|------|----------------|
| Facade | Simplified interface | Provides simple methods that delegate to subsystem classes |
| Subsystem classes | Implementation | Perform the actual work, unaware of the facade |
| Client | Consumer | Uses the facade instead of calling subsystem directly |

### Reference implementation
*Add references to your codebase implementations here*

## When to Apply
- You want to provide a simple interface to a complex subsystem
- There are many dependencies between clients and implementation classes
- You want to layer your subsystems (facade as entry point to each layer)
- You need to decouple clients from subsystem implementation details

## Key Principles
- **Simplicity** — hide complexity behind a clean interface
- **Loose coupling** — reduce dependencies between clients and subsystem
- **Not restrictive** — clients can still access subsystem directly if needed
- **Single entry point** — provides a clear starting point for using the subsystem
- **Layering** — facades can be stacked for multi-level abstraction
