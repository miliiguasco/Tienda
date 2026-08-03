import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { decodeJwt, isJwtExpired } from '../../shared/utils/jwt';
import {
  clearCustomerTokens,
  getCustomerAccessToken,
  getCustomerRefreshToken,
  setCustomerAccessToken,
  setCustomerRefreshToken,
} from '../../shared/utils/customerStorage';

const CustomerAuthContext = createContext(null);

function buildState(accessToken, profile = null) {
  const payload = decodeJwt(accessToken);
  return {
    accessToken,
    payload,
    customerId: payload?.customer_id ?? null,
    profile,
  };
}

export function CustomerAuthProvider({ children }) {
  const [auth, setAuth] = useState(() => {
    const token = getCustomerAccessToken();
    if (!token || isJwtExpired(token)) {
      if (token) clearCustomerTokens();
      return null;
    }
    return buildState(token);
  });

  const login = useCallback(({ access, refresh, customer }) => {
    setCustomerAccessToken(access);
    if (refresh) setCustomerRefreshToken(refresh);
    setAuth(buildState(access, customer ?? null));
  }, []);

  const logout = useCallback(() => {
    clearCustomerTokens();
    setAuth(null);
  }, []);

  const setProfile = useCallback((profile) => {
    setAuth((prev) => (prev ? { ...prev, profile } : prev));
  }, []);

  const isAuthenticated =
    !!auth?.accessToken && !isJwtExpired(auth.accessToken);

  const value = useMemo(
    () => ({
      isAuthenticated,
      customer: auth?.profile ?? null,
      customerId: auth?.customerId ?? null,
      login,
      logout,
      setProfile,
      refreshToken: getCustomerRefreshToken(),
    }),
    [auth, isAuthenticated, login, logout, setProfile],
  );

  return (
    <CustomerAuthContext.Provider value={value}>{children}</CustomerAuthContext.Provider>
  );
}

export function useCustomerAuth() {
  const ctx = useContext(CustomerAuthContext);
  if (!ctx) {
    throw new Error('useCustomerAuth debe usarse dentro de CustomerAuthProvider');
  }
  return ctx;
}
