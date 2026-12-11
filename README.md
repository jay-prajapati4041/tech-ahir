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


Install dependencies:

```powershell
cd backend
npm install
cd ../frontend
npm install
```

Frontend: `http://localhost:5173`  
Backend: `http://localhost:5000`

### Configure the local MongoDB replica set

MongoDB transactions require a replica set. The project includes a standalone local replica-set configuration:

- Config: `backend/mongod-rs0.conf`
- MongoDB port: `27018`
- Replica set name: `rs0`
- Data directory: `backend/data-rs0`

Start it from the project root:

```env
& "C:\Program Files\MongoDB\Server\8.0\bin\mongod.exe" --config "C:\Users\praja\Desktop\Tech ahir\backend\mongod-rs0.conf"
```

Initialize `rs0` once while the replica-set instance is running:

```powershell
cd backend
node -e "const {MongoClient}=require('mongodb'); (async()=>{const c=new MongoClient('mongodb://127.0.0.1:27018/?directConnection=true&serverSelectionTimeoutMS=10000'); await c.connect(); try{await c.db('admin').command({replSetInitiate:{_id:'rs0',members:[{_id:0,host:'127.0.0.1:27018'}]}})}catch(e){if(!/already initialized/i.test(e.message))throw e} await c.close()})().catch(e=>{console.error(e.message);process.exit(1)})"
```

Set this in `backend/.env`:

```env
MONGODB_URI=mongodb://127.0.0.1:27018/digital_wallet?replicaSet=rs0
JWT_SECRET=replace_with_a_long_random_secret
CLIENT_ORIGIN=http://localhost:5173
FUNDING_ENABLED=true
```

Start the backend and frontend in separate terminals:

```powershell
cd backend
npm run dev
```

```powershell
cd frontend
npx vite --host localhost --port 5173 --bypass-lock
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

Current verification:

- Backend integration tests: 5 passed
- Frontend production build: passed
- Registration against the local `rs0` replica set: passed

## Scale and reliability notes

The implementation uses stateless Express servers, durable idempotency records, MongoDB transactions, indexes, and conditional wallet debit updates. A production deployment should use a MongoDB replica set or sharded cluster, load balancing, connection pooling, bounded timeouts, queues for notifications, an outbox, metrics, tracing, backups/PITR, and realistic load testing.

This local implementation has not been load-tested for 10 million users or 2,000 payments per second. Transaction throughput and wallet hot-spot behavior must be validated against the target topology.
