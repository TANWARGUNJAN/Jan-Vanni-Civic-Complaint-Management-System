import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { 
  collection, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  onSnapshot, 
  query, 
  orderBy,
  serverTimestamp,
  arrayUnion
} from 'firebase/firestore';
import { 
  getStorage, 
  ref, 
  uploadBytes, 
  getDownloadURL 
} from 'firebase/storage';
import { db, storage } from '../lib/firebase';

const ComplaintsContext = createContext();

export const useComplaints = () => useContext(ComplaintsContext);

export const ROLE_PERMISSIONS = {
  master: { area: 'global', assign: true, viewAll: true, update: true, remove: true },
  cm: { area: 'global', assign: true, viewAll: true, update: true, remove: false },
  dc: { area: 'global', assign: true, viewAll: true, update: true, remove: true },
  contractor: { area: 'assigned', assign: true, viewAll: false, update: true, remove: false },
  worker: { area: 'assigned', assign: false, viewAll: false, update: true, remove: false },
  citizen: { area: 'own', assign: false, viewAll: false, update: false, remove: false },
};

export const ComplaintsProvider = ({ children }) => {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  // Real-time synchronization with Firestore
  useEffect(() => {
    const q = query(collection(db, 'complaints'), orderBy('createdAt', 'desc'));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedComplaints = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        // Convert Firestore timestamps to strings for the UI
        createdAt: doc.data().createdAt?.toDate()?.toISOString() || new Date().toISOString(),
        updatedAt: doc.data().updatedAt?.toDate()?.toISOString() || new Date().toISOString(),
      }));
      setComplaints(fetchedComplaints);
      setLoading(false);
    }, (error) => {
      console.error("Firestore error:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const submitComplaint = useCallback(async (data) => {
    try {
      const { imageFile, ...rest } = data;
      let imageUrl = null;

      // Handle image upload to Firebase Storage if exists
      if (imageFile) {
        const fileRef = ref(storage, `complaints/${Date.now()}_${imageFile.name}`);
        const snapshot = await uploadBytes(fileRef, imageFile);
        imageUrl = await getDownloadURL(snapshot.ref);
      }

      const newComplaint = {
        ...rest,
        image: imageUrl, // Store the permanent URL
        status: 'pending',
        contractorId: null,
        workerId: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        timeline: [{ 
          status: 'submitted', 
          note: 'Complaint submitted by citizen', 
          date: new Date().toISOString() 
        }],
      };
      
      const docRef = await addDoc(collection(db, 'complaints'), newComplaint);
      return { success: true, complaint: { id: docRef.id, ...newComplaint } };
    } catch (error) {
      console.error("Error submitting complaint:", error);
      return { success: false, error: error.message };
    }
  }, []);

  const updateStatus = useCallback(async (id, status, note, extra = {}) => {
    try {
      const complaintRef = doc(db, 'complaints', id);
      await updateDoc(complaintRef, {
        status,
        ...extra,
        updatedAt: serverTimestamp(),
        timeline: arrayUnion({ 
          status, 
          note, 
          date: new Date().toISOString() 
        })
      });
      return { success: true };
    } catch (error) {
      console.error("Error updating status:", error);
      return { success: false, error: error.message };
    }
  }, []);

  const deleteComplaint = useCallback(async (id) => {
    try {
      await deleteDoc(doc(db, 'complaints', id));
      return { success: true };
    } catch (error) {
      console.error("Error deleting complaint:", error);
      return { success: false, error: error.message };
    }
  }, []);

  const checkPermission = useCallback((user, action, module = 'complaints') => {
    if (!user) return false;
    if (user.role === 'master') return true;
    
    // Support legacy "action-only" checks by mapping them to module-based keys
    const MAPPING = {
      'assign': 'complaints_update',
      'remove': 'complaints_delete',
      'viewAll': 'complaints_view',
      'update': 'complaints_update'
    };
    
    const key = MAPPING[action] || `${module}_${action}`;
    
    // 1. Check granular permissions from Firestore if they exist
    if (user.permissions && user.permissions[key] !== undefined) {
      return user.permissions[key];
    }

    // 2. Fallback to hardcoded role defaults
    const role = user.role || 'citizen';
    return ROLE_PERMISSIONS[role]?.[action] || false;
  }, []);

  const getVisibleComplaints = useCallback((user) => {
    if (!user) return [];
    const p = ROLE_PERMISSIONS[user.role] || {};
    
    return complaints.filter(c => {
      if (p.area === 'global') return true;
      if (p.area === 'state') return c.state === user.state;
      if (p.area === 'district') return c.district === user.district;
      if (p.area === 'assigned') {
        return c.contractorId === user.uid || c.contractorId === user.id || 
               c.workerId === user.uid || c.workerId === user.id;
      }
      if (p.area === 'own') return c.userId === user.uid || c.userId === user.id;
      return false;
    });
  }, [complaints]);

  const getStatsForUser = useCallback((user) => {
    const visible = getVisibleComplaints(user);
    return {
      total: visible.length,
      pending: visible.filter(c => c.status === 'pending').length,
      verified: visible.filter(c => c.status === 'verified').length,
      assigned: visible.filter(c => c.status === 'assigned').length,
      workerAssigned: visible.filter(c => c.status === 'worker_assigned').length,
      inProgress: visible.filter(c => c.status === 'in_progress').length,
      resolved: visible.filter(c => c.status === 'resolved').length,
      rejected: visible.filter(c => c.status === 'rejected').length,
    };
  }, [getVisibleComplaints]);

  return (
    <ComplaintsContext.Provider value={{ 
      complaints, submitComplaint, updateStatus, deleteComplaint, 
      checkPermission, getVisibleComplaints, getStatsForUser, loading
    }}>
      {children}
    </ComplaintsContext.Provider>
  );
};
