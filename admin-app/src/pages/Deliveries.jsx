import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, where, onSnapshot, addDoc, updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import { Truck, Plus, Package, MapPin, CheckCircle2, Navigation, ShoppingCart, Clock } from 'lucide-react';

export default function Deliveries() {
  const { isOwner, collections, isTrainingMode } = useAuth();
  const { activeShopId, isAllBranches, shops } = useShop();

  const [deliveries, setDeliveries] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  // Form states
  const [customerName, setCustomerName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [selectedShopId, setSelectedShopId] = useState('');

  // Owner needs to pick a shop if viewing "All Branches"
  const formShopId = isAllBranches ? selectedShopId : activeShopId;

  useEffect(() => {
    // Fetch products for dropdown
    const qProducts = query(collection(db, collections.products), ...(formShopId ? [where('shop_id', '==', formShopId)] : []));
    const unsubProducts = onSnapshot(qProducts, (snapshot) => {
      const data = [];
      snapshot.forEach(d => data.push({ id: d.id, ...d.data() }));
      setProducts(data);
      if (data.length > 0 && !productId) setProductId(data[0].id);
    });
    return () => unsubProducts();
  }, [formShopId]);

  useEffect(() => {
    // Fetch deliveries
    let qDel;
    if (isAllBranches && isOwner) {
      qDel = query(collection(db, collections.deliveries));
    } else if (activeShopId && activeShopId !== 'ALL') {
      qDel = query(collection(db, collections.deliveries), where('shop_id', '==', activeShopId));
    } else {
      setDeliveries([]);
      return;
    }

    const unsubDel = onSnapshot(qDel, (snapshot) => {
      const data = [];
      snapshot.forEach(d => data.push({ id: d.id, ...d.data() }));
      // Sort client-side by timestamp DESC
      data.sort((a, b) => {
        const timeA = a.created_at?.toMillis ? a.created_at.toMillis() : 0;
        const timeB = b.created_at?.toMillis ? b.created_at.toMillis() : 0;
        return timeB - timeA;
      });
      setDeliveries(data);
    });

    return () => unsubDel();
  }, [activeShopId, isAllBranches, isOwner]);

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }

  async function handleCreateDelivery(e) {
    e.preventDefault();
    if (!formShopId) {
      alert('Please select a branch first.');
      return;
    }
    if (!productId) return;

    setLoading(true);
    const selectedProd = products.find(p => p.id === productId);

    try {
      await addDoc(collection(db, collections.deliveries), {
        shop_id: formShopId,
        customer_name: customerName,
        address: address,
        phone: phone,
        product_id: productId,
        product_name: selectedProd.name,
        quantity: parseInt(quantity, 10),
        amount: selectedProd.price * parseInt(quantity, 10),
        status: 'pending',
        created_at: serverTimestamp()
      });

      setCustomerName(''); setAddress(''); setPhone(''); setQuantity(1);
      showToast('Delivery order created!');
    } catch (err) {
      console.error(err);
      alert('Failed to create delivery order');
    }
    setLoading(false);
  }

  async function handleUpdateStatus(delId, newStatus) {
    try {
      await updateDoc(doc(db, collections.deliveries, delId), { status: newStatus });
      showToast(`Order marked as ${newStatus}`);
    } catch (err) {
      console.error(err);
    }
  }

  const getStatusBadge = (status) => {
    switch (status) {
      case 'pending':
        return <span className="badge" style={{ background: 'var(--warning-surface)', color: 'var(--warning-color)' }}><Clock size={12} style={{marginRight:'4px'}}/> Pending</span>;
      case 'dispatched':
        return <span className="badge" style={{ background: 'var(--accent-surface)', color: 'var(--accent-color)' }}><Navigation size={12} style={{marginRight:'4px'}}/> Dispatched</span>;
      case 'delivered':
        return <span className="badge" style={{ background: 'var(--success-surface)', color: 'var(--success-color)' }}><CheckCircle2 size={12} style={{marginRight:'4px'}}/> Delivered</span>;
      default:
        return null;
    }
  };

  if (!activeShopId) {
    return (
      <div className="page-header-section animate-fade-in">
        <div className="card"><div className="card-body" style={{ textAlign: 'center', padding: '3rem' }}>
          <p>Please select a specific branch from the sidebar to manage deliveries.</p>
        </div></div>
      </div>
    );
  }

  return (
    <div className="page-header-section animate-fade-in">
      <div className="page-title-row">
        <div className="page-icon-badge" style={{ background: isTrainingMode ? 'var(--warning-color)' : 'linear-gradient(135deg, #14b8a6, #0d9488)' }}>
          <Truck size={24} />
        </div>
        <div>
          <h2 className="page-title">Deliveries {isTrainingMode && <span className="badge badge-warning" style={{marginLeft: '8px'}}>TRAINING MODE</span>}</h2>
          <p className="page-subtitle">Manage delivery orders and track statuses</p>
        </div>
      </div>

      {toast && (
        <div className="toast toast-success">
          <CheckCircle2 size={18} /> {toast}
        </div>
      )}

      <div className="pos-grid">
        {/* Create Order Form */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title"><Plus size={18} /> New Delivery Order</h3>
          </div>
          <div className="card-body">
            <form onSubmit={handleCreateDelivery}>
              {isAllBranches && (
                <div className="form-group">
                  <label className="form-label">Branch</label>
                  <select className="form-input" value={selectedShopId} onChange={e => setSelectedShopId(e.target.value)} required>
                    <option value="">— Select Branch —</option>
                    {shops.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
              )}
              
              <div className="form-group">
                <label className="form-label">Customer Name</label>
                <input type="text" className="form-input" placeholder="e.g. John Doe" value={customerName} onChange={e => setCustomerName(e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label">Delivery Address</label>
                <div className="input-icon-wrapper">
                  <MapPin size={16} className="input-icon" />
                  <input type="text" className="form-input input-with-icon" placeholder="123 Main St..." value={address} onChange={e => setAddress(e.target.value)} required />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input type="tel" className="form-input" placeholder="1234567890" value={phone} onChange={e => setPhone(e.target.value)} required />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Product</label>
                  <select className="form-input" value={productId} onChange={e => setProductId(e.target.value)} required disabled={products.length === 0}>
                    {products.length === 0 && <option value="">No products found</option>}
                    {products.map(p => <option key={p.id} value={p.id}>{p.name} (₹{p.price})</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Quantity</label>
                  <input type="number" min="1" className="form-input" value={quantity} onChange={e => setQuantity(e.target.value)} required />
                </div>
              </div>

              <button type="submit" className="btn btn-primary btn-block" disabled={loading || products.length === 0 || (!formShopId)}>
                <ShoppingCart size={18} /> {loading ? 'Creating...' : 'Create Order'}
              </button>
            </form>
          </div>
        </div>

        {/* Deliveries List */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title"><Package size={18} /> Active Deliveries</h3>
            <span className="badge badge-accent">{deliveries.length} orders</span>
          </div>
          <div className="card-body">
            {deliveries.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon"><Truck size={48} /></div>
                <p>No deliveries found.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {deliveries.map(del => (
                  <div key={del.id} style={{ padding: '14px', background: 'var(--bg-surface)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '1.05rem' }}>{del.customer_name}</div>
                        <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}><MapPin size={12} style={{ display: 'inline', marginRight:'4px' }}/>{del.address}</div>
                        <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Phone: {del.phone}</div>
                      </div>
                      <div>{getStatusBadge(del.status)}</div>
                    </div>

                    <div style={{ padding: '8px', background: 'var(--bg-color)', borderRadius: 'var(--radius-md)', marginBottom: '12px' }}>
                      <div style={{ fontWeight: 500 }}>{del.quantity}x {del.product_name}</div>
                      <div style={{ fontWeight: 700, color: 'var(--success-color)' }}>₹{del.amount?.toFixed(2)}</div>
                    </div>

                    <div style={{ display: 'flex', gap: '8px' }}>
                      {del.status === 'pending' && (
                        <button className="btn btn-secondary btn-block" style={{ fontSize: '0.8rem', padding: '6px' }} onClick={() => handleUpdateStatus(del.id, 'dispatched')}>
                          Mark Dispatched
                        </button>
                      )}
                      {del.status === 'dispatched' && (
                        <button className="btn btn-success btn-block" style={{ fontSize: '0.8rem', padding: '6px' }} onClick={() => handleUpdateStatus(del.id, 'delivered')}>
                          Mark Delivered
                        </button>
                      )}
                      {del.status === 'delivered' && (
                        <div style={{ width: '100%', textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-muted)' }}>Order Completed</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
