import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import { FileText, Printer, Calendar, TrendingUp, AlertTriangle, Package, DollarSign } from 'lucide-react';

export default function Reports() {
  const { isOwner, collections, isTrainingMode } = useAuth();
  const { activeShopId, isAllBranches, shops } = useShop();

  const [dateRange, setDateRange] = useState('today'); // today, week, month, all
  const [transactions, setTransactions] = useState([]);
  const [products, setProducts] = useState([]);
  
  // Need employee names for the print report
  const [employees, setEmployees] = useState({});

  useEffect(() => {
    const unsubEmp = onSnapshot(collection(db, 'employees'), (snapshot) => {
      const empMap = {};
      snapshot.forEach(doc => { empMap[doc.id] = doc.data().name || doc.data().login_email; });
      setEmployees(empMap);
    });
    return () => unsubEmp();
  }, []);

  useEffect(() => {
    // Fetch products to map cost and low stock
    let qProducts;
    if (isAllBranches && isOwner) {
      qProducts = query(collection(db, collections.products));
    } else if (activeShopId && activeShopId !== 'ALL') {
      qProducts = query(collection(db, collections.products), where('shop_id', '==', activeShopId));
    } else {
      return;
    }
    const unsubProducts = onSnapshot(qProducts, (snapshot) => {
      const data = [];
      snapshot.forEach(d => data.push({ id: d.id, ...d.data() }));
      setProducts(data);
    });

    // Fetch transactions
    let qTx;
    if (isAllBranches && isOwner) {
      qTx = query(collection(db, collections.transactions), where('type', '==', 'sale'));
    } else if (activeShopId && activeShopId !== 'ALL') {
      qTx = query(collection(db, collections.transactions), where('shop_id', '==', activeShopId), where('type', '==', 'sale'));
    } else {
      return;
    }
    const unsubTx = onSnapshot(qTx, (snapshot) => {
      const data = [];
      snapshot.forEach(d => data.push({ id: d.id, ...d.data() }));
      setTransactions(data);
    });

    return () => { unsubProducts(); unsubTx(); };
  }, [activeShopId, isAllBranches, isOwner, collections]);

  // Filter transactions by date
  const filteredTx = transactions.filter(t => {
    if (dateRange === 'all') return true;
    if (!t.timestamp) return false;
    const date = t.timestamp.toDate();
    const now = new Date();
    
    if (dateRange === 'today') {
      return date.toDateString() === now.toDateString();
    }
    if (dateRange === 'week') {
      const weekAgo = new Date();
      weekAgo.setDate(now.getDate() - 7);
      return date >= weekAgo;
    }
    if (dateRange === 'month') {
      return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
    }
    return true;
  });

  // Calculate totals
  const costMap = {};
  products.forEach(p => { costMap[p.id] = p.cost_price || 0; });

  let totalRevenue = 0;
  let totalCost = 0;
  filteredTx.forEach(t => {
    totalRevenue += t.total || 0;
    const unitCost = t.cost_price != null ? t.cost_price : (costMap[t.product_id] || 0);
    totalCost += unitCost * (t.quantity || 0);
  });
  const totalProfit = totalRevenue - totalCost;

  const lowStockItems = products.filter(p => p.stock_qty < 5);
  const shopName = isAllBranches ? 'All Branches' : (shops.find(s => s.id === activeShopId)?.name || 'Unknown');

  if (!isOwner) {
    return (
      <div className="page-header-section animate-fade-in">
        <div className="card"><div className="card-body"><p>Access denied. Only owners can view reports.</p></div></div>
      </div>
    );
  }

  if (!activeShopId) {
    return (
      <div className="page-header-section animate-fade-in">
        <div className="card"><div className="card-body" style={{ textAlign: 'center', padding: '3rem' }}>
          <p>Please select a specific branch or "All Branches" from the sidebar to view reports.</p>
        </div></div>
      </div>
    );
  }

  return (
    <div className="page-header-section animate-fade-in print-container">
      {/* NO PRINT - UI controls */}
      <div className="no-print">
        <div className="page-title-row">
          <div className="page-icon-badge" style={{ background: 'linear-gradient(135deg, #ec4899, #be185d)' }}>
            <FileText size={24} />
          </div>
          <div>
            <h2 className="page-title">Reports</h2>
            <p className="page-subtitle">Generate business insights and print summaries</p>
          </div>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: '10px' }}>
            <select className="form-input" style={{ width: 'auto' }} value={dateRange} onChange={e => setDateRange(e.target.value)}>
              <option value="today">Today</option>
              <option value="week">Last 7 Days</option>
              <option value="month">This Month</option>
              <option value="all">All Time</option>
            </select>
            <button className="btn btn-primary" onClick={() => window.print()}>
              <Printer size={18} /> Print Report
            </button>
          </div>
        </div>
      </div>

      {/* PRINTABLE REPORT */}
      <div className="printable-report" style={{ background: 'var(--bg-card)', padding: '24px', borderRadius: 'var(--radius-lg)', color: 'var(--text-primary)' }}>
        <div className="report-header" style={{ textAlign: 'center', marginBottom: '24px', paddingBottom: '20px', borderBottom: '2px solid var(--border-color)' }}>
          <h1 style={{ fontSize: '1.8rem', margin: '0 0 8px 0', color: 'var(--text-primary)' }}>Sigma Business Report</h1>
          <div style={{ fontSize: '1rem', color: 'var(--text-secondary)' }}>
            <strong>Branch:</strong> {shopName} {isTrainingMode && '(TRAINING MODE)'} <br/>
            <strong>Period:</strong> {dateRange === 'today' ? 'Today' : dateRange === 'week' ? 'Last 7 Days' : dateRange === 'month' ? 'This Month' : 'All Time'} <br/>
            <strong>Generated on:</strong> {new Date().toLocaleString()}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '32px' }}>
          <div style={{ padding: '16px', background: 'var(--bg-surface)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '4px' }}><TrendingUp size={14} style={{display:'inline'}}/> Total Revenue</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)' }}>₹{totalRevenue.toFixed(2)}</div>
          </div>
          <div style={{ padding: '16px', background: 'var(--bg-surface)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '4px' }}><DollarSign size={14} style={{display:'inline'}}/> Total Profit</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700, color: totalProfit >= 0 ? 'var(--success-color)' : 'var(--danger-color)' }}>
              {totalProfit >= 0 ? '+' : ''}₹{totalProfit.toFixed(2)}
            </div>
          </div>
          <div style={{ padding: '16px', background: 'var(--bg-surface)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '4px' }}><Package size={14} style={{display:'inline'}}/> Sales Count</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)' }}>{filteredTx.length}</div>
          </div>
        </div>

        <h3 style={{ fontSize: '1.2rem', marginBottom: '16px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>Sales Transactions</h3>
        {filteredTx.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No sales in this period.</p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '32px', fontSize: '0.9rem' }}>
            <thead>
              <tr style={{ background: 'var(--bg-surface)', textAlign: 'left' }}>
                <th style={{ padding: '10px', borderBottom: '2px solid var(--border-color)' }}>Date</th>
                <th style={{ padding: '10px', borderBottom: '2px solid var(--border-color)' }}>Product</th>
                <th style={{ padding: '10px', borderBottom: '2px solid var(--border-color)' }}>Qty</th>
                <th style={{ padding: '10px', borderBottom: '2px solid var(--border-color)' }}>Revenue</th>
                <th style={{ padding: '10px', borderBottom: '2px solid var(--border-color)' }}>Profit</th>
                <th style={{ padding: '10px', borderBottom: '2px solid var(--border-color)' }}>Staff</th>
                <th style={{ padding: '10px', borderBottom: '2px solid var(--border-color)' }}>Payment</th>
              </tr>
            </thead>
            <tbody>
              {filteredTx.map(t => {
                const p = products.find(prod => prod.id === t.product_id);
                const unitCost = t.cost_price != null ? t.cost_price : (costMap[t.product_id] || 0);
                const txProfit = (t.total || 0) - (unitCost * (t.quantity || 0));
                
                return (
                  <tr key={t.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '10px' }}>{t.timestamp?.toDate().toLocaleString()}</td>
                    <td style={{ padding: '10px' }}>{p?.name || 'Unknown'}</td>
                    <td style={{ padding: '10px' }}>{t.quantity}</td>
                    <td style={{ padding: '10px' }}>₹{t.total?.toFixed(2)}</td>
                    <td style={{ padding: '10px', color: txProfit >= 0 ? 'var(--success-color)' : 'var(--danger-color)' }}>
                      ₹{txProfit.toFixed(2)}
                    </td>
                    <td style={{ padding: '10px' }}>{employees[t.employee_id] || 'Unknown'}</td>
                    <td style={{ padding: '10px', textTransform: 'capitalize' }}>{t.payment_mode || '-'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        <h3 style={{ fontSize: '1.2rem', marginBottom: '16px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px', color: 'var(--warning-color)' }}>Low Stock Alert</h3>
        {lowStockItems.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>All items are well stocked.</p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
            <thead>
              <tr style={{ background: 'var(--bg-surface)', textAlign: 'left' }}>
                <th style={{ padding: '10px', borderBottom: '2px solid var(--border-color)' }}>Product Name</th>
                <th style={{ padding: '10px', borderBottom: '2px solid var(--border-color)' }}>Barcode</th>
                <th style={{ padding: '10px', borderBottom: '2px solid var(--border-color)' }}>Stock Left</th>
                {isAllBranches && <th style={{ padding: '10px', borderBottom: '2px solid var(--border-color)' }}>Branch</th>}
              </tr>
            </thead>
            <tbody>
              {lowStockItems.map(p => (
                <tr key={p.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                  <td style={{ padding: '10px', fontWeight: 500 }}>{p.name}</td>
                  <td style={{ padding: '10px', fontFamily: 'monospace' }}>{p.barcode_value}</td>
                  <td style={{ padding: '10px', color: 'var(--danger-color)', fontWeight: 'bold' }}>{p.stock_qty}</td>
                  {isAllBranches && <td style={{ padding: '10px' }}>{shops.find(s => s.id === p.shop_id)?.name || p.shop_id}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
