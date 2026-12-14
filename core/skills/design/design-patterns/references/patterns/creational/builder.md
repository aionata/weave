# Builder Pattern

## Problem
You need to construct complex objects step by step, and the construction process should allow different representations. Constructors with many parameters become unwieldy.

## Structure

| Key Element | Role | Responsibility |
|-------------|------|----------------|
| Builder | Interface | Declares construction steps for all product parts |
| ConcreteBuilder | Implementation | Implements construction steps and provides the result |
| Director | Orchestrator | Defines the order of construction steps |
| Product | Result | The complex object being built |

### Reference implementation
*Add references to your codebase implementations here*

## When to Apply
- The algorithm for creating a complex object should be independent of the parts and how they're assembled
- The construction process must allow different representations of the object
- You want to construct an object step by step, with optional parts
- You have constructors with many parameters (telescoping constructor anti-pattern)
- You need immutable objects that require complex initialization

## Key Principles
- **Step-by-step construction** — build objects incrementally
- **Same process, different results** — same construction steps can produce different representations
- **Fluent interface** — methods return the builder for chaining
- **Separate construction from representation** — the director doesn't know about concrete products
- **Encapsulate complexity** — hide intricate construction logic from clients
