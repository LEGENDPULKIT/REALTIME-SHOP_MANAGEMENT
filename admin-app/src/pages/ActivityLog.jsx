import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import { Activity, Clock, User, Package, TrendingUp, TrendingDown } from 'lucide-react';

export default function ActivityLog() {
  const { isOwner, isManager, collections, isTrainingMode } = useAuth();
  const { activeShopId, isAllBranches } = useShop();

  const [logs, setLogs] = useState([]);
  const [employees, setEmployees] = useState({});

  useEffect(() => {
    // Fetch employee names for mapping
    const unsubEmp = onSnapshot(collection(db, 'employees'), (snapshot) => {
      const empMap = {};
      snapshot.forEach(doc => {
        empMap[doc.id] = doc.data().name || doc.data().login_email;
      });
      setEmployees(empMap);
    });

    // Fetch transactions
    let qTx;
    if (isAllBranches && isOwner) {
      qTx = query(collection(db, collections.transactions));
    } else if (activeShopId && activeShopId !== 'ALL') {
      qTx = query(collection(db, collections.transactions), where('shop_id', '==', activeShopId));
    } else {
      setLogs([]);
      return () => unsubEmp();
    }

    const unsubTx = onSnapshot(qTx, (snapshot) => {
      const data = [];
      snapshot.forEach(doc => data.push({ id: doc.id, ...doc.data() }));
      
      // Sort client side since we might not have a composite index for where + orderBy
      data.sort((a, b) => {
        const timeA = a.timestamp?.toMillis ? a.timestamp.toMillis() : 0;
        const timeB = b.timestamp?.toMillis ? b.timestamp.toMillis() : 0;
        return timeB - timeA;
      });
      
      setLogs(data);
    });

    return () => { unsubEmp(); unsubTx(); };
  }, [activeShopId, isAllBranches, isOwner]);

  if (!isOwner && !isManager) {
    return (
      <div className="page-header-section animate-fade-in">
        <div className="card"><div className="card-body"><p>Access denied. Only managers and owners can view the activity log.</p></div></div>
      </div>
    );
  }

  return (
    <div className="page-header-section animate-fade-in">
      <div className="page-title-row">
        <div className="page-icon-badge" style={{ background: isTrainingMode ? 'var(--warning-color)' : 'linear-gradient(135deg, #3b82f6, #2563eb)' }}>
          <Activity size={24} />
        </div>
        <div>
          <h2 className="page-title">Activity Log {isTrainingMode && <span className="badge badge-warning" style={{marginLeft: '8px'}}>TRAINING MODE</span>}</h2>
          <p className="page-subtitle">Track all sales and purchases across your branches</p>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title"><Clock size={18} /> Recent Activity</h3>
          <span className="badge badge-accent">{logs.length} records</span>
        </div>
        <div className="card-body">
          {logs.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon"><Activity size={48} /></div>
              <p>No activity recorded yet.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {logs.map(log => {
                const isSale = log.type === 'sale';
                return (
                  <div key={log.id} style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-md)', padding: '12px 16px', background: 'var(--bg-surface)', borderRadius: 'var(--radius-lg)' }}>
                    <div style={{ padding: '10px', borderRadius: 'var(--radius-full)', background: isSale ? 'var(--success-surface)' : 'var(--accent-surface)', color: isSale ? 'var(--success-color)' : 'var(--accent-color)' }}>
                      {isSale ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 500, display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {isSale ? 'Sold' : 'Purchased'} {log.quantity}x unit{log.quantity !== 1 ? 's' : ''}
                        <span className="badge badge-muted" style={{ fontWeight: 500 }}>
                          <User size={12} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'middle' }} />
                          {employees[log.employee_id] || 'Unknown User'}
                        </span>
                        {isAllBranches && <span className="badge badge-muted">{log.shop_id}</span>}
                        {isSale && log.payment_mode && (
                          <span className={`badge ${log.payment_mode === 'cash' ? 'badge-success' : log.payment_mode === 'upi' ? 'badge-primary' : 'badge-warning'}`} style={{ textTransform: 'uppercase' }}>
                            {log.payment_mode}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                        {log.timestamp?.toDate ? log.timestamp.toDate().toLocaleString() : 'Just now'} 
                        {' • '}
                        Product ID: <span style={{ fontFamily: 'monospace' }}>{log.product_id}</span>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 700, color: isSale ? 'var(--success-color)' : 'var(--text-primary)' }}>
                        {isSale ? '+' : '-'}₹{log.total?.toFixed(2)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
