# Decorator Pattern

## Problem
You need to add responsibilities to objects dynamically without affecting other objects. Subclassing for every combination of features leads to class explosion.

## Structure

| Key Element | Role | Responsibility |
|-------------|------|----------------|
| Component | Interface | Defines interface for objects that can have responsibilities added |
| ConcreteComponent | Base implementation | The object being decorated |
| Decorator | Abstract wrapper | Holds reference to a Component and conforms to Component interface |
| ConcreteDecorator | Specific enhancement | Adds responsibilities to the component |

### Reference implementation
*Add references to your codebase implementations here*

## When to Apply
- You need to add responsibilities to objects dynamically and transparently
- You want responsibilities that can be withdrawn
- Extension by subclassing is impractical due to too many combinations
- You want to wrap existing classes to add behavior
- You need to combine behaviors in various ways

## Key Principles
- **Single Responsibility** — each decorator adds one specific behavior
- **Open/Closed** — add new behaviors without modifying existing classes
- **Composition over inheritance** — decorators wrap objects, not extend classes
- **Stackable** — multiple decorators can be combined in any order
- **Transparent** — decorated object looks like the original to clients
