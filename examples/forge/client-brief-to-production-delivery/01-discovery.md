# Discovery and clarification

## Verified facts from the brief

- Users: - One coordinator manages availability and bookings.
- Clients request and cancel appointments without creating an account.
- Problem: The coordinator currently uses messages and a spreadsheet. Double bookings happen, clients wait for confirmation, and cancellation changes are hard to track.
- Desired outcome: - The coordinator can create, edit, and close appointment slots.
- A client can view open slots, book one, and cancel with a booking reference.
- The system prevents double booking and shows a clear confirmation page.
- The coordinator can see current bookings and export a daily list.
- Constraints: - Use a small monolith with Node.js and TypeScript.
- Use SQLite for local persistence.
- Keep the interface responsive and keyboard accessible.
- Use synthetic appointments and no real notification delivery.
- Avoid AI features and microservices unless requirements later justify them.

## Assumptions to validate

- A small monolith is sufficient for the initial release.
- On-screen confirmation is acceptable until notification requirements are decided.
- Coordinator authentication can be evaluated independently of client booking.

## Clarification questions

- Which cancellation policy and timezone are required?
- Are email or SMS notifications needed, or is an on-screen confirmation sufficient?
- What production host and usage volume are expected?
- Is coordinator authentication required for the first release?

These questions must be answered or explicitly deferred before they become implementation commitments.
