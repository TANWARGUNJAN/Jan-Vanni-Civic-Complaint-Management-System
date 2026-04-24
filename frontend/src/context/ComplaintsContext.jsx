import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const ComplaintsContext = createContext();

export const useComplaints = () => useContext(ComplaintsContext);

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

export const ROLE_PERMISSIONS = {
  master: { area: 'global', assign: true, viewAll: true, update: true, remove: true },
  cm: { area: 'state', assign: true, viewAll: true, update: true, remove: false },
  dc: { area: 'district', assign: true, viewAll: true, update: true, remove: true },
  contractor: { area: 'assigned', assign: true, viewAll: false, update: true, remove: false },
  worker: { area: 'assigned', assign: false, viewAll: false, update: true, remove: false },
  citizen: { area: 'own', assign: false, viewAll: false, update: false, remove: false },
};

export const ComplaintsProvider = ({ children }) => {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  // Private Sync (Polling for changes in your own database)
  const fetchComplaints = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/complaints`);
      const data = await res.json();
      setComplaints(data);
      setLoading(false);
    } catch (err) {
      console.error("Backend fetch failed:", err);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchComplaints();
    const timer = setInterval(fetchComplaints, 10000); // Poll every 10s for private DB
    return () => clearInterval(timer);
  }, [fetchComplaints]);

  const submitComplaint = useCallback(async (data) => {
    try {
      const { imageFile, ...rest } = data;
      const formData = new FormData();
      if (imageFile) formData.append('imageFile', imageFile);
      formData.append('data', JSON.stringify(rest));

      const res = await fetch(`${API_URL}/complaints`, {
        method: 'POST',
        body: formData
      });
      const resData = await res.json();
      if (resData.success) {
        fetchComplaints();
        return { success: true, complaint: resData.complaint };
      }
      return { success: false, error: resData.error };
    } catch (error) {
      console.error("Error submitting complaint:", error);
      return { success: false, error: "Server connection failed" };
    }
  }, [fetchComplaints]);

  const updateStatus = useCallback(async (id, status, note, extra = {}) => {
    try {
      const res = await fetch(`${API_URL}/complaints/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, note, ...extra })
      });
      const data = await res.json();
      if (data.success) {
        fetchComplaints();
        return { success: true };
      }
      return { success: false, error: data.error };
    } catch (error) {
      console.error("Error updating status:", error);
      return { success: false, error: "Server update failed" };
    }
  }, [fetchComplaints]);

  const checkPermission = useCallback((user, action) => {
    if (!user) return false;
    const role = user.role || 'citizen';
    return ROLE_PERMISSIONS[role]?.[action] || false;
  }, []);

  const getVisibleComplaints = useCallback((user) => {
    if (!user) return [];
    const p = ROLE_PERMISSIONS[user.role] || {};
    
    return complaints.filter(c => {
      if (p.area === 'global') return true;
      if (p.area === 'state') return c.state === user.state;
      if (p.area === 'district') return c.state === user.state && c.district === user.district;
      if (p.area === 'assigned') {
        return c.contractorId === user._id || c.workerId === user._id;
      }
      if (p.area === 'own') return c.userId === user._id;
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

  const verifyComplaint = useCallback(async (id) => {
    return await updateStatus(id, 'verified', 'Verified by authority');
  }, [updateStatus]);

  const rejectComplaint = useCallback(async (id, note) => {
    return await updateStatus(id, 'rejected', note);
  }, [updateStatus]);

  const assignComplaint = useCallback(async (id, contractorId, contractorName) => {
    return await updateStatus(id, 'assigned', `Assigned to ${contractorName}`, { contractorId, contractorName });
  }, [updateStatus]);

  const assignWorker = useCallback(async (id, workerId, workerName) => {
    return await updateStatus(id, 'worker_assigned', `Delegated to ${workerName}`, { workerId, workerName });
  }, [updateStatus]);

  const resolveComplaint = useCallback(async (id, note = 'Problem resolved') => {
    return await updateStatus(id, 'resolved', note);
  }, [updateStatus]);

  const deleteComplaint = useCallback(async (id) => {
    try {
      const res = await fetch(`${API_URL}/complaints/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) fetchComplaints();
      return data;
    } catch (err) {
      return { success: false, error: err.message };
    }
  }, [fetchComplaints]);

  return (
    <ComplaintsContext.Provider value={{ 
      complaints, submitComplaint, updateStatus, fetchComplaints,
      verifyComplaint, rejectComplaint, assignComplaint, assignWorker, resolveComplaint, deleteComplaint,
      checkPermission, getVisibleComplaints, getStatsForUser, loading
    }}>
      {children}
    </ComplaintsContext.Provider>
  );
};
