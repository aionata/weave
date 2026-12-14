# Chain of Responsibility Pattern

## Problem
You want to decouple senders from receivers by giving multiple objects a chance to handle a request. The handler shouldn't be hardcoded in the sender.

## Structure

| Key Element | Role | Responsibility |
|-------------|------|----------------|
| Handler | Interface | Declares interface for handling requests, optional successor link |
| ConcreteHandler | Implementation | Handles requests it's responsible for, forwards others to successor |
| Client | Initiator | Initiates request to a handler in the chain |

### Reference implementation
*Add references to your codebase implementations here*

## When to Apply
- More than one object may handle a request, and the handler isn't known beforehand
- You want to issue a request to one of several objects without specifying the receiver explicitly
- The set of objects that can handle a request should be specified dynamically
- You want to avoid coupling sender to receiver

## Key Principles
- **Reduced coupling** — sender doesn't know which object handles the request
- **Flexibility** — chain can be configured and modified at runtime
- **Single Responsibility** — each handler focuses on its specific concern
- **No guarantee of handling** — requests may fall off the end unhandled (design for this)
