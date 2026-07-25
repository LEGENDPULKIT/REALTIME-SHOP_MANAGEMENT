import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot, addDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import { Store, Plus, MapPin, Trash2, Building2, CheckCircle2 } from 'lucide-react';

export default function ManageShops() {
  const { isOwner } = useAuth();
  const { shops, addShop } = useShop();

  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  if (!isOwner) {
    return (
      <div className="page-header-section animate-fade-in">
        <div className="card"><div className="card-body"><p>Only owners can manage shops.</p></div></div>
      </div>
    );
  }

  async function handleAdd(e) {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    try {
      await addShop(name.trim(), location.trim(), address.trim());
      setName(''); setLocation(''); setAddress('');
      setToast('Shop added successfully!');
      setTimeout(() => setToast(null), 3000);
    } catch (err) {
      console.error(err);
      alert('Failed to add shop');
    }
    setLoading(false);
  }

  async function handleDelete(shopId) {
    if (!window.confirm('Are you sure you want to delete this shop? This will NOT delete its products or transactions.')) return;
    try {
      await deleteDoc(doc(db, 'shops', shopId));
    } catch (err) {
      console.error(err);
      alert('Failed to delete shop');
    }
  }

  return (
    <div className="page-header-section animate-fade-in">
      <div className="page-title-row">
        <div className="page-icon-badge" style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)' }}>
          <Building2 size={24} />
        </div>
        <div>
          <h2 className="page-title">Manage Shops</h2>
          <p className="page-subtitle">Add new branches and manage existing ones</p>
        </div>
      </div>

      {toast && (
        <div className="toast toast-success">
          <CheckCircle2 size={18} /> {toast}
        </div>
      )}

      <div className="pos-grid">
        {/* Add Shop Form */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title"><Plus size={18} /> Add New Branch</h3>
          </div>
          <div className="card-body">
            <form onSubmit={handleAdd}>
              <div className="form-group">
                <label className="form-label">Shop Name</label>
                <div className="input-icon-wrapper">
                  <Store size={16} className="input-icon" />
                  <input type="text" className="form-input input-with-icon" placeholder="e.g. Main Street Branch" value={name} onChange={e => setName(e.target.value)} required />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Location (Short)</label>
                <div className="input-icon-wrapper">
                  <MapPin size={16} className="input-icon" />
                  <input type="text" className="form-input input-with-icon" placeholder="e.g. 123 Main St" value={location} onChange={e => setLocation(e.target.value)} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Full Address</label>
                <textarea className="form-input" rows="2" placeholder="e.g. 123 Main St, New Delhi, India 110001" value={address} onChange={e => setAddress(e.target.value)}></textarea>
              </div>
              <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
                <Plus size={18} /> {loading ? 'Adding...' : 'Add Branch'}
              </button>
            </form>
          </div>
        </div>

        {/* Existing Shops */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title"><Building2 size={18} /> Your Branches</h3>
            <span className="badge badge-accent">{shops.length} shop{shops.length !== 1 ? 's' : ''}</span>
          </div>
          <div className="card-body">
            {shops.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon"><Store size={48} /></div>
                <p>No shops yet. Add your first branch!</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {shops.map(shop => (
                  <div key={shop.id} className="inventory-item">
                    <div className="inventory-item-info">
                      <div className="inventory-item-name">{shop.name}</div>
                      <div className="inventory-item-barcode">
                        <MapPin size={12} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px' }} />
                        {shop.location || 'No location set'}
                        {shop.address && <div style={{marginTop: '4px', fontSize: '0.8rem', color: 'var(--text-muted)'}}>{shop.address}</div>}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span className="badge badge-muted" style={{ fontFamily: 'monospace' }}>{shop.id}</span>
                      <button onClick={() => handleDelete(shop.id)} className="btn" style={{ padding: '6px', background: 'var(--danger-surface)', color: 'var(--danger-color)', borderRadius: 'var(--radius-md)' }}>
                        <Trash2 size={16} />
                      </button>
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
