import React, { useState, useEffect, createContext, useContext } from 'react';
import './App.css';

// Create Auth Context
const AuthContext = createContext(null);

const API_BASE = 'http://localhost:5000/api';

export default function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('dashboard'); // 'dashboard', 'ai-assistant', 'operations', 'admin-audits'

  useEffect(() => {
    // Load credentials from local storage
    const savedToken = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  const login = (userData, userToken) => {
    setUser(userData);
    setToken(userToken);
    localStorage.setItem('token', userToken);
    localStorage.setItem('user', JSON.stringify(userData));
    setView('dashboard');
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setView('dashboard');
  };

  if (loading) {
    return (
      <div className="login-wrapper">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, token, login, logout }}>
      <div className="app-container">
        <div className="app-glow-bg"></div>
        <div className="app-glow-bg-secondary"></div>
        
        {!token ? (
          <LoginPage />
        ) : (
          <div className="dashboard-wrapper">
            <Sidebar activeView={view} setView={setView} />
            <main className="main-content">
              {view === 'dashboard' && <DashboardView />}
              {view === 'ai-assistant' && <AIAssistantView />}
              {view === 'operations' && <OperationsView />}
              {view === 'admin-audits' && <AdminAuditsView />}
            </main>
          </div>
        )}
      </div>
    </AuthContext.Provider>
  );
}

// ==========================================
// 1. Sidebar Component
// ==========================================
function Sidebar({ activeView, setView }) {
  const { user, logout } = useContext(AuthContext);

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        🏦 <span>Aegis</span>Bank
      </div>
      
      <ul className="sidebar-menu">
        <li 
          className={`sidebar-item ${activeView === 'dashboard' ? 'active' : ''}`}
          onClick={() => setView('dashboard')}
        >
          📊 Dashboard Summary
        </li>
        <li 
          className={`sidebar-item ${activeView === 'operations' ? 'active' : ''}`}
          onClick={() => setView('operations')}
        >
          ⚙️ Banking Operations
        </li>
        <li 
          className={`sidebar-item ${activeView === 'ai-assistant' ? 'active' : ''}`}
          onClick={() => setView('ai-assistant')}
        >
          🤖 AI SQL Assistant
        </li>
        {user?.role === 'Admin' && (
          <li 
            className={`sidebar-item ${activeView === 'admin-audits' ? 'active' : ''}`}
            onClick={() => setView('admin-audits')}
          >
            🔒 Audit Compliance
          </li>
        )}
      </ul>

      <div className="sidebar-user">
        <div className="user-info">
          <span className="user-name">{user?.username}</span>
          <span className="user-role">{user?.role}</span>
        </div>
        <button onClick={logout} className="btn-logout">
          Logout
        </button>
      </div>
    </aside>
  );
}

// ==========================================
// 2. Login Page Component
// ==========================================
function LoginPage() {
  const { login } = useContext(AuthContext);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Login failed.');
      }

      login(data.user, data.token);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-wrapper">
      <div className="login-card">
        <h1 className="login-logo">🏦 AegisBank</h1>
        <p className="login-subtitle">Secured Financial Intelligence Portal</p>
        
        {error && <div className="error-banner">{error}</div>}
        
        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label className="input-label">Username</label>
            <input 
              type="text" 
              className="input-field"
              placeholder="e.g. analyst, admin"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required 
            />
          </div>
          
          <div className="input-group">
            <label className="input-label">Password</label>
            <input 
              type="password" 
              className="input-field"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required 
            />
          </div>

          <button type="submit" className="btn" disabled={submitting}>
            {submitting ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 3. Main Dashboard View
// ==========================================
function DashboardView() {
  const { token } = useContext(AuthContext);
  const [metrics, setMetrics] = useState(null);
  const [branches, setBranches] = useState([]);
  const [frauds, setFrauds] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const headers = { 'Authorization': `Bearer ${token}` };
        
        const [sumRes, branchRes, fraudRes] = await Promise.all([
          fetch(`${API_BASE}/analytics/summary`, { headers }),
          fetch(`${API_BASE}/analytics/branch-performance`, { headers }),
          fetch(`${API_BASE}/analytics/fraud-reports`, { headers })
        ]);

        const sumData = await sumRes.json();
        const branchData = await branchRes.json();
        const fraudData = await fraudRes.json();

        setMetrics(sumData);
        setBranches(branchData);
        setFrauds(fraudData);
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [token]);

  if (loading) {
    return (
      <div className="empty-state">
        <div className="loading-spinner"></div>
        <p>Loading analytics matrices...</p>
      </div>
    );
  }

  return (
    <div>
      <header className="page-header">
        <h1 className="page-title">Executive Summary</h1>
        <p className="page-subtitle">Real-time indicators and operational branch metrics</p>
      </header>

      {/* Summary Cards */}
      <div className="metrics-grid">
        <div className="metric-card">
          <span className="metric-label">Total Deposits</span>
          <span className="metric-value emerald">
            ₹{parseFloat(metrics?.totalDeposits).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </span>
        </div>
        <div className="metric-card">
          <span className="metric-label">Active Customers</span>
          <span className="metric-value indigo">{metrics?.totalCustomers}</span>
        </div>
        <div className="metric-card">
          <span className="metric-label">Approved Loans</span>
          <span className="metric-value amber">{metrics?.activeLoans}</span>
        </div>
        <div className="metric-card">
          <span className="metric-label">Fraud Incidents</span>
          <span className="metric-value rose">{metrics?.totalFrauds}</span>
        </div>
        <div className="metric-card">
          <span className="metric-label">Blocked Cards</span>
          <span className="metric-value rose">{metrics?.blockedCards}</span>
        </div>
      </div>

      <div className="dashboard-grid">
        {/* Branch Performance View */}
        <section className="section-card">
          <h2 className="card-title">Branch Revenues & Assets</h2>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Branch Name</th>
                  <th>Customers</th>
                  <th>Transactions</th>
                  <th>Estimated Revenue</th>
                </tr>
              </thead>
              <tbody>
                {branches.slice(0, 5).map((b) => (
                  <tr key={b.branch_id}>
                    <td>{b.branch_name}</td>
                    <td>{b.total_customers}</td>
                    <td>{b.total_transactions}</td>
                    <td style={{ fontWeight: '600' }}>
                      ₹{parseFloat(b.total_estimated_revenue).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Fraud alerts */}
        <section className="section-card">
          <h2 className="card-title">Recent Suspicious Alerts</h2>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Alert ID</th>
                  <th>Customer</th>
                  <th>Reason</th>
                  <th>Risk</th>
                </tr>
              </thead>
              <tbody>
                {frauds.slice(0, 5).map((f) => (
                  <tr key={f.alert_id}>
                    <td>#{f.alert_id}</td>
                    <td>{f.customer_name}</td>
                    <td>{f.fraud_reason}</td>
                    <td>
                      <span className={`badge badge-${f.risk_level.toLowerCase()}`}>
                        {f.risk_level}
                      </span>
                    </td>
                  </tr>
                ))}
                {frauds.length === 0 && (
                  <tr>
                    <td colSpan="4" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                      No recent fraud incidents detected.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}

// ==========================================
// 4. Interactive Operations View (NEW)
// ==========================================
function OperationsView() {
  const { token } = useContext(AuthContext);
  const [opTab, setOpTab] = useState('customer'); // 'customer', 'account', 'transfer', 'loans', 'cards'
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Operations Lists
  const [customers, setCustomers] = useState([]);
  const [branches, setBranches] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [pendingLoans, setPendingLoans] = useState([]);
  const [cards, setCards] = useState([]);

  // Form Fields
  const [custForm, setCustForm] = useState({ first_name: '', last_name: '', gender: 'Male', dob: '', phone: '', email: '', city: '', state: '', occupation: '', annual_income: '' });
  const [accForm, setAccForm] = useState({ customer_id: '', branch_id: '', account_type: 'Savings', initial_balance: '0' });
  const [transferForm, setTransferForm] = useState({ sender_account: '', receiver_account: '', amount: '', mode: 'Online', location: 'Web Portal' });

  const headers = { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' };

  // Fetch Lists based on current tab
  useEffect(() => {
    setError('');
    setMessage('');
    
    if (opTab === 'account') {
      fetch(`${API_BASE}/operations/customers`, { headers }).then(r => r.json()).then(setCustomers);
      fetch(`${API_BASE}/operations/branches`, { headers }).then(r => r.json()).then(setBranches);
    } else if (opTab === 'transfer') {
      fetch(`${API_BASE}/operations/accounts`, { headers }).then(r => r.json()).then(setAccounts);
    } else if (opTab === 'loans') {
      fetchPendingLoans();
    } else if (opTab === 'cards') {
      fetchCards();
    }
  }, [opTab]);

  const fetchPendingLoans = () => {
    fetch(`${API_BASE}/operations/loans/pending`, { headers }).then(r => r.json()).then(setPendingLoans);
  };

  const fetchCards = () => {
    fetch(`${API_BASE}/operations/cards`, { headers }).then(r => r.json()).then(setCards);
  };

  // Submit operations handlers
  const handleCreateCustomer = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const res = await fetch(`${API_BASE}/operations/customer`, {
        method: 'POST',
        headers,
        body: JSON.stringify(custForm)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessage(`Customer created successfully! ID Assigned: ${data.customerId}`);
      setCustForm({ first_name: '', last_name: '', gender: 'Male', dob: '', phone: '', email: '', city: '', state: '', occupation: '', annual_income: '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAccount = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const res = await fetch(`${API_BASE}/operations/account`, {
        method: 'POST',
        headers,
        body: JSON.stringify(accForm)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessage('New bank account opened successfully!');
      setAccForm({ customer_id: '', branch_id: '', account_type: 'Savings', initial_balance: '0' });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleTransfer = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const res = await fetch(`${API_BASE}/operations/transfer`, {
        method: 'POST',
        headers,
        body: JSON.stringify(transferForm)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessage('Funds transacted and updated successfully!');
      setTransferForm({ sender_account: '', receiver_account: '', amount: '', mode: 'Online', location: 'Web Portal' });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLoanStatus = async (loanId, status) => {
    setError('');
    setMessage('');
    try {
      const res = await fetch(`${API_BASE}/operations/loan/status`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ loan_id: loanId, status })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessage(data.message);
      fetchPendingLoans();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCardStatus = async (cardId, status) => {
    setError('');
    setMessage('');
    let reason = '';
    if (status === 'Blocked') {
      reason = prompt('Please enter blocking reason:') || 'Requested by customer';
    }
    try {
      const res = await fetch(`${API_BASE}/operations/card/status`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ card_id: cardId, status, reason })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessage(data.message);
      fetchCards();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <header className="page-header">
        <h1 className="page-title">Banking Operations</h1>
        <p className="page-subtitle">Execute customer registrations, account balances, and credit approvals</p>
      </header>

      {/* Tabs */}
      <div className="suggestions-flex" style={{ justifyContent: 'flex-start', marginBottom: '25px' }}>
        <button className={`suggestion-chip ${opTab === 'customer' ? 'active' : ''}`} onClick={() => setOpTab('customer')}>👤 Register Customer</button>
        <button className={`suggestion-chip ${opTab === 'account' ? 'active' : ''}`} onClick={() => setOpTab('account')}>💳 Open Account</button>
        <button className={`suggestion-chip ${opTab === 'transfer' ? 'active' : ''}`} onClick={() => setOpTab('transfer')}>💸 Transfer Funds</button>
        <button className={`suggestion-chip ${opTab === 'loans' ? 'active' : ''}`} onClick={() => setOpTab('loans')}>📄 Pending Loans</button>
        <button className={`suggestion-chip ${opTab === 'cards' ? 'active' : ''}`} onClick={() => setOpTab('cards')}>💳 Credit Cards</button>
      </div>

      {message && <div className="error-banner" style={{ background: 'rgba(16,185,129,0.1)', color: 'var(--accent-emerald)', borderColor: 'var(--accent-emerald)' }}>{message}</div>}
      {error && <div className="error-banner">{error}</div>}

      <div className="section-card" style={{ minHeight: 'auto' }}>
        {/* 1. Register Customer Form */}
        {opTab === 'customer' && (
          <form onSubmit={handleCreateCustomer}>
            <h3 style={{ marginBottom: '20px' }}>Register New Customer Profile</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
              <div className="input-group">
                <label className="input-label">First Name</label>
                <input type="text" className="input-field" required value={custForm.first_name} onChange={e => setCustForm({...custForm, first_name: e.target.value})} />
              </div>
              <div className="input-group">
                <label className="input-label">Last Name</label>
                <input type="text" className="input-field" required value={custForm.last_name} onChange={e => setCustForm({...custForm, last_name: e.target.value})} />
              </div>
              <div className="input-group">
                <label className="input-label">Gender</label>
                <select className="input-field" value={custForm.gender} onChange={e => setCustForm({...custForm, gender: e.target.value})}>
                  <option>Male</option>
                  <option>Female</option>
                  <option>Other</option>
                </select>
              </div>
              <div className="input-group">
                <label className="input-label">Date of Birth</label>
                <input type="date" className="input-field" required value={custForm.dob} onChange={e => setCustForm({...custForm, dob: e.target.value})} />
              </div>
              <div className="input-group">
                <label className="input-label">Phone Number</label>
                <input type="text" className="input-field" required placeholder="+91..." value={custForm.phone} onChange={e => setCustForm({...custForm, phone: e.target.value})} />
              </div>
              <div className="input-group">
                <label className="input-label">Email Address</label>
                <input type="email" className="input-field" required value={custForm.email} onChange={e => setCustForm({...custForm, email: e.target.value})} />
              </div>
              <div className="input-group">
                <label className="input-label">City</label>
                <input type="text" className="input-field" required value={custForm.city} onChange={e => setCustForm({...custForm, city: e.target.value})} />
              </div>
              <div className="input-group">
                <label className="input-label">State</label>
                <input type="text" className="input-field" required value={custForm.state} onChange={e => setCustForm({...custForm, state: e.target.value})} />
              </div>
              <div className="input-group">
                <label className="input-label">Occupation</label>
                <input type="text" className="input-field" required value={custForm.occupation} onChange={e => setCustForm({...custForm, occupation: e.target.value})} />
              </div>
              <div className="input-group">
                <label className="input-label">Annual Income (INR)</label>
                <input type="number" className="input-field" required value={custForm.annual_income} onChange={e => setCustForm({...custForm, annual_income: e.target.value})} />
              </div>
            </div>
            <button type="submit" className="btn" style={{ marginTop: '20px' }} disabled={loading}>{loading ? 'Registering...' : 'Register Customer'}</button>
          </form>
        )}

        {/* 2. Open Account Form */}
        {opTab === 'account' && (
          <form onSubmit={handleOpenAccount}>
            <h3 style={{ marginBottom: '20px' }}>Open Bank Account</h3>
            <div className="input-group">
              <label className="input-label">Select Customer</label>
              <select className="input-field" required value={accForm.customer_id} onChange={e => setAccForm({...accForm, customer_id: e.target.value})}>
                <option value="">-- Choose Customer --</option>
                {customers.map(c => <option key={c.customer_id} value={c.customer_id}>{c.customer_name} (ID: {c.customer_id})</option>)}
              </select>
            </div>
            <div className="input-group">
              <label className="input-label">Select Branch</label>
              <select className="input-field" required value={accForm.branch_id} onChange={e => setAccForm({...accForm, branch_id: e.target.value})}>
                <option value="">-- Choose Branch --</option>
                {branches.map(b => <option key={b.branch_id} value={b.branch_id}>{b.branch_name}</option>)}
              </select>
            </div>
            <div className="input-group">
              <label className="input-label">Account Type</label>
              <select className="input-field" value={accForm.account_type} onChange={e => setAccForm({...accForm, account_type: e.target.value})}>
                <option>Savings</option>
                <option>Current</option>
                <option>Salary</option>
              </select>
            </div>
            <div className="input-group">
              <label className="input-label">Initial Deposit (INR)</label>
              <input type="number" className="input-field" value={accForm.initial_balance} onChange={e => setAccForm({...accForm, initial_balance: e.target.value})} />
            </div>
            <button type="submit" className="btn" disabled={loading}>{loading ? 'Opening...' : 'Open Account'}</button>
          </form>
        )}

        {/* 3. Transfer Funds Form */}
        {opTab === 'transfer' && (
          <form onSubmit={handleTransfer}>
            <h3 style={{ marginBottom: '20px' }}>Transfer Money</h3>
            <div className="input-group">
              <label className="input-label">Sender Account</label>
              <select className="input-field" required value={transferForm.sender_account} onChange={e => setTransferForm({...transferForm, sender_account: e.target.value})}>
                <option value="">-- Choose Account --</option>
                {accounts.map(a => <option key={a.account_id} value={a.account_id}>Acc {a.account_id} - {a.customer_name} (Bal: ₹{a.balance})</option>)}
              </select>
            </div>
            <div className="input-group">
              <label className="input-label">Receiver Account</label>
              <select className="input-field" required value={transferForm.receiver_account} onChange={e => setTransferForm({...transferForm, receiver_account: e.target.value})}>
                <option value="">-- Choose Account --</option>
                {accounts.map(a => <option key={a.account_id} value={a.account_id}>Acc {a.account_id} - {a.customer_name}</option>)}
              </select>
            </div>
            <div className="input-group">
              <label className="input-label">Transfer Amount (INR)</label>
              <input type="number" className="input-field" required value={transferForm.amount} onChange={e => setTransferForm({...transferForm, amount: e.target.value})} />
            </div>
            <div className="input-group">
              <label className="input-label">Transaction Mode</label>
              <select className="input-field" value={transferForm.mode} onChange={e => setTransferForm({...transferForm, mode: e.target.value})}>
                <option>Online</option>
                <option>UPI</option>
                <option>NEFT</option>
                <option>RTGS</option>
                <option>Cash</option>
              </select>
            </div>
            <div className="input-group">
              <label className="input-label">Location / City</label>
              <input type="text" className="input-field" value={transferForm.location} onChange={e => setTransferForm({...transferForm, location: e.target.value})} />
            </div>
            <button type="submit" className="btn" disabled={loading}>{loading ? 'Processing...' : 'Transfer Funds'}</button>
          </form>
        )}

        {/* 4. Pending Loans Screen */}
        {opTab === 'loans' && (
          <div>
            <h3 style={{ marginBottom: '20px' }}>Approve or Reject Loans</h3>
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Loan ID</th>
                    <th>Customer Name</th>
                    <th>Loan Type</th>
                    <th>Amount</th>
                    <th>Rate</th>
                    <th>EMI</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingLoans.map(l => (
                    <tr key={l.loan_id}>
                      <td>#{l.loan_id}</td>
                      <td>{l.customer_name}</td>
                      <td>{l.loan_type}</td>
                      <td>₹{parseFloat(l.loan_amount).toLocaleString('en-IN')}</td>
                      <td>{l.interest_rate}%</td>
                      <td>₹{parseFloat(l.emi).toLocaleString('en-IN')}/mo</td>
                      <td style={{ textAlign: 'right', display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                        <button className="btn" style={{ background: 'var(--accent-emerald)', padding: '6px 12px', width: 'auto', fontSize: '0.85rem' }} onClick={() => handleLoanStatus(l.loan_id, 'Approved')}>Approve</button>
                        <button className="btn" style={{ background: 'var(--accent-rose)', padding: '6px 12px', width: 'auto', fontSize: '0.85rem' }} onClick={() => handleLoanStatus(l.loan_id, 'Rejected')}>Reject</button>
                      </td>
                    </tr>
                  ))}
                  {pendingLoans.length === 0 && (
                    <tr>
                      <td colSpan="7" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No pending loan requests found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 5. Credit Cards Screen */}
        {opTab === 'cards' && (
          <div>
            <h3 style={{ marginBottom: '20px' }}>Block or Activate Credit Cards</h3>
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Card ID</th>
                    <th>Customer Name</th>
                    <th>Card Type</th>
                    <th>Limit</th>
                    <th>Available Limit</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {cards.map(c => (
                    <tr key={c.card_id}>
                      <td>#{c.card_id}</td>
                      <td>{c.customer_name}</td>
                      <td>{c.card_type}</td>
                      <td>₹{parseFloat(c.credit_limit).toLocaleString('en-IN')}</td>
                      <td>₹{parseFloat(c.available_limit).toLocaleString('en-IN')}</td>
                      <td>
                        <span className={`badge badge-${c.status === 'Active' ? 'active' : 'blocked'}`}>{c.status}</span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        {c.status === 'Active' ? (
                          <button className="btn" style={{ background: 'var(--accent-rose)', padding: '6px 12px', width: 'auto', fontSize: '0.85rem' }} onClick={() => handleCardStatus(c.card_id, 'Blocked')}>Block Card</button>
                        ) : (
                          <button className="btn" style={{ background: 'var(--accent-emerald)', padding: '6px 12px', width: 'auto', fontSize: '0.85rem' }} onClick={() => handleCardStatus(c.card_id, 'Active')}>Activate</button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {cards.length === 0 && (
                    <tr>
                      <td colSpan="7" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No credit card accounts registered.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ==========================================
// 5. AI SQL Assistant View
// ==========================================
function AIAssistantView() {
  const { token } = useContext(AuthContext);
  const [prompt, setPrompt] = useState('');
  const [executing, setExecuting] = useState(false);
  const [error, setError] = useState('');
  const [sql, setSql] = useState('');
  const [results, setResults] = useState([]);

  const handleQuery = async (queryText) => {
    setPrompt(queryText);
    setError('');
    setSql('');
    setResults([]);
    setExecuting(true);

    try {
      const res = await fetch(`${API_BASE}/ai/query`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ prompt: queryText })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'AI could not compile statement.');
      }

      setSql(data.query);
      setResults(data.data);
    } catch (err) {
      setError(err.message);
      if (err.query) {
        setSql(err.query);
      }
    } finally {
      setExecuting(false);
    }
  };

  const suggestions = [
    "show top 10 customers",
    "which branch has the most fraud cases",
    "list credit cards over 80% utilization",
    "what is the average loan emi by occupation",
    "show transaction counts grouped by payment mode"
  ];

  const renderCell = (val) => {
    if (val === null || val === undefined) return '-';
    if (typeof val === 'number') {
      if (val > 999) return val.toLocaleString('en-IN');
      return val.toString();
    }
    return val.toString();
  };

  const resultHeaders = results.length > 0 ? Object.keys(results[0]) : [];

  return (
    <div>
      <header className="page-header">
        <h1 className="page-title">AI Database Assistant</h1>
        <p className="page-subtitle">Type queries in English. The AI translates to SQL and fetches the details.</p>
      </header>

      <div className="ai-container">
        <div className="ai-intro">
          <p style={{ color: 'var(--text-secondary)', marginBottom: '16px' }}>
            Ask questions about deposits, customers, credit cards, or fraud logs. Your query is audited dynamically for read-only access.
          </p>
        </div>

        <div className="suggestions-flex">
          {suggestions.map((s, idx) => (
            <button 
              key={idx} 
              className="suggestion-chip"
              onClick={() => handleQuery(s)}
              disabled={executing}
            >
              🔍 {s}
            </button>
          ))}
        </div>

        <form onSubmit={(e) => { e.preventDefault(); handleQuery(prompt); }} className="ai-search-bar">
          <input 
            type="text" 
            className="ai-search-input"
            placeholder="Describe what data you want to retrieve..."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            disabled={executing}
          />
          <button type="submit" className="btn-ai-search" disabled={executing || !prompt.trim()}>
            {executing ? (
              <div className="loading-spinner" style={{ width: '18px', height: '18px' }}></div>
            ) : 'Ask Assistant'}
          </button>
        </form>

        {error && <div className="error-banner">{error}</div>}

        <div className="ai-output-box">
          {sql && (
            <div>
              <h3 style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>Generated SQL Query</h3>
              <div className="sql-block">{sql}</div>
            </div>
          )}

          {results.length > 0 ? (
            <div>
              <h3 style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '12px' }}>Query Results ({results.length} rows)</h3>
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      {resultHeaders.map((h, i) => (
                        <th key={i}>{h.replace(/_/g, ' ')}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((row, rowIdx) => (
                      <tr key={rowIdx}>
                        {resultHeaders.map((h, colIdx) => (
                          <td key={colIdx}>{renderCell(row[h])}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            !executing && (
              <div className="empty-state">
                <div className="empty-state-icon">🧠</div>
                <p>Waiting for prompt submission...</p>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 6. Admin Audits Compliance View
// ==========================================
function AdminAuditsView() {
  const { token } = useContext(AuthContext);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAuditLogs = async () => {
      try {
        const res = await fetch(`${API_BASE}/analytics/audit-logs`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        setLogs(data);
      } catch (err) {
        console.error('Error fetching audit logs:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchAuditLogs();
  }, [token]);

  if (loading) {
    return (
      <div className="empty-state">
        <div className="loading-spinner"></div>
        <p>Fetching secure audit records...</p>
      </div>
    );
  }

  return (
    <div>
      <header className="page-header">
        <h1 className="page-title">Compliance Audit Ledger</h1>
        <p className="page-subtitle">Security records detailing balance alterations and loan updates</p>
      </header>

      <section className="section-card">
        <h2 className="card-title">Database Audit Trails (Last 50 Logs)</h2>
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Audit ID</th>
                <th>Table</th>
                <th>Action</th>
                <th>Record ID</th>
                <th>Old Value</th>
                <th>New Value</th>
                <th>Modifier</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.audit_id}>
                  <td>#{log.audit_id}</td>
                  <td><code style={{ color: '#a5b4fc' }}>{log.table_name}</code></td>
                  <td>
                    <span className="badge" style={{ 
                      background: log.action_type === 'UPDATE' ? 'rgba(245,158,11,0.1)' : 'rgba(244,63,94,0.1)',
                      color: log.action_type === 'UPDATE' ? 'var(--accent-amber)' : 'var(--accent-rose)'
                    }}>
                      {log.action_type}
                    </span>
                  </td>
                  <td>{log.record_id}</td>
                  <td style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{log.old_value || '-'}</td>
                  <td style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{log.new_value || '-'}</td>
                  <td>{log.changed_by.split('@')[0]}</td>
                  <td style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    {new Date(log.changed_at).toLocaleString()}
                  </td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                    No audit records registered yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
