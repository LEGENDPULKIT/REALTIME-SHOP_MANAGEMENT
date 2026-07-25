import React, { useState } from 'react';
import { db, storage } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { ref, getDownloadURL } from 'firebase/storage';
import { Printer, Save, Package, Tag, IndianRupee, Layers, CheckCircle2, AlertTriangle, Image as ImageIcon } from 'lucide-react';
import BarcodeLabel from '../components/BarcodeLabel';
import { useShop } from '../context/ShopContext';
import { useAuth } from '../context/AuthContext';

export default function AddProduct() {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [price, setPrice] = useState('');
  const [costPrice, setCostPrice] = useState('');
  const [stockQty, setStockQty] = useState('');
  const [printQty, setPrintQty] = useState(1);
  const [imageFiles, setImageFiles] = useState([]);

  const [loading, setLoading] = useState(false);
  const [savedProduct, setSavedProduct] = useState(null);
  const [success, setSuccess] = useState(false);

  const { activeShopId, isAllBranches, shops } = useShop();
  const { collections, isTrainingMode } = useAuth();
  // Owner must select a specific branch to add products to
  const shopId = isAllBranches ? null : activeShopId;

  async function handleSave(e) {
    e.preventDefault();
    if (!shopId) {
      alert('Please select a specific branch from the sidebar before adding products.');
      return;
    }
    setLoading(true);
    setSuccess(false);

    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const barcodeValue = `${shopId}-${randomSuffix}`;

    try {
      let imageUrls = [];
      if (imageFiles.length === 0) {
        if (!window.confirm("Warning: No product images selected. Are you sure you want to add this product without images?")) {
          setLoading(false);
          return;
        }
      } else {
        const IMGBB_API_KEY = import.meta.env.VITE_IMGBB_API_KEY;
        const uploadPromises = Array.from(imageFiles).slice(0, 4).map(async (file) => {
          const formData = new FormData();
          formData.append("image", file);
          const response = await fetch(`https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`, {
            method: "POST",
            body: formData
          });
          const data = await response.json();
          if (data && data.success) {
            return data.data.url;
          } else {
            throw new Error(data.error?.message || "Failed to upload image to ImgBB");
          }
        });
        imageUrls = await Promise.all(uploadPromises);
      }

      const docRef = await addDoc(collection(db, collections.products), {
        shop_id: shopId,
        name: name,
        description: description,
        category,
        price: parseFloat(price),
        cost_price: parseFloat(costPrice),
        stock_qty: parseInt(stockQty, 10),
        barcode_value: barcodeValue,
        image_urls: imageUrls,
        image_url: imageUrls[0] || null, // fallback for older components
        created_at: serverTimestamp()
      });
      setSavedProduct({ name, price, barcode: barcodeValue });
      setSuccess(true);
      setName(''); setDescription(''); setCategory(''); setPrice(''); setCostPrice(''); setStockQty(''); setImageFiles([]);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error("Error saving product: ", err);
      alert("Failed to save product: " + err.message);
    }
    setLoading(false);
  }

  function handlePrint() {
    if (!savedProduct) return;

    // Build a standalone HTML page with just the barcode labels
    const labelHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Print Labels - ${savedProduct.name}</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { background: white; }
          .label-grid {
            display: flex;
            flex-wrap: wrap;
            align-items: flex-start;
            gap: 2mm;
            padding: 2mm;
          }
          .label {
            width: 50mm;
            height: 30mm;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 2mm;
            page-break-inside: avoid;
            border: 1px dashed #ccc;
          }
          .label-name {
            font-family: sans-serif;
            font-size: 11px;
            font-weight: bold;
            text-align: center;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            width: 100%;
          }
          .label-price {
            font-family: sans-serif;
            font-size: 13px;
            font-weight: bold;
            margin-top: auto;
          }
          svg { width: 100%; height: auto; max-height: 18mm; }
          @media print {
            .label { border: none; }
          }
        </style>
        <script src="https://cdn.jsdelivr.net/npm/jsbarcode@3.11.6/dist/JsBarcode.all.min.js"><\/script>
      </head>
      <body>
        <div class="label-grid">
          ${Array.from({ length: printQty }).map((_, i) => `
            <div class="label">
              <div class="label-name">${savedProduct.name}</div>
              <svg id="barcode-${i}"></svg>
              <div class="label-price">₹${parseFloat(savedProduct.price).toFixed(2)}</div>
            </div>
          `).join('')}
        </div>
        <script>
          ${Array.from({ length: printQty }).map((_, i) => `
            JsBarcode("#barcode-${i}", "${savedProduct.barcode}", {
              format: "CODE128", width: 1.5, height: 40,
              displayValue: true, fontSize: 11, margin: 4,
              background: "#ffffff", lineColor: "#000000"
            });
          `).join('')}
          window.onload = function() { window.print(); };
        <\/script>
      </body>
      </html>
    `;

    const printWindow = window.open('', '_blank', 'width=600,height=400');
    printWindow.document.write(labelHtml);
    printWindow.document.close();
  }

  return (
    <div className="page-header-section animate-fade-in">
      <div className="page-title-row">
        <div className="page-icon-badge" style={{ background: isTrainingMode ? 'var(--warning-color)' : '' }}>
          <Package size={24} />
        </div>
        <div>
          <h2 className="page-title">Add New Product {isTrainingMode && <span className="badge badge-warning" style={{marginLeft: '8px'}}>TRAINING MODE</span>}</h2>
          <p className="page-subtitle">Register items to your inventory and generate barcode labels</p>
        </div>
      </div>

      {success && (
        <div className="toast toast-success">
          <CheckCircle2 size={18} /> Product saved successfully! Barcode generated.
        </div>
      )}

      <div className="add-product-grid">
        {/* Form Card */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title"><Tag size={18} /> Product Details</h3>
          </div>
          <div className="card-body">
            <form onSubmit={handleSave}>
              <div className="form-group">
                <label className="form-label">Product Name</label>
                <input type="text" className="form-input" placeholder="e.g. Samsung S23" value={name} onChange={e => setName(e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" rows="2" placeholder="Detailed product description..." value={description} onChange={e => setDescription(e.target.value)}></textarea>
              </div>
              <div className="form-group">
                <label className="form-label">Category</label>
                <input type="text" className="form-input" placeholder="e.g. Phone Device" value={category} onChange={e => setCategory(e.target.value)} required />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Selling Price (₹)</label>
                  <div className="input-icon-wrapper">
                    <IndianRupee size={16} className="input-icon" />
                    <input type="number" step="0.01" className="form-input input-with-icon" placeholder="0.00" value={price} onChange={e => setPrice(e.target.value)} required />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Cost Price (₹)</label>
                  <div className="input-icon-wrapper">
                    <IndianRupee size={16} className="input-icon" />
                    <input type="number" step="0.01" className="form-input input-with-icon" placeholder="0.00" value={costPrice} onChange={e => setCostPrice(e.target.value)} required />
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Initial Stock Quantity</label>
                <div className="input-icon-wrapper">
                  <Layers size={16} className="input-icon" />
                  <input type="number" className="form-input input-with-icon" placeholder="0" value={stockQty} onChange={e => setStockQty(e.target.value)} required />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label"><ImageIcon size={14} style={{display:'inline', marginBottom:'-2px'}}/> Product Images (Min 1, Max 4)</label>
                <input 
                  type="file" 
                  className="form-input" 
                  accept="image/*"
                  multiple
                  onChange={e => {
                    if (e.target.files.length > 4) {
                      alert("You can only upload a maximum of 4 images.");
                      e.target.value = "";
                      setImageFiles([]);
                    } else {
                      setImageFiles(Array.from(e.target.files));
                    }
                  }} 
                />
              </div>

              <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%', marginTop: '8px' }}> {loading ? 'Saving...' : 'Save Product & Generate Barcode'}
              </button>
            </form>
          </div>
        </div>

        {/* Label Preview Card */}
        {savedProduct && (
          <div className="card" style={{ alignSelf: 'start' }}>
            <div className="card-header">
              <h3 className="card-title"><Printer size={18} /> Label Preview</h3>
            </div>
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--spacing-lg)' }}>
              <div className="label-preview-wrapper">
                <BarcodeLabel product={savedProduct} />
              </div>

              <div className="form-group" style={{ width: '100%' }}>
                <label className="form-label">Number of Labels to Print</label>
                <input
                  type="number"
                  className="form-input"
                  value={printQty}
                  onChange={e => setPrintQty(Math.max(1, parseInt(e.target.value) || 1))}
                  min="1"
                  max="100"
                />
              </div>

              <button onClick={handlePrint} className="btn btn-primary btn-block">
                <Printer size={18} /> Print {printQty} Label{printQty > 1 ? 's' : ''}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
