# Proxy Pattern

## Problem
You need to control access to an object. Direct access is problematic due to cost, security, complexity, or other concerns.

## Structure

| Key Element | Role | Responsibility |
|-------------|------|----------------|
| Subject | Interface | Defines common interface for RealSubject and Proxy |
| RealSubject | Implementation | The real object the proxy represents |
| Proxy | Surrogate | Controls access to RealSubject, may create/destroy it |
| Client | Consumer | Works with Subject interface, unaware of proxy |

### Proxy Types
- **Remote Proxy** — represents an object in a different address space
- **Virtual Proxy** — creates expensive objects on demand (lazy loading)
- **Protection Proxy** — controls access based on permissions
- **Smart Reference** — performs additional actions (reference counting, locking)
- **Cache Proxy** — caches results of expensive operations

### Reference implementation
*Add references to your codebase implementations here*

## When to Apply
- You need lazy initialization of a heavyweight object (virtual proxy)
- You need access control to an object (protection proxy)
- You need local representation of a remote object (remote proxy)
- You want to add logging, caching, or reference counting (smart reference)
- You need to control the lifecycle of service objects

## Key Principles
- **Same interface** — proxy and real subject implement the same interface
- **Transparent** — clients don't know they're using a proxy
- **Control point** — proxy is a single point to add behavior
- **Lazy loading** — defer expensive operations until necessary
