# Composite Pattern

## Problem
You need to represent part-whole hierarchies where clients should treat individual objects and compositions uniformly. Tree structures should be traversable without type checking.

## Structure

| Key Element | Role | Responsibility |
|-------------|------|----------------|
| Component | Interface | Declares interface for objects in the composition |
| Leaf | Terminal node | Represents leaf objects with no children |
| Composite | Container | Stores child components and implements child-related operations |
| Client | Consumer | Manipulates objects through the Component interface |

### Reference implementation
*Add references to your codebase implementations here*

## When to Apply
- You want to represent part-whole hierarchies of objects
- Clients should ignore the difference between compositions and individual objects
- You need to treat all objects in a structure uniformly
- You're building tree structures (file systems, UI components, org charts)

## Key Principles
- **Uniform treatment** — clients use the same interface for leaves and composites
- **Recursive composition** — composites can contain other composites
- **Simplify client code** — no type checking or special cases needed
- **Trade-off: type safety vs uniformity** — leaf nodes may have no-op child operations
