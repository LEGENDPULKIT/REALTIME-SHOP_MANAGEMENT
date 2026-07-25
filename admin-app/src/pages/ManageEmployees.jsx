import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { collection, onSnapshot, doc, setDoc, deleteDoc, updateDoc } from 'firebase/firestore';
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import { Users, Plus, Shield, ShieldCheck, ShieldAlert, Trash2, CheckCircle2, UserCog } from 'lucide-react';

const ROLE_CONFIG = {
  owner: { label: 'Owner', icon: ShieldAlert, color: 'var(--accent-color)' },
  manager: { label: 'Manager', icon: ShieldCheck, color: 'var(--warning-color)' },
  staff: { label: 'Staff', icon: Shield, color: 'var(--text-secondary)' },
};

export default function ManageEmployees() {
  const { isOwner, currentUser } = useAuth();
  const { shops } = useShop();

  const [employees, setEmployees] = useState([]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('staff');
  const [shopId, setShopId] = useState('');
  const [aadhar, setAadhar] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'employees'), (snapshot) => {
      const data = [];
      snapshot.forEach(doc => data.push({ id: doc.id, ...doc.data() }));
      setEmployees(data);
    });
    return unsubscribe;
  }, []);

  if (!isOwner) {
    return (
      <div className="page-header-section animate-fade-in">
        <div className="card"><div className="card-body"><p>Only owners can manage employees.</p></div></div>
      </div>
    );
  }

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }

  async function handleAddEmployee(e) {
    e.preventDefault();
    if (!email || !password || !name) return;
    setLoading(true);

    try {
      // Use a secondary app instance so the owner doesn't get logged out
      const firebaseConfig = getApps()[0].options;
      const secondaryApp = getApps().find(app => app.name === 'Secondary') || initializeApp(firebaseConfig, 'Secondary');
      const secondaryAuth = getAuth(secondaryApp);

      // Create the user in Auth
      const userCredential = await createUserWithEmailAndPassword(secondaryAuth, email.trim(), password);
      const newUid = userCredential.user.uid;

      // Sign out of the secondary auth
      await signOut(secondaryAuth);

      // Save the profile in Firestore with the real UID
      await setDoc(doc(db, 'employees', newUid), {
        name: name.trim(),
        login_email: email.trim(),
        role,
        shop_id: shopId || null,
        aadhar_number: aadhar.trim(),
        training_mode: false
      });

      setEmail(''); setPassword(''); setName(''); setRole('staff'); setShopId(''); setAadhar('');
      showToast(`Employee "${name}" added! They can sign up with ${email}`);
    } catch (err) {
      console.error(err);
      alert('Failed to add employee: ' + err.message);
    }
    setLoading(false);
  }

  async function handleRoleChange(empId, newRole) {
    try {
      await updateDoc(doc(db, 'employees', empId), { role: newRole });
      showToast('Role updated!');
    } catch (err) {
      console.error(err);
    }
  }

  async function handleShopChange(empId, newShopId) {
    try {
      await updateDoc(doc(db, 'employees', empId), { shop_id: newShopId || null });
      showToast('Shop assignment updated!');
    } catch (err) {
      console.error(err);
    }
  }

  async function handleDelete(empId) {
    if (empId === currentUser.uid) { alert("You can't delete yourself!"); return; }
    if (!window.confirm('Remove this employee?')) return;
    try {
      await deleteDoc(doc(db, 'employees', empId));
    } catch (err) {
      console.error(err);
    }
  }

  return (
    <div className="page-header-section animate-fade-in">
      <div className="page-title-row">
        <div className="page-icon-badge" style={{ background: 'linear-gradient(135deg, #8b5cf6, #6d28d9)' }}>
          <Users size={24} />
        </div>
        <div>
          <h2 className="page-title">Manage Employees</h2>
          <p className="page-subtitle">Add staff, assign roles and branches</p>
        </div>
      </div>

      {toast && (
        <div className="toast toast-success">
          <CheckCircle2 size={18} /> {toast}
        </div>
      )}

      <div className="pos-grid">
        {/* Add Employee */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title"><Plus size={18} /> Add Employee</h3>
          </div>
          <div className="card-body">
            <form onSubmit={handleAddEmployee}>
              <div className="form-group">
                <label className="form-label">Name</label>
                <input type="text" className="form-input" placeholder="e.g. Rahul Sharma" value={name} onChange={e => setName(e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" placeholder="staff@shop.com" value={email} onChange={e => setEmail(e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label">Temporary Password</label>
                <input type="text" className="form-input" placeholder="Initial password" value={password} onChange={e => setPassword(e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label">Aadhar Number</label>
                <input type="text" className="form-input" placeholder="e.g. 1234 5678 9012" value={aadhar} onChange={e => setAadhar(e.target.value)} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Role</label>
                  <select className="form-input" value={role} onChange={e => setRole(e.target.value)}>
                    <option value="staff">Staff</option>
                    <option value="manager">Manager</option>
                    <option value="owner">Owner</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assign to Branch</label>
                  <select className="form-input" value={shopId} onChange={e => setShopId(e.target.value)}>
                    <option value="">— No branch —</option>
                    {shops.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
              </div>
              <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
                <Plus size={18} /> {loading ? 'Adding...' : 'Add Employee'}
              </button>
            </form>
          </div>
        </div>

        {/* Employee List */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title"><UserCog size={18} /> Current Team</h3>
            <span className="badge badge-accent">{employees.length} members</span>
          </div>
          <div className="card-body">
            {employees.length === 0 ? (
              <div className="empty-state"><p>No employees found.</p></div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {employees.map(emp => {
                  const roleConf = ROLE_CONFIG[emp.role] || ROLE_CONFIG.staff;
                  const RoleIcon = roleConf.icon;
                  const assignedShop = shops.find(s => s.id === emp.shop_id);
                  return (
                    <div key={emp.id} className="inventory-item" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '8px', padding: '14px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div className="sidebar-user-avatar" style={{ width: '32px', height: '32px', fontSize: '0.75rem' }}>
                            {emp.name?.charAt(0).toUpperCase() || '?'}
                          </div>
                          <div>
                            <div style={{ fontWeight: 600 }}>{emp.name || emp.login_email}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{emp.login_email}</div>
                            {emp.aadhar_number && (
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Aadhar: {emp.aadhar_number}</div>
                            )}
                          </div>
                        </div>
                        <button onClick={() => handleDelete(emp.id)} className="btn" style={{ padding: '6px', background: 'var(--danger-surface)', color: 'var(--danger-color)', borderRadius: 'var(--radius-md)' }}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                      <div className="form-row" style={{ gap: '8px' }}>
                        <select
                          className="form-input"
                          value={emp.role || 'staff'}
                          onChange={e => handleRoleChange(emp.id, e.target.value)}
                          style={{ fontSize: '0.8rem', padding: '6px 10px' }}
                        >
                          <option value="staff">Staff</option>
                          <option value="manager">Manager</option>
                          <option value="owner">Owner</option>
                        </select>
                        <select
                          className="form-input"
                          value={emp.shop_id || ''}
                          onChange={e => handleShopChange(emp.id, e.target.value)}
                          style={{ fontSize: '0.8rem', padding: '6px 10px' }}
                        >
                          <option value="">— No branch —</option>
                          {shops.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </select>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
