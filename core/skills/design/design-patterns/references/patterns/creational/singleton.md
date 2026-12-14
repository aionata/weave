# Singleton Pattern

## Problem
You need exactly one instance of a class with a global point of access. Multiple instances would cause incorrect behavior or resource conflicts.

## Structure

| Key Element | Role | Responsibility |
|-------------|------|----------------|
| Singleton | Class | Holds the single instance and provides global access |
| instance | Static field | Stores the one and only instance |
| getInstance() | Static method | Returns the instance, creating it if necessary |
| Private constructor | Guard | Prevents external instantiation |

### Reference implementation
*Add references to your codebase implementations here*

## When to Apply
- There must be exactly one instance of a class accessible from a well-known access point
- The sole instance should be extensible by subclassing
- You need to control access to a shared resource (database connection, file system, configuration)
- You want lazy initialization of a resource-intensive object

## Key Principles
- **Controlled access** — the class itself controls how and when clients access the instance
- **Reduced namespace pollution** — avoids global variables
- **Lazy initialization** — instance is created only when first requested
- **Thread safety consideration** — in multithreaded environments, protect instance creation

## Cautions
- Can make unit testing difficult due to global state
- Can hide dependencies and violate single responsibility
- Consider dependency injection as an alternative for testability
