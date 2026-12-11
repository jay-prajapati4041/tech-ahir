import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, NavLink, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { api } from './lib/api'
import { formatCurrency } from './lib/formatCurrency'
import './App.css'

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="page-loading">Loading wallet...</div>
  if (!user) return <Navigate to="/login" replace />
  return children
}

function Field({ label, icon = null, ...props }) {
  return (
    <label className="field">
      <span>{label}</span>
      <span className={`field-control ${icon ? 'with-icon' : ''}`}>
        {icon && <span className={`field-icon ${icon}`} aria-hidden="true"></span>}
        <input {...props} />
      </span>
    </label>
  )
}

function ErrorNotice({ error }) {
  if (!error) return null
  return <div className="error-notice" role="alert">{error}</div>
}

function AuthPage({ mode }) {
  const { login, register } = useAuth()
  const navigate = useNavigate()
  const [values, setValues] = useState({ name: '', email: '', phone: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const isRegister = mode === 'register'

  const submit = async (event) => {
    event.preventEvent?.()
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (isRegister) await register(values)
      else await login({ email: values.email, password: values.password })
      navigate('/dashboard')
    } catch (caught) {
      setError(caught.response?.data?.message || 'Unable to complete the request')
    } finally {
      setBusy(false)
    }
  }

  const set = (key) => (event) => setValues((current) => ({ ...current, [key]: event.target.value }))
  return (
    <main className="auth-shell">
      <section className="auth-stage">
        <div className="auth-visual" aria-hidden="true">
          <div className="visual-topline">Simple digital wallet</div>
          <div className="visual-copy">
            <span>{isRegister ? 'Create and manage' : 'Manage'}</span>
            <strong>{isRegister ? 'your wallet' : 'your money'}</strong>
          </div>
          <div className="wallet-illustration">
            <div className="phone">
              <div className="phone-speaker"></div>
              <small>Available balance</small>
              <strong>₹ 24,800</strong>
              <div className="chart-bars"><i></i><i></i><i></i><i></i><i></i><i></i></div>
            </div>
            <div className="wallet-card"></div>
          </div>
        </div>
        <section className="auth-card">
          <div className="auth-card-head">
            <div className="wallet-logo"><strong>Wallet</strong></div>
            <NavLink to={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign In' : 'Sign Up'}</NavLink>
          </div>
          <div className="auth-card-body">
            <h2>{isRegister ? 'Create Account' : 'Sign In'}</h2>
            <p className="muted">{isRegister ? 'Start with a zero-balance test wallet.' : 'Welcome back to your wallet.'}</p>
            <form onSubmit={submit} className="form-stack">
              {isRegister && <Field label="Full name" value={values.name} onChange={set('name')} required autoComplete="name" />}
              <Field label={isRegister ? 'Email address' : 'Username'} type="email" icon="user-icon" value={values.email} onChange={set('email')} required autoComplete="email" />
              {isRegister && <Field label="Phone (optional)" value={values.phone} onChange={set('phone')} autoComplete="tel" />}
              <Field label="Password" type="password" icon="lock-icon" value={values.password} onChange={set('password')} required minLength={isRegister ? 8 : 1} autoComplete={isRegister ? 'new-password' : 'current-password'} />
              <ErrorNotice error={error} />
              <button className="primary-button auth-submit" disabled={busy}>{busy ? 'Please wait...' : isRegister ? 'Create account' : 'Sign In'}</button>
            </form>
            <p className="auth-switch">
              {isRegister ? 'Already have an account?' : 'New to Wallet?'}{' '}
              <NavLink to={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign in' : 'Create account'}</NavLink>
            </p>
          </div>
        </section>
      </section>
    </main>
  )
}

function Layout({ children }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const signOut = async () => {
    await logout()
    navigate('/login')
  }
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand"><strong>Wallet</strong></div>
        <nav>
          <NavLink to="/dashboard">Dashboard</NavLink>
          <NavLink to="/add-money">Add money</NavLink>
          <NavLink to="/send-money">Send money</NavLink>
          <NavLink to="/transactions">Transactions</NavLink>
          <NavLink to="/profile">Profile</NavLink>
        </nav>
        <button className="logout-button" onClick={signOut}>Sign out</button>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <div><span className="muted">Good day,</span><strong>{user?.name}</strong></div>
        </header>
        {children}
      </main>
      <nav className="mobile-nav">
        <NavLink to="/dashboard">Home</NavLink>
        <NavLink to="/add-money">Add</NavLink>
        <NavLink to="/send-money">Send</NavLink>
        <NavLink to="/transactions">History</NavLink>
      </nav>
    </div>
  )
}

function PageHeader({ title, subtitle }) {
  return <div className="page-header"><div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div></div>
}

function DashboardPage() {
  const [wallet, setWallet] = useState(null)
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    Promise.all([api.get('/wallet'), api.get('/transactions?limit=5')])
      .then(([walletResponse, transactionResponse]) => {
        setWallet(walletResponse.data.data.wallet)
        setTransactions(transactionResponse.data.data.items)
      })
      .catch((caught) => setError(caught.response?.data?.message || 'Unable to load wallet'))
      .finally(() => setLoading(false))
  }, [])
  if (loading) return <div className="skeleton">Loading wallet...</div>
  return (
    <Layout>
      <PageHeader title="Dashboard" subtitle="Overview of your wallet" />
      <ErrorNotice error={error} />
      {wallet && <section className="balance-card">
        <div><span>Available balance</span><strong>{formatCurrency(wallet.balanceMinor)}</strong><small>{wallet.currency} wallet</small></div>
        <div className="balance-actions">
          <NavLink className="primary-button compact" to="/add-money">Add money</NavLink>
          <NavLink className="secondary-button" to="/send-money">Send money</NavLink>
        </div>
      </section>}
      <section className="panel">
        <div className="panel-header"><h2>Recent transactions</h2><NavLink to="/transactions">View all</NavLink></div>
        {transactions.length === 0 ? <div className="empty-state">No transactions yet</div> : (
          <div className="transaction-list">
            {transactions.map((tx) => <NavLink key={tx._id} className="transaction-row" to={`/transactions/${tx.reference}`}>
              <span className="transaction-name"><strong>{tx.type === 'FUNDING' ? 'Test funding' : 'Money transfer'}</strong><small>{tx.reference}</small></span>
              <span className={`amount ${tx.type === 'FUNDING' ? 'positive' : ''}`}>{formatCurrency(tx.amountMinor)}</span>
            </NavLink>)}
          </div>
        )}
      </section>
    </Layout>
  )
}

function AddMoneyPage() {
  const [amount, setAmount] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const keyRef = useState(() => crypto.randomUUID())[0]
  const submit = async (event) => {
    event.preventDefault()
    setBusy(true); setError(''); setResult(null)
    const minor = Math.round(Number(amount) * 100)
    try {
      const response = await api.post('/wallet/fund',
        { amountMinor: minor, currency: 'INR', description: 'Test wallet funding' },
        { headers: { 'Idempotency-Key': keyRef } })
      setResult(response.data.data)
    } catch (caught) {
      setError(caught.response?.data?.message || 'Unable to add test funds')
    } finally {
      setBusy(false)
    }
  }
  return (
    <Layout><PageHeader title="Add money" subtitle="Development/test funding only" />
      <section className="form-card">
        <div className="test-banner">Test environment: this does not connect to a bank or payment provider.</div>
        {result ? <div className="success-state"><strong>Funds added successfully</strong><p>{formatCurrency(result.balanceMinor)}</p><button className="secondary-button" onClick={() => setResult(null)}>Add more test funds</button></div> :
          <form onSubmit={submit} className="form-stack">
            <label className="field"><span>Amount (₹)</span><input type="number" min="1" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} required /></label>
            <ErrorNotice error={error} />
            <button className="primary-button" disabled={busy}>{busy ? 'Adding...' : 'Add test funds'}</button>
          </form>}
      </section>
    </Layout>
  )
}

function SendMoneyPage() {
  const [recipient, setRecipient] = useState('')
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [matches, setMatches] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const [attemptKey, setAttemptKey] = useState(() => crypto.randomUUID())

  const lookup = async (value) => {
    setRecipient(value)
    setResult(null)
    if (value.length < 3) return setMatches([])
    try {
      const response = await api.get('/users/lookup', { params: { query: value } })
      setMatches(response.data.data.users)
    } catch { setMatches([]) }
  }
  const submit = async (event) => {
    event.preventDefault()
    setBusy(true); setError('')
    const minor = Math.round(Number(amount) * 100)
    try {
      const response = await api.post('/transfers',
        { recipient, amountMinor: minor, currency: 'INR', description },
        { headers: { 'Idempotency-Key': attemptKey } })
      setResult(response.data.data)
    } catch (caught) {
      setError(caught.response?.data?.message || 'Transfer could not be completed')
    } finally {
      setBusy(false)
    }
  }
  const resetAttempt = () => {
    setAttemptKey(crypto.randomUUID())
  }
  return (
    <Layout><PageHeader title="Send money" subtitle="Transfer to a registered user" />
      <section className="form-card">
        {result ? <div className="success-state"><strong>Transfer successful</strong><p>{formatCurrency(result.transaction.amountMinor)}</p><span className="status-badge success">SUCCESS</span></div> : (
          <form onSubmit={submit} className="form-stack">
            <label className="field"><span>Recipient email or phone</span><input value={recipient} onChange={(event) => { lookup(event.target.value); resetAttempt() }} required /></label>
            {matches.length > 0 && <div className="recipient-list">{matches.map((match) => <button type="button" key={match.id} onClick={() => setRecipient(match.email)}><strong>{match.name}</strong><small>{match.email}</small></button>)}</div>}
            <label className="field"><span>Amount (₹)</span><input type="number" min="0.01" step="0.01" value={amount} onChange={(event) => { setAmount(event.target.value); resetAttempt() }} required /></label>
            <label className="field"><span>Description (optional)</span><input value={description} onChange={(event) => { setDescription(event.target.value); resetAttempt() }} maxLength={280} /></label>
            <ErrorNotice error={error} />
            <button className="primary-button" disabled={busy}>{busy ? 'Processing...' : 'Review & send'}</button>
          </form>
        )}
      </section>
    </Layout>
  )
}

function TransactionHistoryPage() {
  const [transactions, setTransactions] = useState([])
  const [pagination, setPagination] = useState(null)
  const [page, setPage] = useState(1)
  const [type, setType] = useState('')
  useEffect(() => {
    api.get('/transactions', { params: { page, limit: 20, ...(type ? { type } : {}) } })
      .then((response) => { setTransactions(response.data.data.items); setPagination(response.data.data.pagination) })
  }, [page, type])
  return (
    <Layout><PageHeader title="Transactions" subtitle="Your wallet activity" />
      <section className="panel">
        <div className="filter-bar"><select value={type} onChange={(event) => { setType(event.target.value); setPage(1) }}><option value="">All types</option><option value="FUNDING">Funding</option><option value="TRANSFER">Transfers</option></select></div>
        {transactions.length === 0 ? <div className="empty-state">No transactions found</div> : (
          <div className="transaction-list">
            {transactions.map((tx) => <NavLink key={tx._id} className="transaction-row" to={`/transactions/${tx.reference}`}>
              <span className="transaction-name"><strong>{tx.type === 'FUNDING' ? 'Test funding' : 'Money transfer'}</strong><small>{new Date(tx.createdAt).toLocaleDateString('en-IN')}</small></span>
              <span className="amount">{formatCurrency(tx.amountMinor)}</span>
              <span className="status-badge success">{tx.status}</span>
            </NavLink>)}
          </div>
        )}
        {pagination && <div className="pagination"><button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span>{page} / {pagination.pages || 1}</span><button disabled={page >= pagination.pages} onClick={() => setPage(page + 1)}>Next</button></div>}
      </section>
    </Layout>
  )
}

function TransactionDetailsPage() {
  const { reference } = useParams()
  const [detail, setDetail] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    api.get(`/transactions/${reference}`).then((response) => setDetail(response.data.data)).catch((caught) => setError(caught.response?.data?.message || 'Transaction not found'))
  }, [reference])
  if (error) return <Layout><ErrorNotice error={error} /></Layout>
  if (!detail) return <Layout><div className="skeleton">Loading transaction...</div></Layout>
  const tx = detail.transaction
  return (
    <Layout><PageHeader title="Transaction details" subtitle={tx.reference} />
      <section className="panel detail-panel">
        <div className="detail-amount"><span>{tx.type === 'FUNDING' ? 'Test funding' : 'Transfer'}</span><strong>{formatCurrency(tx.amountMinor)}</strong><span className="status-badge success">{tx.status}</span></div>
        <dl><div><dt>Reference</dt><dd>{tx.reference}</dd></div><div><dt>Date</dt><dd>{new Date(tx.createdAt).toLocaleString('en-IN')}</dd></div><div><dt>Description</dt><dd>{tx.description || '-'}</dd></div></dl>
        <h2>Ledger timeline</h2>
        {detail.ledger.map((entry, index) => <div className="timeline-row" key={index}><div><strong>{entry.direction}</strong><small>{formatCurrency(entry.amountMinor)} · {entry.currency}</small></div></div>)}
      </section>
    </Layout>
  )
}

function ProfilePage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const signOut = async () => { await logout(); navigate('/login') }
  return <Layout><PageHeader title="Profile" subtitle="Account information" /><section className="panel profile-panel"><dl><div><dt>Name</dt><dd>{user?.name}</dd></div><div><dt>Email</dt><dd>{user?.email}</dd></div><div><dt>Phone</dt><dd>{user?.phone || '-'}</dd></div></dl><button className="logout-button" onClick={signOut}>Sign out</button></section></Layout>
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="/add-money" element={<ProtectedRoute><AddMoneyPage /></ProtectedRoute>} />
          <Route path="/send-money" element={<ProtectedRoute><SendMoneyPage /></ProtectedRoute>} />
          <Route path="/transactions" element={<ProtectedRoute><TransactionHistoryPage /></ProtectedRoute>} />
          <Route path="/transactions/:reference" element={<ProtectedRoute><TransactionDetailsPage /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
