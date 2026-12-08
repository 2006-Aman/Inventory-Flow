import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getMeApi, loginApi, registerApi, updatePasswordApi, updateUserApi } from '../api/authApi.js';

const USER_KEY = 'inventory_current_user';
const TOKEN_KEY = 'inventoryiq_token';

const AuthContext = createContext(null);

function normalizeUser(rawUser, extra = {}) {
  if (!rawUser) return null;
  const firstName =
    rawUser.firstName ||
    extra.firstName ||
    rawUser.name?.split(' ')[0] ||
    rawUser.email?.split('@')[0] ||
    'User';
  const lastName =
    rawUser.lastName ||
    extra.lastName ||
    rawUser.name?.split(' ').slice(1).join(' ') ||
    '';

  return {
    ...extra,
    ...rawUser,
    id: rawUser.id || rawUser._id,
    firstName,
    lastName,
    name: rawUser.name || `${firstName} ${lastName}`.trim(),
    organization: rawUser.organization || extra.organization || 'InventoryIQ Systems',
    avatar: rawUser.avatar || (firstName[0] || 'U').toUpperCase()
  };
}

function readStoredSession() {
  try {
    const rawUser = sessionStorage.getItem(USER_KEY);
    const token = sessionStorage.getItem(TOKEN_KEY);
    return {
      user: rawUser ? JSON.parse(rawUser) : null,
      token: token || null
    };
  } catch {
    return { user: null, token: null };
  }
}

function persistSession(userObj, token) {
  if (token) {
    sessionStorage.setItem(TOKEN_KEY, token);
  }
  if (userObj) {
    sessionStorage.setItem(USER_KEY, JSON.stringify(userObj));
  }
}

function clearSession() {
  sessionStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
}

export function AuthProvider({ children }) {
  const initial = readStoredSession();
  const [user, setUser] = useState(initial.user);
  const [token, setToken] = useState(initial.token);
  const [loading, setLoading] = useState(Boolean(initial.token));

  const refreshMe = useCallback(async () => {
    const storedToken = sessionStorage.getItem(TOKEN_KEY);
    if (!storedToken) {
      setLoading(false);
      return null;
    }

    try {
      const res = await getMeApi();
      if (res?.user) {
        const currentStored = readStoredSession().user || {};
        const merged = normalizeUser(res.user, currentStored);
        persistSession(merged, storedToken);
        setUser(merged);
        return merged;
      }
      return null;
    } catch (err) {
      if (err.status === 401) {
        clearSession();
        setUser(null);
        setToken(null);
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const login = async (email, password) => {
    try {
      const data = await loginApi(email, password);
      if (data?.token && data?.user) {
        const userObj = normalizeUser(data.user);
        persistSession(userObj, data.token);
        setToken(data.token);
        setUser(userObj);
        return { success: true, user: userObj };
      }
      return { success: false, message: data?.message || 'Invalid email or password.' };
    } catch (err) {
      return {
        success: false,
        message: err.message || 'Cannot connect to server. Please ensure the backend is running.'
      };
    }
  };

  const register = async (newUserObj) => {
    try {
      const data = await registerApi(newUserObj);
      if (data?.token && data?.user) {
        const userObj = normalizeUser(data.user, {
          organization: newUserObj.organization,
          phone: newUserObj.phone
        });
        persistSession(userObj, data.token);
        setToken(data.token);
        setUser(userObj);
        return { success: true, user: userObj };
      }
      return { success: false, message: data?.message || 'Registration failed.' };
    } catch (err) {
      return {
        success: false,
        message: err.message || 'Cannot connect to server. Please ensure the backend is running.'
      };
    }
  };

  const logout = useCallback(() => {
    clearSession();
    setUser(null);
    setToken(null);
  }, []);

  const updateUser = useCallback(
    async (patch, { syncBackend = true } = {}) => {
      const current = user || {};
      let updated = normalizeUser({ ...current, ...patch });

      if (syncBackend && current.id) {
        try {
          const remote = await updateUserApi(current.id, {
            firstName: updated.firstName,
            lastName: updated.lastName,
            name: `${updated.firstName} ${updated.lastName}`.trim(),
            email: updated.email
          });
          if (remote) {
            updated = normalizeUser(remote, updated);
          }
        } catch {
          // Keep local session updates even if user update endpoint is unreachable
        }
      }

      persistSession(updated, token);
      setUser(updated);
      return updated;
    },
    [user, token]
  );

  const updatePassword = useCallback(async (currentPassword, newPassword) => {
    try {
      const data = await updatePasswordApi(currentPassword, newPassword);
      if (data?.success) {
        return { success: true, message: data.message || 'Password updated successfully!' };
      }
      return { success: false, message: data?.message || 'Password update failed.' };
    } catch (err) {
      return {
        success: false,
        message: err.message || 'Password update endpoint unavailable on this backend.'
      };
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        login,
        register,
        logout,
        updateUser,
        updatePassword,
        refreshMe
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
