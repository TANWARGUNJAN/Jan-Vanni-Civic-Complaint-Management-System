import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [isMaintenance, setIsMaintenance] = useState(false);
  const [logs, setLogs] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [activeUserData, setActiveUserData] = useState({ count: 0, users: [] });

  // 100% Private Authentication (No Firebase)
  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('janvanniToken');
      if (token) {
        try {
          const res = await fetch(`${API_URL}/auth/me`, {
            headers: { 'Authorization': token }
          });
          const data = await res.json();
          if (data.success) {
            setUser(data.user);
            fetchUsers();
          } else {
            localStorage.removeItem('janvanniToken');
          }
        } catch (err) {
          console.error("Auth check failed:", err);
        }
      }
      setLoading(false);
    };
    checkAuth();
  }, []);

  // Heartbeat: send presence signal every 30 seconds when logged in
  useEffect(() => {
    if (!user) return;
    const sendHeartbeat = () => {
      const token = localStorage.getItem('janvanniToken');
      if (token) {
        fetch(`${API_URL}/heartbeat`, {
          method: 'POST',
          headers: { 'Authorization': token }
        }).catch(() => {});
      }
    };
    sendHeartbeat(); // send immediately on login
    const interval = setInterval(sendHeartbeat, 30000);
    return () => clearInterval(interval);
  }, [user]);

  const fetchUsers = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/users`);
      const data = await res.json();
      if (Array.isArray(data)) {
        setUsers(data);
      } else {
        setUsers([]);
      }
      return data;
    } catch (error) {
      console.error("Error fetching users:", error);
      return [];
    }
  }, []);

  const login = useCallback(async ({ email, password }) => {
    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (data.success) {
        localStorage.setItem('janvanniToken', data.token);
        setUser(data.user);
        return { success: true };
      }
      return { success: false, error: data.error };
    } catch (error) {
      return { success: false, error: "Server connection failed" };
    }
  }, []);

  // Google OAuth login (citizens only)
  const googleLogin = useCallback(async (credential) => {
    try {
      const res = await fetch(`${API_URL}/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential }),
      });
      const data = await res.json();
      if (data.success) {
        localStorage.setItem('janvanniToken', data.token);
        setUser(data.user);
        return { success: true, isNewUser: data.isNewUser };
      }
      return { success: false, error: data.error };
    } catch (error) {
      return { success: false, error: 'Google sign-in failed. Check your connection.' };
    }
  }, []);

  const signup = useCallback(async (userData, isMasterCreating = false) => {
    try {
      const res = await fetch(`${API_URL}/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData),
      });
      const data = await res.json();
      if (data.success) {
        // isMasterCreating flag passed explicitly from caller to avoid stale closure
        if (!isMasterCreating) {
          localStorage.setItem('janvanniToken', data.token);
          setUser(data.user);
        } else {
          fetchUsers();
        }
        return { success: true, user: data.user, uid: data.user._id };
      }
      return { success: false, error: data.error };
    } catch (error) {
      return { success: false, error: "Signup connection failed" };
    }
  }, [fetchUsers]);

  const logout = useCallback(() => {
    localStorage.removeItem('janvanniToken');
    setUser(null);
  }, []);

  // Maintenance toggle (local state only — extend to backend if needed)
  const toggleStopAccess = (status) => {
    setIsMaintenance(status);
  };

  // Update user via backend
  const updateUser = useCallback(async (id, updates) => {
    try {
      const res = await fetch(`${API_URL}/users/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      const data = await res.json();
      if (data.success) {
        fetchUsers();
        return { success: true };
      }
      return { success: false, error: data.error };
    } catch (error) {
      return { success: false, error: "Update failed" };
    }
  }, [fetchUsers]);

  // getAllUsers returns the current users array (used by MasterPages)
  const getAllUsers = useCallback(() => Array.isArray(users) ? users : [], [users]);

  // Delete a user by Mongo _id
  const deleteUser = useCallback(async (id) => {
    try {
      const res = await fetch(`${API_URL}/users/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) fetchUsers();
      return data;
    } catch (error) {
      console.error("Delete user failed:", error);
      return { success: false };
    }
  }, [fetchUsers]);

  // Fetch admin audit logs
  const fetchLogs = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/logs`);
      const data = await res.json();
      if (Array.isArray(data)) setLogs(data);
    } catch (error) {
      console.error("Error fetching logs:", error);
    }
  }, []);

  // Fetch active users from presence system
  const fetchActiveUsers = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/active-users`);
      const data = await res.json();
      setActiveUserData(data);
    } catch (error) {
      console.error("Error fetching active users:", error);
    }
  }, []);

  // Fetch system notifications
  const fetchNotifications = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/notifications`);
      const data = await res.json();
      if (Array.isArray(data)) setNotifications(data);
    } catch (error) {
      console.error("Error fetching notifications:", error);
    }
  }, []);

  // Delete a notification by id
  const deleteNotification = useCallback(async (id) => {
    try {
      await fetch(`${API_URL}/notifications/${id}`, { method: 'DELETE' });
      setNotifications(prev => prev.filter(n => (n._id || n.id) !== id));
    } catch (error) {
      console.error("Error deleting notification:", error);
    }
  }, []);

  // Mark all notifications as read (local state update)
  const markAllNotificationsRead = useCallback(async () => {
    try {
      await fetch(`${API_URL}/notifications/mark-all-read`, { method: 'PATCH' });
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    } catch (error) {
      console.error("Error marking notifications read:", error);
    }
  }, []);

  const value = {
    user,
    users,
    loading,
    isMaintenance,
    toggleStopAccess,
    login,
    googleLogin,
    logout,
    signup,
    updateUser,
    fetchUsers,
    getAllUsers,
    deleteUser,
    logs,
    fetchLogs,
    notifications,
    fetchNotifications,
    deleteNotification,
    markAllNotificationsRead,
    activeUserData,
    fetchActiveUsers,
    requestPasswordChange: () => alert("Contact System Admin to reset your private password."),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
