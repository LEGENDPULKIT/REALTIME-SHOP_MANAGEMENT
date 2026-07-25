import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { Search, MapPin, Package, Store, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function Catalog() {
  const [products, setProducts] = useState([]);
  const [shops, setShops] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedShop, setSelectedShop] = useState('ALL');
  
  const { currentUser, userData, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    // Fetch all active shops
    const unsubShops = onSnapshot(collection(db, 'shops'), (snapshot) => {
      const data = [];
      snapshot.forEach(d => data.push({ id: d.id, ...d.data() }));
      setShops(data);
    });

    // Fetch all products
    const q = query(collection(db, 'products')); // using raw 'products' because catalog is public, no training mode for customers
    const unsubProducts = onSnapshot(q, (snapshot) => {
      const data = [];
      snapshot.forEach(d => data.push({ id: d.id, ...d.data() }));
      setProducts(data);
    });

    return () => { unsubShops(); unsubProducts(); };
  }, []);

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase()) || (p.category && p.category.toLowerCase().includes(search.toLowerCase()));
    const matchesShop = selectedShop === 'ALL' || p.shop_id === selectedShop;
    return matchesSearch && matchesShop;
  });

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-default)' }}>
      {/* Customer Header */}
      <header style={{ 
        background: 'var(--bg-card)', 
        padding: '16px 24px', 
        borderBottom: '1px solid var(--border-color)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 10
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ 
            width: '40px', height: '40px', 
            borderRadius: '10px', 
            background: 'linear-gradient(135deg, var(--primary-color), var(--primary-hover))',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: 'white'
          }}>
            <Store size={20} />
          </div>
          <h1 style={{ fontSize: '1.2rem', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
            ShopSync Catalog
          </h1>
        </div>
        
        <div>
          {currentUser ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Hello, {userData?.name || 'Customer'}</span>
              <button onClick={() => { logout(); navigate('/customer-login'); }} className="btn btn-secondary" style={{ padding: '8px 12px' }}>
                <LogOut size={16} /> Logout
              </button>
            </div>
          ) : (
            <button onClick={() => navigate('/customer-login')} className="btn btn-primary" style={{ padding: '8px 16px' }}>
              Login / Register
            </button>
          )}
        </div>
      </header>

      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '32px 24px' }}>
        
        {/* Search & Filter Bar */}
        <div style={{ 
          display: 'flex', 
          gap: '16px', 
          marginBottom: '32px',
          background: 'var(--bg-card)',
          padding: '16px',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-sm)'
        }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input 
              type="text" 
              className="form-input" 
              placeholder="Search for phones, accessories..." 
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ paddingLeft: '40px' }}
            />
          </div>
          <select 
            className="form-input" 
            style={{ width: '250px' }}
            value={selectedShop}
            onChange={e => setSelectedShop(e.target.value)}
          >
            <option value="ALL">All Branches</option>
            {shops.map(s => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>

        {/* Product Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
          gap: '24px'
        }}>
          {filteredProducts.map(p => {
            const shop = shops.find(s => s.id === p.shop_id);
            const isOutOfStock = p.stock_qty <= 0;

            return (
              <div key={p.id} style={{
                background: 'var(--bg-card)',
                borderRadius: 'var(--radius-lg)',
                border: '1px solid var(--border-color)',
                overflow: 'hidden',
                transition: 'transform 0.2s, box-shadow 0.2s',
                cursor: 'pointer',
                opacity: isOutOfStock ? 0.7 : 1
              }}
              onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-4px)'}
              onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
              >
                {/* Image Area */}
                <div style={{ 
                  height: '200px', 
                  background: 'var(--bg-surface)', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  position: 'relative'
                }}>
                  {p.image_url ? (
                    <img src={p.image_url} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <Package size={48} color="var(--text-muted)" opacity={0.5} />
                  )}
                  
                  {/* Badges */}
                  <div style={{ position: 'absolute', top: '12px', right: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {isOutOfStock && (
                      <span className="badge badge-danger" style={{ fontSize: '0.75rem', padding: '4px 8px' }}>Out of Stock</span>
                    )}
                    {p.category && (
                      <span className="badge" style={{ background: 'rgba(0,0,0,0.6)', color: 'white', backdropFilter: 'blur(4px)', fontSize: '0.75rem', padding: '4px 8px' }}>
                        {p.category}
                      </span>
                    )}
                  </div>
                </div>

                {/* Details Area */}
                <div style={{ padding: '16px' }}>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {p.name}
                  </h3>
                  
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '16px' }}>
                    <MapPin size={14} />
                    {shop ? shop.name : 'Unknown Branch'}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--primary-color)' }}>
                      ₹{p.price.toLocaleString()}
                    </div>
                    {shop?.phone && (
                      <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.85rem' }} onClick={(e) => { e.stopPropagation(); alert(`Call the shop at ${shop.phone}`); }}>
                        Contact
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {filteredProducts.length === 0 && (
          <div style={{ textAlign: 'center', padding: '64px', color: 'var(--text-muted)' }}>
            <Package size={48} style={{ margin: '0 auto 16px', opacity: 0.5 }} />
            <h3>No products found</h3>
            <p>Try adjusting your search or selecting a different branch.</p>
          </div>
        )}
      </div>
    </div>
  );
}
