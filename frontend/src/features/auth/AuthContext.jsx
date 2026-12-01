import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useUser, useAuth as useClerkAuth, useClerk, Show } from '@clerk/react';
import api, { setTokenGetter } from '../../services/api';
import { isNativeApk } from '../../utils/nativePlatform';

const AuthContext = createContext(null);

const NATIVE_TOKEN_KEY = 'baxthi_native_token';
const NATIVE_USER_KEY = 'baxthi_native_user';

export const SignedIn = ({ children }) => {
  if (isNativeApk()) {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const { isAuthenticated } = useAuth();
    return isAuthenticated ? <>{children}</> : null;
  }
  return <Show when="signed-in">{children}</Show>;
};

export const SignedOut = ({ children }) => {
  if (isNativeApk()) {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const { isAuthenticated } = useAuth();
    return !isAuthenticated ? <>{children}</> : null;
  }
  return <Show when="signed-out">{children}</Show>;
};

/**
 * Native APK Auth Provider (100% Clerk-free, uses WhatsApp OTP JWT)
 */
const NativeAuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => {
    try {
      return localStorage.getItem(NATIVE_TOKEN_KEY) || null;
    } catch (_) {
      return null;
    }
  });
  const [mongoUser, setMongoUser] = useState(() => {
    try {
      const raw = localStorage.getItem(NATIVE_USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  });
  const [loading, setLoading] = useState(!!token);
  const [error, setError] = useState(null);

  useEffect(() => {
    setTokenGetter(async () => {
      try {
        return localStorage.getItem(NATIVE_TOKEN_KEY);
      } catch (_) {
        return token;
      }
    });
  }, [token]);

  const refreshCurrentUser = useCallback(async () => {
    const activeToken = localStorage.getItem(NATIVE_TOKEN_KEY);
    if (!activeToken) {
      setMongoUser(null);
      setLoading(false);
      return null;
    }
    try {
      const res = await api.get('/auth/me');
      if (res.data?.success && res.data.data?.user) {
        const u = res.data.data.user;
        setMongoUser(u);
        localStorage.setItem(NATIVE_USER_KEY, JSON.stringify(u));
        setError(null);
        return u;
      }
      return null;
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem(NATIVE_TOKEN_KEY);
        localStorage.removeItem(NATIVE_USER_KEY);
        setToken(null);
        setMongoUser(null);
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      refreshCurrentUser();
    } else {
      setLoading(false);
    }
  }, [token, refreshCurrentUser]);

  const loginWithNativeAuth = useCallback((newToken, userData) => {
    try {
      localStorage.setItem(NATIVE_TOKEN_KEY, newToken);
      localStorage.setItem(NATIVE_USER_KEY, JSON.stringify(userData));
    } catch (_) {}
    setToken(newToken);
    setMongoUser(userData);
    setError(null);
    setLoading(false);
  }, []);

  const logout = useCallback(async () => {
    try {
      localStorage.removeItem(NATIVE_TOKEN_KEY);
      localStorage.removeItem(NATIVE_USER_KEY);
    } catch (_) {}
    setToken(null);
    setMongoUser(null);
    setError(null);
  }, []);

  const userEmail = (mongoUser?.email || '').toLowerCase().trim();
  const isDesignatedSuperAdmin = userEmail === 'abdikrimmireahmd@gmail.com';
  const user = mongoUser
    ? {
        id: mongoUser.id || mongoUser._id,
        name: mongoUser.name || 'باحث أكاديمي',
        email: mongoUser.email || '',
        role: mongoUser.role || (isDesignatedSuperAdmin ? 'super_admin' : 'user'),
        phone: mongoUser.phone || '',
        whatsappVerified: !!mongoUser.whatsappVerified,
        onboardedAt: mongoUser.onboardedAt || null,
        createdAt: mongoUser.createdAt
      }
    : null;

  const isAuthenticated = !!token && !!user;
  const isAdmin = !!user && (user.role === 'admin' || user.role === 'super_admin' || isDesignatedSuperAdmin);
  const isSuperAdmin = !!user && (user.role === 'super_admin' || isDesignatedSuperAdmin);

  const value = {
    user,
    mongoUser,
    clerkUser: null,
    loading,
    syncLoading: loading,
    error,
    isAuthenticated,
    isAdmin,
    isSuperAdmin,
    getToken: async () => localStorage.getItem(NATIVE_TOKEN_KEY),
    loginWithNativeAuth,
    logout,
    openSignIn: () => { window.location.href = '/login'; },
    openSignUp: () => { window.location.href = '/login'; },
    refreshCurrentUser
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

/**
 * Web Clerk Auth Provider
 */
const ClerkAuthProvider = ({ children }) => {
  const { isLoaded: isClerkLoaded, isSignedIn, user: clerkUser } = useUser();
  const { getToken, signOut } = useClerkAuth();
  const { openSignIn, openSignUp } = useClerk();

  const [mongoUser, setMongoUser] = useState(null);
  const [syncLoading, setSyncLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    setTokenGetter(getToken);
  }, [getToken]);

  const refreshCurrentUser = useCallback(async () => {
    if (!isSignedIn) {
      setMongoUser(null);
      return null;
    }

    try {
      setSyncLoading(true);
      const res = await api.get('/auth/me');
      if (res.data?.success && res.data.data?.user) {
        setMongoUser(res.data.data.user);
        setError(null);
        return res.data.data.user;
      }
      return null;
    } catch (err) {
      console.warn('Backend user profile sync notice:', err.message);
      return null;
    } finally {
      setSyncLoading(false);
    }
  }, [isSignedIn]);

  useEffect(() => {
    if (isClerkLoaded) {
      if (isSignedIn) {
        refreshCurrentUser();
      } else {
        setMongoUser(null);
      }
    }
  }, [isClerkLoaded, isSignedIn, refreshCurrentUser]);

  const userEmail = (mongoUser?.email || clerkUser?.primaryEmailAddress?.emailAddress || '').toLowerCase().trim();
  const isDesignatedSuperAdmin = userEmail === 'abdikrimmireahmd@gmail.com';
  const user = isSignedIn
    ? {
        id: mongoUser?.id || mongoUser?._id || clerkUser?.id,
        clerkId: clerkUser?.id,
        name: mongoUser?.name || clerkUser?.fullName || clerkUser?.firstName || 'باحث أكاديمي',
        email: mongoUser?.email || clerkUser?.primaryEmailAddress?.emailAddress || '',
        role: mongoUser?.role || clerkUser?.publicMetadata?.role || (isDesignatedSuperAdmin ? 'super_admin' : 'user'),
        phone: mongoUser?.phone || '',
        whatsappVerified: !!mongoUser?.whatsappVerified,
        onboardedAt: mongoUser?.onboardedAt || null,
        imageUrl: clerkUser?.imageUrl,
        createdAt: mongoUser?.createdAt || clerkUser?.createdAt
      }
    : null;

  const isAuthenticated = !!isSignedIn;
  const isAdmin = !!user && (user.role === 'admin' || user.role === 'super_admin' || isDesignatedSuperAdmin);
  const isSuperAdmin = !!user && (user.role === 'super_admin' || isDesignatedSuperAdmin);

  const logout = async () => {
    try {
      if (isSignedIn) {
        await signOut();
      }
    } catch (err) {
      console.error('Sign out error:', err);
    } finally {
      setMongoUser(null);
      setError(null);
    }
  };

  const value = {
    user,
    mongoUser,
    clerkUser,
    loading: !isClerkLoaded,
    syncLoading,
    error,
    isAuthenticated,
    isAdmin,
    isSuperAdmin,
    getToken,
    logout,
    openSignIn,
    openSignUp,
    refreshCurrentUser
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const AuthProvider = ({ children }) => {
  if (isNativeApk()) {
    return <NativeAuthProvider>{children}</NativeAuthProvider>;
  }
  return <ClerkAuthProvider>{children}</ClerkAuthProvider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
