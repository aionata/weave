# Bridge Pattern

## Problem
An abstraction and its implementation are tightly coupled. Changes to one require changes to the other. You want both to vary independently.

## Structure

| Key Element | Role | Responsibility |
|-------------|------|----------------|
| Abstraction | Interface | Defines the abstraction's interface, holds reference to Implementor |
| RefinedAbstraction | Extended interface | Extends the Abstraction interface |
| Implementor | Interface | Defines interface for implementation classes |
| ConcreteImplementor | Implementation | Implements the Implementor interface |

### Reference implementation
*Add references to your codebase implementations here*

## When to Apply
- You want to avoid a permanent binding between abstraction and implementation
- Both abstractions and implementations should be extensible by subclassing
- Changes to implementation shouldn't affect clients
- You have a proliferation of classes from combining multiple dimensions of variation
- You want to share an implementation among multiple objects

## Key Principles
- **Decouple abstraction from implementation** — they can vary independently
- **Composition over inheritance** — abstraction holds a reference to implementor
- **Reduce class explosion** — avoid n*m subclasses for n abstractions and m implementations
- **Runtime binding** — implementation can be selected or changed at runtime
