# Template Method Pattern

## Problem
You have an algorithm where some steps are invariant and some vary. You want to define the skeleton once and let subclasses override specific steps without changing the algorithm's structure.

## Structure

| Key Element | Role | Responsibility |
|-------------|------|----------------|
| AbstractClass | Template | Defines the template method and abstract primitive operations |
| ConcreteClass | Implementation | Implements the primitive operations to carry out subclass-specific steps |

### Method Types
- **Template method** — defines the algorithm skeleton, calls primitive operations
- **Primitive operations** — abstract operations that subclasses must implement
- **Hook operations** — provide default behavior that subclasses may override
- **Concrete operations** — invariant steps defined in the abstract class

### Reference implementation
*Add references to your codebase implementations here*

## When to Apply
- You want to implement invariant parts of an algorithm once, leaving variants to subclasses
- You want to control subclass extensions (only specific points can be overridden)
- You have common behavior among subclasses that should be factored into a common class

## Key Principles
- **Inversion of control** — parent class calls subclass operations (Hollywood Principle)
- **Code reuse** — common code is in the base class
- **Controlled extension** — only designated methods can be overridden
- **Hooks vs abstract methods** — hooks are optional, abstract methods are required
- **Minimize primitive operations** — fewer methods to override means easier subclassing
