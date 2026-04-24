import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  signInWithPopup
} from 'firebase/auth';
import { doc, getDoc, setDoc, collection, getDocs, updateDoc, deleteDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from '../lib/firebase';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]); // List of all users for admin dashboard
  const [logs, setLogs] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [isMaintenance, setIsMaintenance] = useState(false);

  // Sync auth state with Firebase
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      // Check for global maintenance/stop status
      try {
        const sysDoc = await getDoc(doc(db, 'system', 'config'));
        if (sysDoc.exists() && sysDoc.data().stopAccess) {
          setIsMaintenance(true);
        } else {
          setIsMaintenance(false);
        }
      } catch (e) { console.error("Config check failed", e); }

      if (firebaseUser) {
        try {
          const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
          if (userDoc.exists()) {
            let data = userDoc.data();

            // Handle deactivation
            if (data.status === 'Deactivated' && firebaseUser.email !== 'subham@gmail.com') {
              await signOut(auth);
              setUser(null);
              setLoading(false);
              return alert("Your account has been deactivated. Contact Master.");
            }

            const userData = { ...firebaseUser, ...data, uid: firebaseUser.uid };
            setUser(userData);
            fetchUsers();
          } else {
            // New User Setup (Manual signup through AuthForm)
            const emailLower = firebaseUser.email.toLowerCase();
            const isMaster = emailLower === 'subham@gmail.com'; // Keep master only for new setup if desired, or remove entirely. Actually, let's keep it for FIRST setup only.

            const defaultProfile = {
              name: firebaseUser.displayName || firebaseUser.email.split('@')[0],
              email: firebaseUser.email,
              role: isMaster ? 'master' : 'citizen',
              avatar: (firebaseUser.displayName?.[0] || firebaseUser.email[0]).toUpperCase(),
              status: 'Active',
              state: 'Haryana',
              district: 'Gurgaon',
              createdAt: new Date().toISOString()
            };
            await setDoc(doc(db, 'users', firebaseUser.uid), defaultProfile);
            setUser({ ...firebaseUser, ...defaultProfile, uid: firebaseUser.uid });
          }
        } catch (error) {
          console.error("Auth context initialization error:", error);
          setUser(firebaseUser);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const fetchUsers = useCallback(async () => {
    try {
      const querySnapshot = await getDocs(collection(db, 'users'));
      const fetchedUsers = [];
      querySnapshot.forEach((doc) => {
        fetchedUsers.push({ id: doc.id, uid: doc.id, ...doc.data() });
      });
      setUsers(fetchedUsers);
      return fetchedUsers;
    } catch (error) {
      console.error("Error fetching users:", error);
      return [];
    }
  }, []);

  const fetchLogs = useCallback(async () => {
    try {
      const qs = await getDocs(collection(db, 'activity_logs'));
      const items = qs.docs.map(d => ({ id: d.id, ...d.data() }));
      setLogs(items.sort((a, b) => new Date(b.date) - new Date(a.date)));
    } catch (e) { console.error(e); }
  }, []);

  const fetchNotifications = useCallback(async () => {
    try {
      const qs = await getDocs(collection(db, 'notifications'));
      const items = qs.docs.map(d => ({ id: d.id, ...d.data() }));
      setNotifications(items.sort((a, b) => new Date(b.date) - new Date(a.date)));
    } catch (e) { console.error(e); }
  }, []);

  const createNotification = useCallback(async (notif) => {
    try {
      await setDoc(doc(collection(db, 'notifications')), {
        ...notif,
        date: new Date().toISOString(),
        status: 'unread'
      });
      fetchNotifications();
    } catch (e) { console.error(e); }
  }, [fetchNotifications]);

  const deleteNotification = useCallback(async (id) => {
    try {
      await deleteDoc(doc(db, 'notifications', id));
      fetchNotifications();
    } catch (e) { console.error(e); }
  }, [fetchNotifications]);

  const addActivityLog = useCallback(async (category, message, userEmail = '--') => {
    try {
      const log = {
        date: new Date().toISOString(),
        category,
        message,
        user: userEmail
      };
      await setDoc(doc(collection(db, 'activity_logs')), log);
      fetchLogs();
    } catch (error) {
      console.error("Error adding log:", error);
    }
  }, [fetchLogs]);

  const requestPasswordChange = useCallback(async (msg) => {
    if (!user) return;
    await createNotification({
      type: 'password_reset',
      title: 'Password Reset Request',
      message: `${user.name} (${user.email}) requested a password change.`,
      userName: user.name,
      userEmail: user.email,
      uid: user.uid
    });
    addActivityLog('Account', `Password reset request submitted by ${user.name}.`, user.email);
  }, [user, createNotification, addActivityLog]);

  const login = useCallback(async ({ email, password }) => {
    try {
      await signInWithEmailAndPassword(auth, email, password);
      addActivityLog('Account', 'User logged in successfully.', email);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }, [addActivityLog]);

  const googleSignIn = useCallback(async () => {
    try {
      const res = await signInWithPopup(auth, googleProvider);
      addActivityLog('Account', 'Google Sign-in accessed.', res.user.email);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }, [addActivityLog]);

  const logout = useCallback(async () => {
    try {
      const email = user?.email || '--';
      await signOut(auth);
      addActivityLog('Account', 'User logged out.', email);
    } catch (error) {
      console.error("Logout error:", error);
    }
  }, [user, addActivityLog]);

  const getAllUsers = useCallback(() => users, [users]);

  const updateUser = useCallback(async (id, updates, category = 'Management') => {
    try {
      await updateDoc(doc(db, 'users', id), updates);
      const detail = Object.keys(updates).join(', ');
      addActivityLog(category, `Member ${id} updated: ${detail}`, user?.email);
      fetchUsers();
    } catch (error) {
      console.error("Error updating user:", error);
    }
  }, [fetchUsers, user, addActivityLog]);

  const deleteUser = useCallback(async (id) => {
    try {
      await deleteDoc(doc(db, 'users', id));
      addActivityLog('Danger', `Member ${id} purged from system.`, user?.email);
      fetchUsers();
    } catch (error) {
      console.error("Error deleting user:", error);
    }
  }, [fetchUsers, user, addActivityLog]);

  const updateComplaintStatus = useCallback(async (id, status) => {
    try {
      await updateDoc(doc(db, 'complaints', id), { status });
      addActivityLog('Work', `Case #${id.slice(-6).toUpperCase()} status set to ${status.toUpperCase()}.`, user?.email);
    } catch (error) {
      console.error("Error updating complaint status:", error);
    }
  }, [user, addActivityLog]);

  const signup = useCallback(async (userData) => {
    // Determine if this is a Master Admin adding a member or a self-signup
    // If someone is ALREADY logged in as master, it's an admin action
    const isAdminAction = user?.role === 'master';

    let tempApp;
    try {
      const { email, password, name, phone, state, district, role, permissions, ...rest } = userData;
      if (!email || !email.includes('@')) throw new Error("A valid government or personal email is required.");

      const emailLower = email.trim().toLowerCase();
      const isMaster = emailLower === 'subham@gmail.com';

      let uid;

      if (isAdminAction) {
        // CASE: Master admin creating another member - Use secondary app to prevent displace
        const { initializeApp, deleteApp } = await import('firebase/app');
        const { getAuth, createUserWithEmailAndPassword, setPersistence, inMemoryPersistence } = await import('firebase/auth');
        const { firebaseConfig } = await import('../lib/firebase');

        tempApp = initializeApp(firebaseConfig, "TempApp_" + Date.now());
        const tempAuth = getAuth(tempApp);
        await setPersistence(tempAuth, inMemoryPersistence);

        const res = await createUserWithEmailAndPassword(tempAuth, email, password);
        uid = res.user.uid;
      } else {
        // CASE: Normal user signup - Use main auth instance (they will be logged in automatically)
        const res = await createUserWithEmailAndPassword(auth, email, password);
        uid = res.user.uid;
      }

      const profile = {
        name,
        email: emailLower,
        phone: phone || '',
        state: state || 'Haryana',
        district: district || 'Gurgaon',
        role: isMaster ? 'master' : (role || 'citizen'),
        permissions: permissions || {},
        avatar: (name?.[0] || email[0]).toUpperCase(),
        status: 'Active',
        createdAt: new Date().toISOString(),
        ...rest
      };

      await setDoc(doc(db, 'users', uid), profile);

      if (isAdminAction) {
        addActivityLog('Account', `New member ${name} (${role}) registered via Master admin.`, emailLower);
        await fetchUsers();
        const { deleteApp } = await import('firebase/app');
        await deleteApp(tempApp);
      } else {
        addActivityLog('Account', `New user account ${name} created.`, emailLower);
      }

      return { success: true, uid };
    } catch (error) {
      if (tempApp) {
        const { deleteApp } = await import('firebase/app');
        await deleteApp(tempApp);
      }
      return { success: false, error: error.message };
    }
  }, [user, addActivityLog, fetchUsers]);

  const toggleStopAccess = async (status) => {
    await setDoc(doc(db, 'system', 'config'), { stopAccess: status }, { merge: true });
    setIsMaintenance(status);
    addActivityLog('System', `Global Access Sync ${status ? 'STOPPED' : 'STARTED'} by Master.`, user?.email);
  };

  const value = {
    user,
    users,
    logs,
    notifications,
    loading,
    isMaintenance,
    toggleStopAccess,
    login,
    logout,
    signup,
    googleSignIn,
    addActivityLog,
    getAllUsers,
    updateUser,
    deleteUser,
    fetchUsers,
    fetchLogs,
    fetchNotifications,
    createNotification,
    deleteNotification,
    requestPasswordChange
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
