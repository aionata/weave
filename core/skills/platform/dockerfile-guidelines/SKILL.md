---
name: dockerfile-guidelines
description: Review and improve Dockerfiles for build caching, reproducibility, runtime safety, and maintainable production images. Use when creating or reviewing a Dockerfile.
---

# dockerfile-guidelines

## Purpose

Improve Dockerfile caching, reproducibility, runtime practices, and production safety with concrete, evidence-based recommendations.

## Scope

Review an existing Dockerfile or guide a new one. Do not claim a build, scan, deployment, or runtime verification that did not run.

## Trigger

Use when creating or reviewing a Dockerfile, addressing slow builds or large images, pinning dependencies, or checking runtime user and secret handling.

## Inputs

- `dockerfile` (required): path or content of the Dockerfile to review.
- `runtime-context` (optional): base image, application runtime, build system, and deployment constraints.

## Procedure

1. Inspect base image tags, package-manager steps, dependency manifests, and build order.
2. Put dependency manifests before install steps so source changes do not invalidate dependency caches unnecessarily.
3. Pin base images and dependency versions where the project requires reproducible builds; flag floating tags such as `latest`.
4. Keep build tools, caches, and secrets out of the final image; use appropriate multi-stage builds and ignore rules.
5. Use a non-root runtime user, minimal packages, explicit ports, and an application-owned start command.
6. Recommend relevant build and runtime checks and report whether they actually ran.

## Decision logic

Do not sacrifice cache efficiency or reproducibility for a smaller image alone. If runtime requirements are unclear, present tradeoffs rather than inventing a base image or platform.

## Outputs

- `recommendations`: prioritized caching, reproducibility, and runtime changes with Dockerfile evidence.
- `verification`: actual build/lint/runtime checks and any unverified limitations.

## Dependencies

Use the target project's Docker/build configuration. Docker itself is optional until a build or runtime check is requested; unavailable tools stop that check rather than fabricating evidence.

## Error handling

Report invalid Dockerfiles, missing manifests, unavailable Docker, and unverified assumptions. Do not rewrite unrelated build configuration or hide remaining warnings.

## Safety

Never copy credentials, tokens, SSH keys, or unnecessary build secrets into an image. Require a non-root runtime user where compatible and preserve user-owned build files.

## Examples

`examples/workflow.md` contains synthetic caching, floating-tag, and runtime-safety scenarios.

## Validation

Run `tests/scenarios.json` and relevant Dockerfile lint/build checks when available. Record actual commands, outputs, and runtime versions before changing compatibility from Untested.
