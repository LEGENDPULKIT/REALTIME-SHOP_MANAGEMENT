import React, { useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';

export default function BarcodeLabel({ product }) {
  const barcodeRef = useRef(null);

  useEffect(() => {
    if (barcodeRef.current && product?.barcode) {
      JsBarcode(barcodeRef.current, product.barcode, {
        format: "CODE128",
        width: 1.5,
        height: 40,
        displayValue: true,
        fontSize: 11,
        margin: 4,
        background: "#ffffff",
        lineColor: "#000000"
      });
    }
  }, [product]);

  if (!product) return null;

  return (
    <div className="print-label-container" style={{
      width: '50mm',
      height: '30mm',
      backgroundColor: 'white',
      color: 'black',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '2mm',
      boxSizing: 'border-box',
      border: '1px dashed #ccc',
      pageBreakAfter: 'always'
    }}>
      <div style={{ fontSize: '11px', fontWeight: 'bold', textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', width: '100%', fontFamily: 'sans-serif' }}>
        {product.name}
      </div>
      <svg ref={barcodeRef} style={{ width: '100%', height: 'auto', maxHeight: '18mm' }}></svg>
      <div style={{ fontSize: '13px', fontWeight: 'bold', marginTop: 'auto', fontFamily: 'sans-serif' }}>
        ₹{parseFloat(product.price).toFixed(2)}
      </div>
    </div>
  );
}
