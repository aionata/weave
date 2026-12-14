# Controlled distribution, withdrawal, and replacement

No distribution channel, recipient membership, artifact storage, access change, or recipient provisioning has been configured. Candidate distribution is not authorized.

## Channel options

| Option | Assessment |
|---|---|
| Private Git repository and private release assets | **Primary recommendation:** strongest source-to-artifact traceability and group access control, once an authorized private repository exists |
| Existing restricted organizational artifact storage | **Fallback:** appropriate when existing IAM, logging, retention, and revocation can be verified |
| Manual controlled transfer | **Small-group fallback:** acceptable only for a very small group using an approved private channel, recipient records, and the same withdrawal controls |

The repository currently has no remote, and actual organizational storage availability is unknown. No public links, public buckets, public publisher accounts, personal accounts, or unrestricted marketplaces are permitted.

## Recipient and access control

The intended audience is Aionata Labs contributors working across internal projects. Exact recipient membership is **Awaiting human assignment** and group provisioning is **Awaiting external configuration**.

The internal distribution operator and organizational administrator must:

1. Define the named group and approved project scope.
2. Verify repository/storage visibility and deny public access.
3. Provision access only through the organizationally approved mechanism.
4. Record who granted access, recipients, source identity, candidate hash, and distribution time.
5. Verify a non-member cannot access the artifact without exposing real data.
6. Revoke access through group membership or asset policy and record the result.

Do not infer that revocation removes previously downloaded or installed copies.

## Artifact and version handling

Distribute the candidate and SHA-256 sidecar through the same authenticated controlled channel. Verify both before distribution and instruct recipients to verify them before extraction. The hash detects content differences; it is not a signature, publisher identity, or proof of origin.

Each distribution record contains:

- WEAVE product version and a distinct internal candidate sequence.
- Reviewed source commit and preserved source snapshot.
- Candidate filename, SHA-256, and file count.
- Exact toolchain and execution-record reference.
- Ownership/IP binding and Gate A approval reference.
- Recipients, access status, support route, and support-scope limitations.
- Update, replacement, or withdrawal history.

Use the existing reviewed CLI update process after installing a replacement. There is no network update service or general automatic version rollback.

## Suspend and withdraw a candidate

The release maintainer may suspend distribution for a confirmed or credible security, integrity, ownership, compatibility, or correctness concern.

1. Record the reason, affected source versions, candidate sequences, hashes, capabilities, and known impact.
2. Suspend new distribution and disable access to affected assets.
3. Identify all recipients from the distribution record.
4. Notify recipients through the established internal channel with the affected identifiers, risk, required action, and support contact.
5. Preserve evidence and retain the withdrawn artifact only for authorized investigation under restricted access.
6. Record revocation and notification completion. Track previously downloaded or installed copies through recipient response rather than assuming deletion.
7. Keep the candidate withdrawn until the release maintainer records a reviewed replacement decision.

Transaction recovery does not roll back an installed release to an earlier version.

## Issue a replacement

1. Develop and review the correction under existing governance.
2. Freeze a new reviewed source identity and build a distinct internal candidate sequence.
3. Rebuild, verify, scan, and record the new candidate hash and toolchain.
4. Repeat required functional, host/platform, installation, and update checks.
5. Record the replacement relationship and affected hashes.
6. Obtain new scoped Gate A approval.
7. Distribute through the controlled channel with reviewed installation/update instructions and known limitations.
8. Ask recipients to confirm replacement or document remaining installed copies.

## Required exercises before Gate A

- Harmless security and defect delivery tests.
- Recipient provisioning and non-member denial test.
- Access revocation test.
- Withdrawal notification exercise using synthetic candidate identifiers.
- Replacement exercise demonstrating recipient instructions and tracking.

These exercises are **Not started**. Repository tests do not establish their operational success.
