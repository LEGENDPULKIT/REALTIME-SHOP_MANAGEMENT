import React, { createContext, useContext, useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from './AuthContext';

const ShopContext = createContext();

export const useShop = () => useContext(ShopContext);

export const ShopProvider = ({ children }) => {
  const { userData, isOwner } = useAuth();
  const [shops, setShops] = useState([]);
  const [activeShopId, setActiveShopId] = useState(null);
  const [loading, setLoading] = useState(true);

  // Listen to all shops
  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'shops'), (snapshot) => {
      const data = [];
      snapshot.forEach(doc => data.push({ id: doc.id, ...doc.data() }));
      setShops(data);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  // Set active shop based on role
  useEffect(() => {
    if (!userData) return;

    if (isOwner) {
      // Owner defaults to "all" or first shop, can switch
      if (!activeShopId && shops.length > 0) {
        setActiveShopId('ALL'); // Special value: owner sees all branches
      }
    } else {
      // Manager/Staff are locked to their assigned shop
      setActiveShopId(userData.shop_id || null);
    }
  }, [userData, shops, isOwner]);

  const switchShop = (shopId) => {
    if (isOwner) {
      setActiveShopId(shopId);
    }
  };

  const addShop = async (name, location, address) => {
    const ref = await addDoc(collection(db, 'shops'), {
      name,
      location,
      address: address || '',
      created_at: serverTimestamp()
    });
    return ref.id;
  };

  const activeShop = shops.find(s => s.id === activeShopId) || null;

  const value = {
    shops,
    activeShopId,
    activeShop,
    switchShop,
    addShop,
    loading,
    isAllBranches: activeShopId === 'ALL',
  };

  return (
    <ShopContext.Provider value={value}>
      {children}
    </ShopContext.Provider>
  );
};
