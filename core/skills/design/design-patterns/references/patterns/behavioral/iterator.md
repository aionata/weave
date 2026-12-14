# Iterator Pattern

## Problem
You need to traverse a collection without exposing its underlying representation. Different traversal strategies shouldn't require changes to the collection.

## Structure

| Key Element | Role | Responsibility |
|-------------|------|----------------|
| Iterator | Interface | Declares traversal operations (next, hasNext, current) |
| ConcreteIterator | Implementation | Implements Iterator, tracks current position |
| Aggregate | Interface | Declares method to create an Iterator |
| ConcreteAggregate | Collection | Implements iterator creation, returns appropriate ConcreteIterator |

### Reference implementation
*Add references to your codebase implementations here*

## When to Apply
- You want to access a collection's contents without exposing its internal representation
- You need to support multiple simultaneous traversals of a collection
- You want to provide a uniform interface for traversing different structures
- You need different traversal algorithms (forward, backward, filtered)

## Key Principles
- **Single Responsibility** — iteration logic is separated from collection
- **Open/Closed** — new iterators can be added without changing the collection
- **Uniform interface** — same traversal interface for different collections
- **Multiple iterators** — several iterations can be in progress simultaneously
- **Lazy evaluation** — elements can be generated on demand
