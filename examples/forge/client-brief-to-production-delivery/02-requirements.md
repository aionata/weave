# Functional and non-functional requirements

## Functional requirements

- FR-1: Coordinators can create, edit, and close appointment slots.
- FR-2: Clients can view open slots, book one, and cancel with a booking reference.
- FR-3: A slot cannot accept two bookings.
- FR-4: Clients receive an on-screen booking confirmation.
- FR-5: Coordinators can view and export a daily booking list.

## Non-functional requirements

- NFR-1: The interface is keyboard accessible and responsive.
- NFR-2: Booking creation and cancellation preserve atomicity under concurrent requests.
- NFR-3: Tests use synthetic data with no real customer information or notification delivery.
- NFR-4: Production host, expected volume, authentication, notification, cancellation, and timezone decisions remain open until confirmed.

No unsupported performance, availability, or compliance target is inferred.
