import React, { createContext, useContext, useEffect, useState } from 'react';
import { auth, db } from '../firebase';
import { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, collection, getDocs, query, limit } from 'firebase/firestore';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);

  async function fetchUserData(user) {
    if (!user) {
      setUserData(null);
      return null;
    }
    try {
      // 1. Check if user is an employee
      const empDoc = await getDoc(doc(db, 'employees', user.uid));
      if (empDoc.exists()) {
        const data = { id: empDoc.id, ...empDoc.data() };
        setUserData(data);
        return data;
      }

      // 2. Not found in employees. Are they the first user ever?
      const q = query(collection(db, 'employees'), limit(1));
      const empSnap = await getDocs(q);
      
      if (empSnap.empty) {
        // First user ever — auto-create as owner
        const defaultData = {
          name: user.email.split('@')[0],
          login_email: user.email,
          role: 'owner',
          shop_id: null,
          training_mode: false
        };
        await setDoc(doc(db, 'employees', user.uid), defaultData);
        const data = { id: user.uid, ...defaultData };
        setUserData(data);
        return data;
      } else {
        // User exists in auth but no firestore profile (might be midway through customer signup)
        // We will just return null and wait for the signup function to create the doc and refresh
        setUserData(null);
        return null;
      }
    } catch (error) {
      console.error("Error fetching user data:", error);
      return null;
    }
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      await fetchUserData(user);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const login = (email, password) => signInWithEmailAndPassword(auth, email, password);
  const logout = () => signOut(auth);

  const refreshUserData = () => {
    if (currentUser) return fetchUserData(currentUser);
  };

  const toggleTrainingMode = async () => {
    if (!userData || !currentUser) return;
    const newMode = !userData.training_mode;
    try {
      await updateDoc(doc(db, 'employees', currentUser.uid), { training_mode: newMode });
      setUserData({ ...userData, training_mode: newMode });
    } catch (err) {
      console.error("Failed to toggle training mode", err);
    }
  };

  const isTraining = userData?.training_mode || false;
  
  const collections = {
    products: isTraining ? 'training_products' : 'products',
    transactions: isTraining ? 'training_transactions' : 'transactions',
    deliveries: isTraining ? 'training_deliveries' : 'deliveries'
  };

  const value = {
    currentUser,
    userData,
    login,
    logout,
    refreshUserData,
    toggleTrainingMode,
    isTrainingMode: isTraining,
    collections,
    isOwner: userData?.role === 'owner',
    isManager: userData?.role === 'manager',
    isEmployee: userData?.role === 'employee' || userData?.role === 'staff',
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
