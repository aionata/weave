# Design Pattern Catalog

A reference catalog of the 23 Gang of Four design patterns for object-oriented software design.

Use this as shared vocabulary and a starting point for design discussion. It is not a mandate to add object-oriented ceremony where a simple function, data shape, or module boundary would do the job.

## Creational Patterns
*Deal with object creation mechanisms*

- [**Factory Method**](patterns/creational/factory-method.md) — Defines an interface for creating objects but lets subclasses decide which class to instantiate
- [**Abstract Factory**](patterns/creational/abstract-factory.md) — Creates families of related objects without specifying concrete classes
- [**Singleton**](patterns/creational/singleton.md) — Ensures a class has only one instance with global access
- [**Prototype**](patterns/creational/prototype.md) — Creates new objects by cloning existing instances
- [**Builder**](patterns/creational/builder.md) — Separates complex object construction from its representation

## Structural Patterns
*Deal with composition of classes and objects*

- [**Adapter**](patterns/structural/adapter.md) — Converts one interface into another that clients expect
- [**Bridge**](patterns/structural/bridge.md) — Separates abstraction from implementation so both can vary independently
- [**Composite**](patterns/structural/composite.md) — Treats individual objects and compositions uniformly in tree structures
- [**Decorator**](patterns/structural/decorator.md) — Adds responsibilities to objects dynamically without modifying their code
- [**Facade**](patterns/structural/facade.md) — Provides a simplified interface to a complex subsystem
- [**Flyweight**](patterns/structural/flyweight.md) — Shares common state to support large numbers of fine-grained objects
- [**Proxy**](patterns/structural/proxy.md) — Provides a surrogate to control access to another object

## Behavioral Patterns
*Deal with object interaction and communication*

- [**Chain of Responsibility**](patterns/behavioral/chain-of-responsibility.md) — Passes requests along a chain of handlers
- [**Command**](patterns/behavioral/command.md) — Encapsulates a request as an object
- [**Interpreter**](patterns/behavioral/interpreter.md) — Defines a grammar and interprets sentences in that language
- [**Iterator**](patterns/behavioral/iterator.md) — Accesses elements sequentially without exposing underlying structure
- [**Mediator**](patterns/behavioral/mediator.md) — Centralizes complex communications between objects
- [**Memento**](patterns/behavioral/memento.md) — Captures and restores an object's internal state
- [**Observer**](patterns/behavioral/observer.md) — Notifies dependents automatically when state changes
- [**State**](patterns/behavioral/state.md) — Alters behavior when internal state changes
- [**Strategy**](patterns/behavioral/strategy.md) — Defines interchangeable algorithms
- [**Template Method**](patterns/behavioral/template-method.md) — Defines algorithm skeleton, letting subclasses override steps
- [**Visitor**](patterns/behavioral/visitor.md) — Adds operations to object structures without modifying them
