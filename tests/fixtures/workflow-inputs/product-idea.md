# Hypothetical startup idea: SkillSwap

## Concept

A small web app where neighbors can offer and request 30-minute skill-sharing sessions such as gardening, basic bike repair, or spreadsheet help. This is a hypothetical startup with no real users, market data, or proprietary information.

## Problem

People with useful skills often do not know who nearby wants to learn, while learners do not know whom to trust or how to arrange a time. Informal messages are slow and easily lost.

## Target Users

- Skill providers want a simple way to offer a short session and manage requests.
- Learners want to find a suitable session, understand what is included, and book a time.

## Desired Outcome

- Providers can publish a skill offer with a short description, duration, location preference, and available times.
- Learners can browse offers, request a session, and receive an on-screen booking reference.
- Both sides can cancel with a clear status update.
- The coordinator can see which offers receive requests and which sessions complete.

## Constraints

- Start with a small monolith using Node.js and TypeScript with SQLite.
- Use synthetic profiles and sessions with no ratings, payments, AI matching, or notification delivery.
- Make the interface responsive and keyboard accessible.
- Test request conflicts, cancellation, and empty states.

## Assumptions and Open Questions

- Is there enough local demand to justify an MVP?
- What trust and safety information is required before strangers meet?
- Which location, cancellation, and notification policies are required?
- What hosting, pricing, retention, and acquisition assumptions are valid?
