# Digital Wallet - MERN

Responsive INR digital wallet demo with cookie-authenticated React, Express, and MongoDB.

## Features

- Registration, login, logout, and current-user profile
- One wallet per user with integer minor-unit balances
- Test-only funding flow
- Idempotent user-to-user transfers
- MongoDB transactions and append-only double-entry ledger
- Transaction history and authorized detail pages
- Loading, success, empty, and error states

## Setup

### Prerequisites

- Node.js 20+
- MongoDB replica set (MongoDB transactions require a replica set)

Create environment files:

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

Start backend and frontend:

```powershell
cd backend
npm install
npm run dev

cd ../frontend
npm install
npm run dev
```

Frontend: `http://localhost:5173`  
Backend: `http://localhost:5000`

For a local MongoDB replica set, configure MongoDB as `rs0` and set:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/digital_wallet?replicaSet=rs0
```

Test funding is enabled only outside `NODE_ENV=production`.

## API

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Register and create wallet |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/logout` | Logout |
| GET | `/api/auth/me` | Current user |
| GET | `/api/wallet` | Current wallet |
| GET | `/api/wallet/summary` | Wallet totals |
| POST | `/api/wallet/fund` | Test funding |
| POST | `/api/transfers` | Transfer funds; requires `Idempotency-Key` |
| GET | `/api/users/lookup?query=` | Recipient lookup |
| GET | `/api/transactions` | Paginated history |
| GET | `/api/transactions/:reference` | Authorized transaction detail |

The success/error JSON formats are consistent and payment amounts use integer paise.

## Testing

```powershell
cd backend
npm test
```

The integration setup starts an isolated MongoDB replica set. A real replica set is still required for normal local development.

## Scale and reliability notes

The implementation uses stateless Express servers, durable idempotency records, MongoDB transactions, indexes, and conditional wallet debit updates. A production deployment should use a MongoDB replica set or sharded cluster, load balancing, connection pooling, bounded timeouts, queues for notifications, an outbox, metrics, tracing, backups/PITR, and realistic load testing.

This local implementation has not been load-tested for 10 million users or 2,000 payments per second. Transaction throughput and wallet hot-spot behavior must be validated against the target topology.
