# System Design: ClinicFlow Healthcare Manager

## 1. Concurrency & Double-Booking Prevention

Preventing race conditions and simultaneous double-booking attempts requires defense-in-depth across the database and application layers:

- **Database-Level Invariant**: A composite unique index on the Slot entity:
  $$\text{UNIQUE}(\text{doctorId}, \text{date}, \text{startTime})$$
  guarantees that the database engine itself rejects concurrent conflicting writes with code `P2002` (Unique constraint violation), serializing conflicting insert/update transactions even under distributed load.
- **Atomic State Transitions**: Slot bookings execute inside an isolated ACID database transaction (`prisma.$transaction`). The transition verifies:
  $$\text{status} \in \{\text{'AVAILABLE'}, \text{'HELD'}\} \land (\text{heldByUserId} = \text{currentUserId} \lor \text{heldUntil} < \text{NOW()})$$
  Only when this condition passes is the status updated to `BOOKED` and the Appointment record created. If two requests race for the same slot, the first transaction commits while the second encounters a state mismatch, rolling back safely with an HTTP `409 Conflict`.

```mermaid
sequenceDiagram
    autonumber
    actor Patient A
    actor Patient B
    participant API as Booking API
    participant DB as Database (ACID)

    Patient A->>API: Select Slot (10:00 AM)
    API->>DB: Atomic Hold Lease (heldUntil = now + 10m)
    DB-->>API: Hold Granted (Version 2)
    API-->>Patient A: 200 OK (10m Timer Active)

    Patient B->>API: Attempt Hold on Slot (10:00 AM)
    API->>DB: Conditional Check (status == 'AVAILABLE' OR heldUntil < now)
    DB-->>API: Condition Failed (Active Hold)
    API-->>Patient B: 409 Conflict (Slot Temporarily Reserved)
```

---

## 2. Ephemeral Slot Hold Mechanism (10-Minute Lease)

When a patient begins checkout, holding the slot prevents other patients from racing for it while the user completes medical intake:

- **Lease Allocation**: An atomic update leases the slot for 10 minutes (`heldUntil = NOW() + 600s`, `status = 'HELD'`, `heldByUserId = patientId`, `version = version + 1`).
- **Client-Side Synchronization**: The frontend mounts a live `CountdownTimer`. When the timer expires, the UI notifies the patient and gracefully returns them to the slot picker.
- **Eager & Background Garbage Collection**:
  - *Eager Reclaim*: Every `GET /api/slots` query evaluates `heldUntil < NOW()` and treats expired holds as `AVAILABLE` on the fly.
  - *Background Eviction*: The background worker runs every 60 seconds, resetting abandoned holds to `AVAILABLE` and clearing user leases.

---

## 3. Doctor Leave Conflict Resolution Engine

When a doctor or administrator registers a leave window $[D_{\text{start}}, D_{\text{end}}]$, the system executes a cascading conflict resolution workflow:

```mermaid
flowchart TD
    A[Admin/Doctor Submits Leave Range] --> B[Begin Transaction]
    B --> C[Find Active Appointments in Range]
    C --> D[Transition Status to CANCELLED_DUE_TO_LEAVE]
    D --> E[Block Overlapping Slots]
    E --> F[Generate Unique Priority Reschedule Token]
    F --> G[Enqueue Multi-Channel Alerts in NotificationLog]
    G --> H[Commit Transaction]
    H --> I[Async: Call Google Calendar API to Delete Events]
    H --> J[Async: Dispatch Urgent Reschedule Emails]
```

- **Transactional Isolation**: All overlapping `CONFIRMED` bookings transition to `CANCELLED_DUE_TO_LEAVE` and slots are marked `BLOCKED`.
- **VIP Priority Reschedule Tokens**: A cryptographically random token (`RESCHED-<hex>`) is minted for each affected patient. This token allows the patient to select any future open slot with 1-click priority clearance without re-entering payment or intake forms.
- **Asynchronous External Decoupling**: External side-effects (Google Calendar deletion, email dispatch) are executed asynchronously outside the core database transaction, preventing external latency from blocking database locks.

---

## 4. Notification Reliability & Dead-Letter Queue (DLQ)

Healthcare notifications (appointment confirmations, leave cancellations, and medication reminders) require guaranteed delivery semantics:

- **Decoupled Job Queue**: Outgoing communications are staged in the `NotificationLog` table with status `QUEUED`.
- **Exponential Backoff Strategy**: If the SMTP server or network fails, the worker recalculates `nextRetryAt` using exponential backoff:
  $$T_{\text{retry}} = \text{NOW()} + (3^{\text{retryCount}} \times 5\text{ seconds})$$
- **Dead-Letter Queue (DLQ)**: When `retryCount >= maxRetries (3)`, the notification transitions to `DLQ` status with recorded error details. The Admin Telemetry dashboard monitors DLQ entries and allows 1-click manual requeuing.
- **Serverless-Compatible Scheduler**: The background processor (`/api/cron`) is protected via `Bearer ${CRON_SECRET}` and invoked on a 5-minute schedule via `vercel.json` crons or external heartbeat services (e.g. `cron-job.org`), ensuring worker resilience across serverless deployments.
