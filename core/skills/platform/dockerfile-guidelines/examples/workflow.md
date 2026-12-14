# Synthetic Dockerfile scenarios

## cache-and-reproducibility

Input:

```dockerfile
FROM node:20.19.4-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY src ./src
```

Expected:

```json
{
  "lockfileCopiedBeforeInstall": true,
  "floatingBaseTag": false,
  "sourceCachePreserved": true
}
```

## runtime-safety

Input:

```dockerfile
FROM node:20.19.4-bookworm-slim
RUN useradd --create-home app
USER app
CMD ["node", "server.js"]
```

Expected:

```json
{
  "nonRootUser": true,
  "secretsCopied": false,
  "explicitStartCommand": true
}
```

## floating-base-tag

Input:

```dockerfile
FROM node:latest
```

Expected:

```json
{
  "findingReported": true,
  "recommendation": "pin the base image to an approved version or digest"
}
```

These are review scenarios, not evidence of a Docker build or runtime check.
