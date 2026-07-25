import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate, useLocation } from 'react-router-dom';
import { LayoutDashboard, ShoppingCart, PlusCircle, LogOut, Store, Package, TrendingUp, TrendingDown, AlertTriangle, IndianRupee, Building2, Users, ChevronDown, Activity, Truck, FileText } from 'lucide-react';
import { useAuth } from './context/AuthContext';
import { useShop } from './context/ShopContext';
import { db } from './firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import Login from './pages/Login';
import AddProduct from './pages/AddProduct';
import POS from './pages/POS';
import ManageShops from './pages/ManageShops';
import ManageEmployees from './pages/ManageEmployees';
import ActivityLog from './pages/ActivityLog';
import Deliveries from './pages/Deliveries';
import Reports from './pages/Reports';

// ─── Dashboard ──────────────────────────────────────────────────────────
const Dashboard = () => {
  const { isOwner, collections } = useAuth();
  const { activeShopId, isAllBranches, shops } = useShop();

  const [products, setProducts] = useState([]);
  const [todayTransactions, setTodayTransactions] = useState([]);
  const [allSales, setAllSales] = useState([]);

  useEffect(() => {
    // Product query — if owner viewing ALL, no shop filter
    let qProducts;
    if (isAllBranches && isOwner) {
      qProducts = query(collection(db, collections.products));
    } else if (activeShopId && activeShopId !== 'ALL') {
      qProducts = query(collection(db, collections.products), where('shop_id', '==', activeShopId));
    } else {
      return; // no shop selected yet
    }

    const unsubProducts = onSnapshot(qProducts, (snapshot) => {
      const data = [];
      snapshot.forEach(doc => data.push({ id: doc.id, ...doc.data() }));
      setProducts(data);
    });

    // Transaction query
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    let qTx;
    if (isAllBranches && isOwner) {
      qTx = query(collection(db, collections.transactions), where('type', '==', 'sale'));
    } else if (activeShopId && activeShopId !== 'ALL') {
      qTx = query(collection(db, collections.transactions), where('shop_id', '==', activeShopId), where('type', '==', 'sale'));
    } else {
      return;
    }

    const unsubTx = onSnapshot(qTx, (snapshot) => {
      const all = [];
      const today = [];
      snapshot.forEach(docSnap => {
        const d = { id: docSnap.id, ...docSnap.data() };
        all.push(d);
        if (d.timestamp && d.timestamp.toDate && d.timestamp.toDate() >= todayStart) {
          today.push(d);
        }
      });
      setAllSales(all);
      setTodayTransactions(today);
    });

    return () => { unsubProducts(); unsubTx(); };
  }, [activeShopId, isAllBranches, isOwner]);

  const totalProducts = products.length;
  const todayRevenue = todayTransactions.reduce((sum, t) => sum + (t.total || 0), 0);
  const lowStockItems = products.filter(p => p.stock_qty < 5);

  const costMap = {};
  products.forEach(p => { costMap[p.id] = p.cost_price || 0; });

  const calcPL = (txList) => {
    let revenue = 0;
    let cost = 0;
    txList.forEach(t => {
      revenue += t.total || 0;
      const unitCost = t.cost_price != null ? t.cost_price : (costMap[t.product_id] || 0);
      cost += unitCost * (t.quantity || 0);
    });
    return { revenue, cost, profit: revenue - cost };
  };

  const todayPL = calcPL(todayTransactions);
  const overallPL = calcPL(allSales);

  return (
    <div className="page-header-section animate-fade-in">
      <div className="page-title-row">
        <div className="page-icon-badge">
          <LayoutDashboard size={24} />
        </div>
        <div>
          <h2 className="page-title">Dashboard</h2>
          <p className="page-subtitle">
            {isAllBranches ? 'Viewing all branches' : `Branch: ${shops.find(s => s.id === activeShopId)?.name || activeShopId}`}
          </p>
        </div>
      </div>

      <div className="dashboard-stats">
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'var(--accent-surface)', color: 'var(--accent-color)' }}><Package size={22} /></div>
          <div className="stat-label">Total Products</div>
          <div className="stat-value">{totalProducts}</div>
          <div className="stat-hint">{totalProducts === 0 ? 'Add products to get started' : `${totalProducts} item${totalProducts !== 1 ? 's' : ''} in inventory`}</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'var(--success-surface)', color: 'var(--success-color)' }}><TrendingUp size={22} /></div>
          <div className="stat-label">Today's Revenue</div>
          <div className="stat-value">₹{todayRevenue.toFixed(2)}</div>
          <div className="stat-hint">{todayTransactions.length} transaction{todayTransactions.length !== 1 ? 's' : ''} today</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: todayPL.profit >= 0 ? 'var(--success-surface)' : 'var(--danger-surface)', color: todayPL.profit >= 0 ? 'var(--success-color)' : 'var(--danger-color)' }}>
            {todayPL.profit >= 0 ? <TrendingUp size={22} /> : <TrendingDown size={22} />}
          </div>
          <div className="stat-label">Today's Profit</div>
          <div className="stat-value" style={{ color: todayPL.profit >= 0 ? 'var(--success-color)' : 'var(--danger-color)' }}>₹{todayPL.profit.toFixed(2)}</div>
          <div className="stat-hint">Revenue ₹{todayPL.revenue.toFixed(2)} − Cost ₹{todayPL.cost.toFixed(2)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: overallPL.profit >= 0 ? 'var(--success-surface)' : 'var(--danger-surface)', color: overallPL.profit >= 0 ? 'var(--success-color)' : 'var(--danger-color)' }}>
            <IndianRupee size={22} />
          </div>
          <div className="stat-label">Overall Profit/Loss</div>
          <div className="stat-value" style={{ color: overallPL.profit >= 0 ? 'var(--success-color)' : 'var(--danger-color)' }}>₹{overallPL.profit.toFixed(2)}</div>
          <div className="stat-hint">Across {allSales.length} total sale{allSales.length !== 1 ? 's' : ''}</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: lowStockItems.length > 0 ? 'var(--warning-surface)' : 'var(--success-surface)', color: lowStockItems.length > 0 ? 'var(--warning-color)' : 'var(--success-color)' }}>
            <AlertTriangle size={22} />
          </div>
          <div className="stat-label">Low Stock Items</div>
          <div className="stat-value">{lowStockItems.length}</div>
          <div className="stat-hint">{lowStockItems.length === 0 ? 'All items well stocked' : 'Items below 5 units'}</div>
        </div>
      </div>

      {lowStockItems.length > 0 && (
        <div className="card">
          <div className="card-header"><h3 className="card-title"><AlertTriangle size={18} /> Low Stock Alert</h3></div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {lowStockItems.map(p => (
                <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: 'var(--bg-surface)', borderRadius: 'var(--radius-lg)' }}>
                  <div>
                    <div style={{ fontWeight: 500 }}>{p.name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>{p.barcode_value} {isAllBranches && <span className="badge badge-muted" style={{ marginLeft: '6px' }}>{p.shop_id}</span>}</div>
                  </div>
                  <div className="stock-indicator stock-low">{p.stock_qty} left</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {todayTransactions.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title"><TrendingUp size={18} /> Today's Transactions</h3>
            <span className="badge badge-accent">{todayTransactions.length} sales</span>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {todayTransactions.map(t => {
                const unitCost = t.cost_price != null ? t.cost_price : (costMap[t.product_id] || 0);
                const txProfit = (t.total || 0) - (unitCost * (t.quantity || 0));
                return (
                  <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: 'var(--bg-surface)', borderRadius: 'var(--radius-lg)' }}>
                    <div>
                      <div style={{ fontWeight: 500 }}>Qty: {t.quantity} × ₹{t.unit_price?.toFixed(2)}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {t.timestamp?.toDate ? t.timestamp.toDate().toLocaleTimeString() : '—'}
                        {isAllBranches && <span className="badge badge-muted" style={{ marginLeft: '6px' }}>{t.shop_id}</span>}
                        {t.payment_mode && (
                          <span className={`badge ${t.payment_mode === 'cash' ? 'badge-success' : t.payment_mode === 'upi' ? 'badge-primary' : 'badge-warning'}`} style={{ marginLeft: '6px', textTransform: 'uppercase' }}>
                            {t.payment_mode}
                          </span>
                        )}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 700, color: 'var(--success-color)' }}>₹{t.total?.toFixed(2)}</div>
                      <div style={{ fontSize: '0.75rem', fontWeight: 600, color: txProfit >= 0 ? 'var(--success-color)' : 'var(--danger-color)' }}>
                        {txProfit >= 0 ? '+' : ''}₹{txProfit.toFixed(2)} profit
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Routing Helpers ────────────────────────────────────────────────────
const PrivateRoute = ({ children }) => {
  const { currentUser } = useAuth();
  return currentUser ? children : <Navigate to="/login" />;
};

const NavLink = ({ to, icon: Icon, label }) => {
  const location = useLocation();
  const isActive = location.pathname === to;
  return (
    <Link to={to} className={`nav-link ${isActive ? 'nav-link-active' : ''}`}>
      <Icon size={20} />
      <span>{label}</span>
    </Link>
  );
};

// ─── Shop Switcher (Owner only) ─────────────────────────────────────────
const ShopSwitcher = () => {
  const { shops, activeShopId, switchShop, isAllBranches } = useShop();
  const [open, setOpen] = useState(false);

  if (shops.length === 0) return null;

  const currentLabel = isAllBranches ? 'All Branches' : (shops.find(s => s.id === activeShopId)?.name || 'Select Branch');

  return (
    <div className="shop-switcher" style={{ position: 'relative', marginBottom: 'var(--spacing-md)' }}>
      <button
        className="btn btn-secondary btn-block"
        style={{ justifyContent: 'space-between', fontSize: '0.85rem' }}
        onClick={() => setOpen(!open)}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Store size={16} /> {currentLabel}
        </span>
        <ChevronDown size={16} style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
      </button>
      {open && (
        <div className="shop-dropdown animate-fade-in" style={{
          position: 'absolute', top: '100%', left: 0, right: 0, marginTop: '4px', zIndex: 50,
          background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-lg)', overflow: 'hidden'
        }}>
          <button
            className={`shop-dropdown-item ${isAllBranches ? 'active' : ''}`}
            onClick={() => { switchShop('ALL'); setOpen(false); }}
          >
            All Branches
          </button>
          {shops.map(s => (
            <button
              key={s.id}
              className={`shop-dropdown-item ${activeShopId === s.id ? 'active' : ''}`}
              onClick={() => { switchShop(s.id); setOpen(false); }}
            >
              {s.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// ─── Layout ─────────────────────────────────────────────────────────────
const Layout = ({ children }) => {
  const { currentUser, userData, logout, isOwner, isManager, isEmployee, isTrainingMode, toggleTrainingMode } = useAuth();

  if (!currentUser) {
    return <>{children}</>;
  }

  const roleName = userData?.role ? userData.role.charAt(0).toUpperCase() + userData.role.slice(1) : 'User';

  return (
    <div className="app-container">
      <nav className="sidebar">
        <div className="sidebar-brand">
          <div className="sidebar-logo"><Store size={24} /></div>
          <h1 className="text-gradient" style={{ fontSize: '1.5rem' }}>Sigma</h1>
        </div>

        {/* Shop Switcher — Owner only */}
        {isOwner && <ShopSwitcher />}

        <div className="sidebar-nav">
          {/* Dashboard is for Owner and Manager */}
          {(isOwner || isManager) && <NavLink to="/" icon={LayoutDashboard} label="Dashboard" />}
          
          {/* Add Product is for Employee (and Owner) */}
          {(isOwner || isEmployee) && <NavLink to="/add-product" icon={PlusCircle} label="Add Product" />}
          
          {/* POS is for Employee (and Owner) */}
          {(isOwner || isEmployee) && <NavLink to="/pos" icon={ShoppingCart} label="POS & Stock" />}

          {/* Operations for Manager (and Owner) */}
          {(isOwner || isManager) && (
            <>
              <div style={{ margin: '12px 0 4px', padding: '0 12px', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>
                Operations
              </div>
              <NavLink to="/deliveries" icon={Truck} label="Deliveries" />
              <NavLink to="/activity-log" icon={Activity} label="Activity Log" />
            </>
          )}

          {/* Management */}
          {(isOwner || isManager) && (
            <>
              <div style={{ margin: '12px 0 4px', padding: '0 12px', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>
                Management
              </div>
              {isOwner && <NavLink to="/reports" icon={FileText} label="Reports" />}
              {isOwner && <NavLink to="/manage-shops" icon={Building2} label="Shops" />}
              <NavLink to="/manage-employees" icon={Users} label="Employees" />
            </>
          )}
        </div>

        <div className="sidebar-footer">
          <div className="sidebar-user" style={{ marginBottom: '8px' }}>
            <div className="sidebar-user-avatar" style={{ background: isTrainingMode ? 'var(--warning-color)' : '' }}>
              {(userData?.name || currentUser.email)?.charAt(0).toUpperCase()}
            </div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-email">{userData?.name || currentUser.email}</div>
              <div className="sidebar-user-role">{roleName} {isTrainingMode && '(Training)'}</div>
            </div>
          </div>
          <button onClick={toggleTrainingMode} className={`btn btn-block ${isTrainingMode ? 'btn-primary' : 'btn-secondary'}`} style={{ marginBottom: '8px', fontSize: '0.8rem', padding: '6px' }}>
            {isTrainingMode ? 'Exit Training Mode' : 'Enter Training Mode'}
          </button>
          <button onClick={logout} className="btn btn-logout btn-block">
            <LogOut size={18} /> Logout
          </button>
        </div>
      </nav>

      <main className="main-content">
        {children}
      </main>
    </div>
  );
};

// ─── App ────────────────────────────────────────────────────────────────
function App() {
  const { isOwner, isManager, isEmployee } = useAuth();

  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
          <Route path="/add-product" element={<PrivateRoute><AddProduct /></PrivateRoute>} />
          <Route path="/pos" element={<PrivateRoute><POS /></PrivateRoute>} />
          <Route path="/deliveries" element={<PrivateRoute><Deliveries /></PrivateRoute>} />
          <Route path="/activity-log" element={<PrivateRoute><ActivityLog /></PrivateRoute>} />
          <Route path="/reports" element={<PrivateRoute><Reports /></PrivateRoute>} />
          <Route path="/manage-shops" element={<PrivateRoute><ManageShops /></PrivateRoute>} />
          <Route path="/manage-employees" element={<PrivateRoute><ManageEmployees /></PrivateRoute>} />
        </Routes>
      </Layout>
    </Router>
  );
}

export default App;
