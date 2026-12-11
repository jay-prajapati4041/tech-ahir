# Digital Wallet --- MERN Stack Implementation Specification

## 1. Instructions to the AI Coding Agent

Act as a senior MERN-stack engineer and implement a production-minded
Digital Wallet application.

**Do not only generate a plan or sample snippets. Inspect the existing
repository first, then implement the application in small, verifiable
phases.** If the repository is empty, create the structure described
below. If code already exists, preserve working code and adapt the
architecture rather than overwriting it blindly.

### Required technology stack

-   Frontend: React, Vite, React Router, Axios, Tailwind CSS (or the
    styling system already present).
-   Backend: Node.js, Express.js.
-   Database: MongoDB with Mongoose.
-   Authentication: JWT-based authentication using secure, HTTP-only
    cookies.
-   Validation: Zod or express-validator (choose one and use it
    consistently).
-   Password hashing: bcrypt.
-   Testing: Jest or Vitest, Supertest, and the MongoDB test setup
    appropriate to the repository.
-   API documentation: OpenAPI/Swagger or a clear API reference in the
    README.

Use JavaScript unless the existing repository is already TypeScript.
Keep secrets in environment variables. Do not hardcode credentials.

------------------------------------------------------------------------

## 2. Product Brief and Non-Negotiable Requirements

Build a digital wallet where a user can:

1.  Register and log in.
2.  View their wallet balance.
3.  Add money to their wallet through a clearly identified
    development/test funding flow.
4.  Send money to another registered user.
5.  View transaction history and individual transaction details.

The core system must guarantee:

-   A transfer request retried because of a timeout or unreliable mobile
    network must not debit or credit the wallet twice.
-   A transfer must be atomic: either the sender debit, recipient
    credit, and ledger entries all commit, or none of them do.
-   A wallet balance must never become negative.
-   Two simultaneous transfers must not overspend the same available
    balance.
-   A payment must not be accepted after its validity checks fail.
-   Every balance movement must be traceable through immutable ledger
    entries.
-   A user must only access their own wallet and transaction data,
    except for explicitly authorized administrative operations.
-   Monetary calculations must not use JavaScript floating-point
    arithmetic.

**Important:** A successful HTTP response alone is not proof of a
successful payment. The database transaction and persisted ledger are
the source of truth.

### Scope and assumptions

-   Currency: INR (₹) for display; store currency explicitly with each
    wallet and transaction.
-   Use integer minor units (paise) for money. Example: ₹100.50 = 10050
    paise.
-   For the initial project, funding is a simulated/test-only operation.
    Do not claim that it connects to a real bank, UPI network, card
    processor, or payment gateway.
-   A real payment gateway integration can be added later behind a
    provider interface.
-   No overdrafts, credit, cash withdrawal, or cross-currency transfers
    in the initial version.
-   Transfers are between existing registered users.
-   The assignment mentions a target scale of 10 million users and 2,000
    payments per second at peak. Explain how the design could scale to
    that level, but do not pretend a single local development instance
    has been load-tested at that scale.

------------------------------------------------------------------------

## 3. User Roles

### Customer

-   Register and log in.
-   View their own profile and wallet.
-   Add test funds.
-   Send money to another user.
-   View their own transaction history and transaction details.
-   Log out.

### Admin (optional after core is complete)

-   View users and transaction metadata.
-   Search transactions by reference/status/date.
-   Suspend an account through an audited operation.
-   Never directly edit balances without a corresponding audited ledger
    operation.

Do not build admin functionality before the customer wallet flow and its
tests work.

------------------------------------------------------------------------

## 4. Application Pages and React Components

Build a responsive interface for desktop and mobile.

### Public pages

-   `RegisterPage`
-   `LoginPage`

### Authenticated pages

-   `DashboardPage`
    -   `WalletBalanceCard`
    -   `QuickActionCards`
    -   `RecentTransactions`
    -   `TransactionStatusBadge`
-   `AddMoneyPage`
    -   `AddMoneyForm`
    -   `FundingConfirmation`
-   `SendMoneyPage`
    -   `RecipientSearch`
    -   `SendMoneyForm`
    -   `TransferReview`
    -   `TransferResult`
-   `TransactionHistoryPage`
    -   `TransactionFilters`
    -   `TransactionList`
    -   `TransactionTable` (desktop)
    -   `TransactionListItem` (mobile)
    -   `Pagination`
-   `TransactionDetailsPage`
    -   `TransactionSummary`
    -   `TransactionTimeline`
    -   `LedgerReference` (safe, non-sensitive reference only)
-   `ProfilePage`

### Shared components

-   `AppLayout`
-   `Navbar`
-   `Sidebar` (optional on desktop)
-   `MobileNavigation`
-   `ProtectedRoute`
-   `LoadingSpinner`
-   `SkeletonLoader`
-   `EmptyState`
-   `ErrorState`
-   `ConfirmDialog`
-   `ToastProvider`
-   `FormInput`
-   `AmountInput`
-   `PageHeader`

### Frontend architecture

Suggested structure:

``` text
client/
  src/
    app/
      App.jsx
      router.jsx
    assets/
    components/
      common/
      layout/
      wallet/
      transactions/
      forms/
    features/
      auth/
        authApi.js
        authSlice.js
      wallet/
        walletApi.js
      transfers/
        transferApi.js
      transactions/
        transactionApi.js
    hooks/
    lib/
      axios.js
      formatCurrency.js
      validators.js
    pages/
      LoginPage.jsx
      RegisterPage.jsx
      DashboardPage.jsx
      AddMoneyPage.jsx
      SendMoneyPage.jsx
      TransactionHistoryPage.jsx
      TransactionDetailsPage.jsx
      ProfilePage.jsx
    context/ or store/
    styles/
    main.jsx
```

Use a consistent state-management approach. React Context is sufficient
for simple authentication state; Redux Toolkit may be used if the
existing application already uses it. Do not introduce multiple
state-management libraries without a reason.

### UI behavior requirements

-   Show loading, success, empty, and error states.
-   Disable the submit button while a request is in progress.
-   Do not allow repeated clicks to create multiple transfer attempts.
-   Generate and retain one idempotency key for one logical transfer
    attempt. If the network request is retried, reuse that same key and
    the same request payload.
-   If the user changes the amount or recipient after a failed attempt,
    create a new logical attempt with a new key.
-   Never optimistically show a transfer as completed before the server
    confirms the committed result.
-   Refresh the wallet and transaction list from the server after a
    confirmed operation.
-   Display amounts with two decimal places and the correct currency.
-   Make pending, successful, and failed states visually distinct.
-   Do not expose internal database IDs, password hashes, tokens, or
    sensitive server errors in the UI.

------------------------------------------------------------------------

## 5. Backend Architecture

Suggested structure:

``` text
server/
  src/
    config/
      db.js
      env.js
    controllers/
      authController.js
      walletController.js
      transferController.js
      transactionController.js
      userController.js
    middleware/
      authenticate.js
      authorize.js
      errorHandler.js
      rateLimiter.js
      validateRequest.js
    models/
      User.js
      Wallet.js
      Transaction.js
      LedgerEntry.js
      IdempotencyRecord.js
    routes/
      authRoutes.js
      walletRoutes.js
      transferRoutes.js
      transactionRoutes.js
      userRoutes.js
    services/
      authService.js
      walletService.js
      transferService.js
      ledgerService.js
      idempotencyService.js
    validators/
      authValidators.js
      walletValidators.js
      transferValidators.js
    utils/
      AppError.js
      asyncHandler.js
      money.js
      generateReference.js
    app.js
    server.js
  tests/
  package.json
```

Keep business logic in services, not in Express route handlers.
Controllers should parse input, call services, and return consistent
responses.

------------------------------------------------------------------------

## 6. MongoDB Data Models

Use Mongoose schemas with timestamps, validation, and indexes. Define
all important indexes explicitly.

### 6.1 User

Fields: - `name`: string, required. - `email`: string, required,
normalized to lowercase, unique. - `phone`: string, optional or required
according to product decision; if used for recipient lookup, normalize
and index it. - `passwordHash`: string, required; never return it in API
responses. - `status`: enum such as `ACTIVE`, `SUSPENDED`. - `role`:
enum such as `USER`, `ADMIN`. - timestamps.

Indexes: - Unique index on normalized email. - Unique index on phone
only if the product requires unique phone numbers.

### 6.2 Wallet

Fields: - `userId`: ObjectId reference to User, required and unique. -
`currency`: string, default `INR`. - `balanceMinor`: integer number of
paise, required, default 0. - `status`: enum `ACTIVE`, `FROZEN`,
`CLOSED`. - `version`: optional integer for explicit version tracking. -
timestamps.

Indexes: - Unique index on `userId`.

Validation: - `balanceMinor` must be a safe integer and must not be
negative. - Never accept a client-supplied balance as an update. - Only
wallet services may change balances.

### 6.3 Transaction

Represents the user-facing business operation.

Fields: - `reference`: unique, non-guessable public transaction
reference. - `type`: `FUNDING` or `TRANSFER`. - `status`: `SUCCESS` or
`FAILED` for the initial synchronous flow. If a future external payment
provider is added, support `PENDING` with a documented state machine. -
`currency`. - `amountMinor`: positive integer. - `senderUserId`:
nullable for funding; required for transfer. - `recipientUserId`:
required for funding/transfer according to the operation. -
`description`: optional, length-limited. - `idempotencyKey`: key
associated with the logical request. - `failureCode`: safe
machine-readable code, optional. - timestamps.

Do not store a mutable balance snapshot as the authoritative source of
money. If a balance snapshot is added for display, label it as
informational and do not use it to calculate future balances.

### 6.4 LedgerEntry

Use an append-only, double-entry ledger.

Fields: - `transactionId`: reference to Transaction. - `walletId`:
reference to Wallet. - `userId`: reference to User. - `direction`:
`DEBIT` or `CREDIT`. - `amountMinor`: positive integer. - `currency`. -
`entryType`: e.g. `TRANSFER`, `FUNDING`. - `createdAt`.

Rules: - A successful transfer creates exactly two entries in the same
database transaction: - One debit for the sender. - One credit for the
recipient. - A successful funding operation creates balanced entries
between the user's wallet and a system funding/clearing account. Model
the system account explicitly if using the ledger as a complete
accounting record. - For every transaction and currency, total debits
must equal total credits across all ledger accounts. - Ledger entries
are immutable. Never update or delete them to correct a payment. Use a
separate reversal transaction with compensating entries. - Do not expose
internal ledger account details to normal users.

### 6.5 IdempotencyRecord

Fields: - `userId`: authenticated user who initiated the request. -
`key`: client-generated high-entropy idempotency key. - `requestHash`:
hash of the canonical request payload. - `status`: `PROCESSING` or
`COMPLETED`. - `transactionId`: reference to the resulting transaction,
when complete. - `responseSnapshot`: optional safe response snapshot. -
timestamps.

Indexes: - Unique compound index on `{ userId: 1, key: 1 }`.

Rules: - Same user + same key + same request payload returns the
original result. - Same user + same key + different payload returns
`409 IDEMPOTENCY_KEY_REUSED`. - A retry must never execute a second
debit/credit. - Handle concurrent requests using the unique index and a
safe duplicate-key recovery path. - Do not rely only on an in-memory
Map; it fails across processes and restarts.

------------------------------------------------------------------------

## 7. API Contract

Use a consistent JSON response format:

Success:

``` json
{
  "success": true,
  "message": "Request completed",
  "data": {}
}
```

Error:

``` json
{
  "success": false,
  "message": "A safe user-facing message",
  "code": "INSUFFICIENT_FUNDS",
  "details": null
}
```

Never return stack traces or internal database errors to clients in
production.

### Authentication

  Method   Endpoint               Purpose
  -------- ---------------------- -----------------------------------
  POST     `/api/auth/register`   Create user and wallet
  POST     `/api/auth/login`      Authenticate user
  POST     `/api/auth/logout`     Clear session cookie
  GET      `/api/auth/me`         Return authenticated user profile

### Wallet

  Method   Endpoint                Purpose
  -------- ----------------------- -----------------------------------------
  GET      `/api/wallet`           Get current user's wallet and balance
  POST     `/api/wallet/fund`      Add test funds in development/test mode
  GET      `/api/wallet/summary`   Get balance and basic totals

### Transfers

  -----------------------------------------------------------------------------
  Method                  Endpoint                      Purpose
  ----------------------- ----------------------------- -----------------------
  POST                    `/api/transfers`              Send money to another
                                                        user

  GET                     `/api/transfers/:reference`   Get an authorized
                                                        transfer detail
  -----------------------------------------------------------------------------

For `POST /api/transfers`, require an `Idempotency-Key` header.

Example request:

``` json
{
  "recipient": "recipient@example.com",
  "amountMinor": 25000,
  "currency": "INR",
  "description": "Dinner"
}
```

This example means ₹250.00. Validate that the amount is a positive safe
integer and that the currency matches both wallets.

### Transactions

  --------------------------------------------------------------------------------
  Method                  Endpoint                         Purpose
  ----------------------- -------------------------------- -----------------------
  GET                     `/api/transactions`              Paginated current-user
                                                           transaction history

  GET                     `/api/transactions/:reference`   Get a transaction if
                                                           the user is a
                                                           participant
  --------------------------------------------------------------------------------

Supported filters: - `type` - `status` - `from` - `to` - `page` -
`limit`

Validate date ranges and cap page size. Use cursor pagination for very
large histories as a later improvement.

### User / recipient lookup

  -------------------------------------------------------------------------------
  Method                  Endpoint                        Purpose
  ----------------------- ------------------------------- -----------------------
  GET                     `/api/users/lookup?query=...`   Find an eligible
                                                          recipient by email or
                                                          normalized phone

  -------------------------------------------------------------------------------

Do not reveal unnecessary private user information. Rate-limit recipient
lookup to reduce account enumeration.

------------------------------------------------------------------------

## 8. Critical Money Movement Logic

This is the most important part of the assignment. Implement and test it
before polishing the UI.

### 8.1 Transfer algorithm

For every transfer:

1.  Authenticate the sender from the server-side session/JWT. Never
    accept sender ID from the request body.
2.  Validate the idempotency key and request payload.
3.  Normalize the recipient identifier.
4.  Validate amount, currency, recipient, account status, and
    self-transfer rules.
5.  Calculate a stable hash of the canonical request payload.
6.  Start a MongoDB session and transaction. Use a MongoDB deployment
    that supports transactions (a replica set or a compatible managed
    cluster); a standalone MongoDB server is not sufficient.
7.  Claim the idempotency key using the unique `{ userId, key }` index.
    If an existing record is found:
    -   If the request hash differs, return `409`.
    -   If completed, return the stored original result.
    -   If another request is processing, safely wait/retry or return a
        documented retryable conflict. Never run the money movement a
        second time.
8.  Read and validate both wallets inside the transaction.
9.  Reject if either wallet is frozen/closed, currencies differ, amount
    is invalid, or sender has insufficient funds.
10. Debit the sender using a conditional atomic update that includes
    `balanceMinor >= amountMinor`.
11. Credit the recipient inside the same MongoDB transaction.
12. Create one successful Transaction record.
13. Create the matching debit and credit LedgerEntry records.
14. Mark the idempotency record completed and associate it with the
    transaction.
15. Commit the MongoDB transaction.
16. Only after commit, return success.

If any step fails, abort the transaction so no partial balance or ledger
update remains. Handle transient transaction errors and unknown commit
results using MongoDB driver's documented transaction retry guidance. Do
not blindly rerun business logic outside the idempotency protection.

### 8.2 Preventing negative balances and race conditions

A read-then-write check alone is unsafe. Two requests could both read
the same balance before either writes.

Use a conditional update, conceptually:

``` js
const debit = await Wallet.updateOne(
  {
    _id: senderWalletId,
    status: "ACTIVE",
    balanceMinor: { $gte: amountMinor }
  },
  {
    $inc: { balanceMinor: -amountMinor }
  },
  { session }
);

if (debit.modifiedCount !== 1) {
  throw new AppError("Insufficient funds or unavailable wallet", 409, "INSUFFICIENT_FUNDS");
}
```

Perform the recipient credit, transaction creation, ledger writes, and
idempotency completion in the same MongoDB transaction. Ensure the
implementation handles write conflicts and retries safely.

For transfers between two wallets, use a consistent wallet ordering when
acquiring/updating wallet records where practical. This reduces
avoidable deadlocks/write conflicts, but does not replace transaction
retries.

### 8.3 Atomicity

The following must commit together or not at all: - Sender wallet
debit. - Recipient wallet credit. - Transaction record. - Sender debit
ledger entry. - Recipient credit ledger entry. - Idempotency completion
record.

Never split these into unrelated API calls from the frontend.

### 8.4 Funding flow

Implement a development/test funding endpoint only: - Require
authentication. - Validate a positive amount and configured maximum. -
Use idempotency protection. - Create a funding transaction and balanced
ledger entries. - Credit the wallet atomically. - Disable the endpoint
in production unless a real payment provider integration is implemented
and verified. - Clearly label the UI action as test funding.

------------------------------------------------------------------------

## 9. Authentication and Security

Implement: - bcrypt password hashing with an appropriate work factor. -
JWT in an HTTP-only, secure cookie in production. - `SameSite`
configuration appropriate to the deployment topology. - Explicit CORS
allowlist; never use wildcard origins with credentialed requests. - CSRF
protection or a robust same-site/origin-check strategy for
cookie-authenticated state-changing requests. - Input validation on
every write endpoint. - Rate limiting for login, registration, funding,
transfers, and recipient lookup. - Helmet and safe HTTP headers. -
Request body size limits. - MongoDB query/operator injection protection
through strict validation and safe query construction. - Authorization
checks on every wallet and transaction lookup. - Safe error handling and
structured logs. - Do not log passwords, JWTs, full payment credentials,
or sensitive personal data. - Environment-variable validation at server
startup. - Production secrets must never be committed to Git.

Do not store authentication tokens in localStorage if using the
HTTP-only cookie approach.

------------------------------------------------------------------------

## 10. Reliability, Observability, and Scale

The assignment describes 10 million users and a peak of 2,000 payments
per second. Provide a short architecture note in the README covering:

-   Stateless Express API instances behind a load balancer.
-   Horizontal scaling of API servers.
-   MongoDB replica set / sharded-cluster considerations and transaction
    limitations.
-   Proper indexes and query profiling.
-   Connection pooling and bounded request timeouts.
-   Durable idempotency records.
-   Queue-based processing for non-critical work such as notifications,
    receipts, and analytics.
-   Outbox pattern for reliably publishing events after a database
    commit.
-   Metrics for request rate, latency, errors, transaction conflicts,
    and failed transfers.
-   Distributed tracing and correlation/request IDs.
-   Backups, point-in-time recovery, and tested restore procedures.
-   Load testing with realistic concurrent transfers and skewed
    hot-wallet workloads.

Do not put the actual money movement behind an eventually consistent
queue for this initial synchronous wallet transfer. The transfer's
balance and ledger changes must be atomic. Notifications can be
asynchronous.

Do not claim that the application supports 2,000 TPS or 10 million
active users until it has been load-tested and the database topology has
been validated.

------------------------------------------------------------------------

## 11. Testing Requirements

Write automated tests for the business rules, not just route status
codes.

### Authentication tests

-   Register a user.
-   Reject duplicate email.
-   Reject invalid email/password.
-   Login with correct credentials.
-   Reject incorrect credentials.
-   Reject access to protected endpoints without authentication.

### Wallet tests

-   New user receives exactly one wallet with zero balance.
-   User can view only their own wallet.
-   Invalid funding amount is rejected.
-   Test funding credits the wallet exactly once.
-   Funding endpoint is unavailable in production mode.

### Transfer tests

-   Successful transfer debits sender and credits recipient by the same
    amount.
-   Sender and recipient balances remain correct.
-   Sender cannot transfer more than their balance.
-   Zero, negative, decimal, malformed, and unsafe-integer amounts are
    rejected.
-   Sender cannot transfer to themselves.
-   Non-existent recipient is rejected.
-   Frozen wallet cannot send or receive.
-   Different currencies are rejected.
-   Same idempotency key and same payload returns the original
    transaction.
-   Same idempotency key with a different payload returns conflict.
-   Repeated HTTP request does not create duplicate ledger entries.
-   Two concurrent transfers cannot overspend one sender wallet.
-   A failed operation leaves balances and ledger unchanged.
-   A transaction abort leaves no partial records.
-   Only sender or recipient can view transfer details.
-   Pagination and filters do not expose another user's records.

### Ledger integrity tests

-   Every successful transfer has exactly one debit and one credit.
-   Debit and credit amounts match.
-   Currency matches on both entries.
-   Ledger entries cannot be modified through public APIs.
-   Reversal, if implemented later, creates compensating entries rather
    than editing the original entries.

Use a MongoDB test environment that supports transactions. A standalone
in-memory MongoDB setup may not support the transaction behavior being
tested; configure a replica set for integration tests.

------------------------------------------------------------------------

## 12. Implementation Phases --- Follow This Order

### Phase 0: Repository inspection and setup

-   Inspect files, scripts, dependencies, and existing code.
-   Identify whether frontend/backend already exist.
-   Create or repair client/server setup.
-   Add `.env.example`, `.gitignore`, and setup instructions.
-   Confirm MongoDB connection and transaction-capable development
    configuration.

**Deliverable:** App starts locally and connects to MongoDB.

### Phase 1: Data models and authentication

-   Implement User and Wallet schemas.
-   Implement registration, login, logout, and current-user endpoint.
-   Create exactly one wallet during registration.
-   Add authentication middleware and tests.

**Deliverable:** A user can register, log in, and see their zero-balance
wallet.

### Phase 2: Ledger and test funding

-   Implement Transaction, LedgerEntry, and IdempotencyRecord.
-   Implement test funding with an atomic database transaction.
-   Add ledger integrity and idempotency tests.

**Deliverable:** A user can add test funds once and see the correct
balance and history.

### Phase 3: User-to-user transfers

-   Implement transfer service with idempotency and MongoDB
    transactions.
-   Implement conditional sender debit.
-   Implement recipient credit.
-   Write transaction and double-entry ledger records.
-   Test retries, concurrent requests, failures, and insufficient funds.

**Deliverable:** Reliable transfers with no duplicate payment and no
negative balance.

### Phase 4: Frontend wallet experience

-   Build layout, auth pages, dashboard, add money, send money, history,
    and details.
-   Connect frontend to API.
-   Add validation, loading, errors, and success states.
-   Preserve idempotency key across retries of the same logical
    transfer.

**Deliverable:** Complete customer flow from registration to transfer
and history.

### Phase 5: Hardening and documentation

-   Add security middleware, rate limits, indexes, structured logging,
    and error handling.
-   Run all tests and production builds.
-   Add API documentation and README.
-   Document architecture decisions and scaling limitations.

**Deliverable:** Tested, documented project ready for review.

Do not move to the next phase while critical tests in the current phase
are failing.

------------------------------------------------------------------------

## 13. Required Environment Variables

Create `.env.example` files with placeholders only.

Backend example:

``` env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/digital_wallet?replicaSet=rs0
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=1d
CLIENT_ORIGIN=http://localhost:5173
COOKIE_NAME=wallet_token
FUNDING_ENABLED=true
MAX_FUNDING_MINOR=1000000
MAX_TRANSFER_MINOR=1000000
```

Adjust the MongoDB URI to match the actual local replica set or managed
database configuration. Do not assume `replicaSet=rs0` exists without
configuring it.

Frontend example:

``` env
VITE_API_BASE_URL=http://localhost:5000/api
```

Never put server secrets in variables prefixed with `VITE_`.

------------------------------------------------------------------------

## 14. Definition of Done / Acceptance Checklist

The project is not complete until all applicable items pass:

-   [ ] Frontend and backend start using documented commands.
-   [ ] MongoDB connection works.
-   [ ] MongoDB transaction support is configured and verified.
-   [ ] Registration creates one user and one wallet.
-   [ ] Login/logout and protected routes work.
-   [ ] User can view their wallet balance.
-   [ ] Test funding works only in permitted environments.
-   [ ] User A can transfer money to User B.
-   [ ] Both balances update correctly.
-   [ ] Transaction history displays the operation.
-   [ ] Ledger contains balanced debit/credit entries.
-   [ ] Retrying the same request cannot transfer money twice.
-   [ ] Reusing an idempotency key with a different payload is rejected.
-   [ ] Concurrent transfers cannot make a wallet negative.
-   [ ] Failed transfers leave no partial balance or ledger changes.
-   [ ] Users cannot access other users' private wallet/history data.
-   [ ] API validation, rate limiting, and safe error handling are
    present.
-   [ ] Automated tests pass, including concurrency and idempotency
    tests.
-   [ ] Frontend production build succeeds.
-   [ ] README explains setup, architecture, API endpoints, tests, and
    known limitations.

------------------------------------------------------------------------

## 15. Agent Working Rules and Final Handoff

1.  Start by inspecting the repository and report its current structure
    briefly.
2.  Then implement Phase 0 and Phase 1. Continue in order.
3.  Create actual files and working code; do not leave core logic as
    TODO comments or pseudocode.
4.  Do not silently skip a requirement. If a requirement cannot be
    completed, explain why and identify the exact limitation.
5.  Use reusable components and keep controllers, services, models, and
    validation separate.
6.  Keep API request/response contracts consistent.
7.  Run tests after each phase and fix failures before continuing.
8.  Never fake successful payments in the UI.
9.  Never use floating-point arithmetic for money.
10. Never claim production-grade financial security or 2,000 TPS without
    evidence.
11. Do not integrate a real bank/payment gateway unless explicitly
    requested and its credentials/provider details are supplied.
12. At the end, provide:
    -   Implemented features.
    -   Important architecture decisions.
    -   Folder structure.
    -   Commands to run frontend and backend.
    -   Environment variables to configure.
    -   Test results.
    -   Known limitations and next steps.

**Begin now: inspect the repository, identify what already exists, and
implement Phase 0.**
