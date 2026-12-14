# Flyweight Pattern

## Problem
You need to support a large number of fine-grained objects efficiently. Creating individual objects for each would consume too much memory.

## Structure

| Key Element | Role | Responsibility |
|-------------|------|----------------|
| Flyweight | Interface | Declares interface for receiving extrinsic state |
| ConcreteFlyweight | Shared object | Stores intrinsic (shared) state |
| UnsharedConcreteFlyweight | Non-shared object | Not all flyweights need to be shared |
| FlyweightFactory | Manager | Creates and manages flyweight objects, ensures sharing |
| Client | Consumer | Maintains extrinsic state and passes it to flyweights |

### Key Concepts
- **Intrinsic state** — stored in the flyweight, shared, context-independent
- **Extrinsic state** — stored by client, passed to flyweight when needed, context-dependent

### Reference implementation
*Add references to your codebase implementations here*

## When to Apply
- An application uses a large number of objects
- Storage costs are high because of the sheer quantity of objects
- Most object state can be made extrinsic
- Many groups of objects can be replaced by relatively few shared objects
- The application doesn't depend on object identity

## Key Principles
- **Separate intrinsic from extrinsic** — share what's common, externalize what varies
- **Factory management** — centralize flyweight creation and sharing
- **Memory efficiency** — trade computation for storage
- **Immutability** — intrinsic state should not change
