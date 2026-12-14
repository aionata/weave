# Adapter Pattern

## Problem
You have an existing class with a useful interface, but it's incompatible with the interface your code expects. You can't modify the existing class.

## Structure

| Key Element | Role | Responsibility |
|-------------|------|----------------|
| Target | Interface | Defines the interface the client uses |
| Adapter | Bridge | Converts the Adaptee interface to the Target interface |
| Adaptee | Existing class | Has the useful behavior but incompatible interface |
| Client | Consumer | Works with objects through the Target interface |

### Variants
- **Class Adapter** — uses multiple inheritance to adapt interfaces
- **Object Adapter** — uses composition, holding a reference to the adaptee

### Reference implementation
*Add references to your codebase implementations here*

## When to Apply
- You want to use an existing class but its interface doesn't match what you need
- You need to create a reusable class that cooperates with unrelated classes
- You need to use several existing subclasses but can't adapt each by subclassing
- You're integrating with third-party libraries or legacy code

## Key Principles
- **Single Responsibility** — separate interface conversion from business logic
- **Open/Closed** — add new adapters without changing existing code
- **Composition over inheritance** — object adapters are more flexible
- **Two-way adapters** — can make two incompatible interfaces work together
