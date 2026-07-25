import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, where, onSnapshot, doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import { Search, ShoppingBag, ShoppingCart, ArrowDownToLine, ArrowUpFromLine, Package, IndianRupee, AlertTriangle, CheckCircle2 } from 'lucide-react';

export default function POS() {
  const { currentUser, userData, collections, isTrainingMode } = useAuth();
  const { activeShopId, isAllBranches } = useShop();
  const shopId = isAllBranches ? null : activeShopId;

  const [products, setProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [paymentMode, setPaymentMode] = useState('cash');

  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (!shopId) return;
    const q = query(collection(db, collections.products), where('shop_id', '==', shopId));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const productsData = [];
      snapshot.forEach(doc => productsData.push({ id: doc.id, ...doc.data() }));
      setProducts(productsData);

      if (selectedProduct) {
        const updated = productsData.find(p => p.id === selectedProduct.id);
        if (updated) setSelectedProduct(updated);
      }
    });
    return () => unsubscribe();
  }, [shopId]);

  useEffect(() => {
    if (searchTerm.length >= 3) {
      const found = products.find(p =>
        p.barcode_value.toLowerCase() === searchTerm.toLowerCase() ||
        p.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setSelectedProduct(found || null);
    } else {
      setSelectedProduct(null);
    }
  }, [searchTerm, products]);

  function showToast(message, type = 'success') {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }

  async function handleTransaction(type) {
    if (!selectedProduct || quantity <= 0) return;

    if (type === 'sale' && selectedProduct.stock_qty < quantity) {
      showToast('Not enough stock!', 'error');
      return;
    }

    setLoading(true);

    try {
      await runTransaction(db, async (transaction) => {
        const productRef = doc(db, collections.products, selectedProduct.id);
        const productSnap = await transaction.get(productRef);
        if (!productSnap.exists()) throw "Product does not exist!";

        const currentStock = productSnap.data().stock_qty;
        const newStock = type === 'sale' ? currentStock - quantity : currentStock + quantity;

        transaction.update(productRef, { stock_qty: newStock });

        const newTransactionRef = doc(collection(db, collections.transactions));
        const unitPrice = type === 'sale' ? selectedProduct.price : selectedProduct.cost_price;
        transaction.set(newTransactionRef, {
          shop_id: shopId,
          product_id: selectedProduct.id,
          employee_id: currentUser.uid,
          type: type,
          payment_mode: type === 'sale' ? paymentMode : null,
          quantity: parseInt(quantity, 10),
          unit_price: unitPrice,
          cost_price: selectedProduct.cost_price,
          total: unitPrice * quantity,
          timestamp: serverTimestamp()
        });
      });

      const productName = selectedProduct.name;
      setSearchTerm('');
      setQuantity(1);
      setSelectedProduct(null);
      showToast(`${type === 'sale' ? 'Sale' : 'Purchase'} of ${quantity}x ${productName} recorded!`, 'success');
    } catch (error) {
      console.error("Transaction failed: ", error);
      showToast("Transaction failed!", 'error');
    }
    setLoading(false);
  }

  if (!shopId) {
    return (
      <div className="page-header-section animate-fade-in">
        <div className="card">
          <div className="card-body" style={{ textAlign: 'center', padding: '3rem' }}>
            <p>Please select a specific branch from the sidebar to use the POS.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-header-section animate-fade-in">
      <div className="page-title-row">
        <div className="page-icon-badge" style={{ background: isTrainingMode ? 'var(--warning-color)' : 'linear-gradient(135deg, #10b981, #059669)' }}>
          <ShoppingCart size={24} />
        </div>
        <div>
          <h2 className="page-title">Point of Sale {isTrainingMode && <span className="badge badge-warning" style={{marginLeft: '8px'}}>TRAINING MODE</span>}</h2>
          <p className="page-subtitle">Record sales and purchases instantly — inventory updates in real-time</p>
        </div>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div className={`toast toast-${toast.type}`}>
          {toast.type === 'success' ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
          {toast.message}
        </div>
      )}

      <div className="pos-grid">
        {/* Scanner Panel */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title"><Search size={18} /> Scan or Search</h3>
          </div>
          <div className="card-body">
            <div className="form-group">
              <div className="input-icon-wrapper">
                <Search size={16} className="input-icon" />
                <input
                  type="text"
                  className="form-input input-with-icon input-lg"
                  placeholder="Scan barcode or type product name..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  autoFocus
                />
              </div>
            </div>

            {selectedProduct ? (
              <div className="selected-product-card animate-fade-in">
                <div className="product-info-header">
                  <div>
                    <h3 style={{ fontSize: '1.25rem', marginBottom: '2px' }}>{selectedProduct.name}</h3>
                    <span className="badge badge-muted">{selectedProduct.barcode_value}</span>
                    <span className="badge badge-muted" style={{ marginLeft: '6px' }}>{selectedProduct.category}</span>
                  </div>
                  <div className={`stock-indicator ${selectedProduct.stock_qty < 5 ? 'stock-low' : 'stock-ok'}`}>
                    {selectedProduct.stock_qty} in stock
                  </div>
                </div>

                <div className="price-row">
                  <div className="price-tag">
                    <span className="price-label">Sell</span>
                    <span className="price-value">₹{selectedProduct.price.toFixed(2)}</span>
                  </div>
                  <div className="price-tag price-tag-muted">
                    <span className="price-label">Cost</span>
                    <span className="price-value">₹{selectedProduct.cost_price.toFixed(2)}</span>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Quantity</label>
                  <input
                    type="number"
                    className="form-input"
                    value={quantity}
                    onChange={e => setQuantity(Number(e.target.value))}
                    min="1"
                  />
                </div>

                <div className="form-group" style={{ marginBottom: '16px' }}>
                  <label className="form-label">Payment Mode</label>
                  <select 
                    className="form-input" 
                    value={paymentMode} 
                    onChange={(e) => setPaymentMode(e.target.value)}
                  >
                    <option value="cash">Cash</option>
                    <option value="upi">UPI</option>
                    <option value="card">Card</option>
                  </select>
                </div>

                <div className="pos-actions" style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
                  <button
                    className="btn btn-success btn-block"
                    onClick={() => handleTransaction('sale')}
                    disabled={loading}
                  >
                    <ArrowDownToLine size={18} /> Sell — ₹{(selectedProduct.price * quantity).toFixed(2)}
                  </button>
                  <button
                    className="btn btn-secondary btn-block"
                    onClick={() => handleTransaction('purchase')}
                    disabled={loading}
                  >
                    <ArrowUpFromLine size={18} /> Receive Stock
                  </button>
                </div>
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-state-icon">
                  <ShoppingBag size={48} />
                </div>
                <p>Scan a barcode or search by name to begin a transaction</p>
              </div>
            )}
          </div>
        </div>

        {/* Inventory Panel */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title"><Package size={18} /> Live Inventory</h3>
            <span className="badge badge-accent">{products.length} items</span>
          </div>
          <div className="card-body inventory-list">
            {products.length === 0 ? (
              <div className="empty-state">
                <p>No products found. Add some products first!</p>
              </div>
            ) : (
              products.map(p => (
                <div
                  key={p.id}
                  className={`inventory-item ${selectedProduct?.id === p.id ? 'inventory-item-active' : ''}`}
                  onClick={() => { setSelectedProduct(p); setSearchTerm(p.barcode_value); }}
                >
                  <div className="inventory-item-info">
                    <div className="inventory-item-name">{p.name}</div>
                    <div className="inventory-item-barcode">{p.barcode_value}</div>
                  </div>
                  <div className="inventory-item-stats">
                    <div className="inventory-item-price">₹{p.price.toFixed(2)}</div>
                    <div className={`inventory-item-stock ${p.stock_qty < 5 ? 'stock-low' : 'stock-ok'}`}>
                      {p.stock_qty} in stock
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
