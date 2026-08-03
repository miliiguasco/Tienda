import { useCallback, useMemo, useState } from 'react';
import { decodeJwt, isJwtExpired } from '../utils/jwt';
import { clearAuthTokens, getAccessToken, getRefreshToken, setAccessToken, setRefreshToken } from '../utils/storage';
import { AuthContext } from './AuthContext';

function buildAuthState(accessToken) {
  const payload = decodeJwt(accessToken);
  const shopId = payload?.shop_id ?? payload?.store_id ?? payload?.tenant_id ?? null;
  const userId = payload?.user_id ?? payload?.sub ?? null;
  return { accessToken, payload, shopId, userId };
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => {
    const token = getAccessToken();
    if (!token || isJwtExpired(token)) {
      if (token) clearAuthTokens();
      return null;
    }
    return buildAuthState(token);
  });

  const login = useCallback(({ access, refresh }) => {
    setAccessToken(access);
    if (refresh) setRefreshToken(refresh);
    setAuth(buildAuthState(access));
  }, []);

  const logout = useCallback(() => {
    clearAuthTokens();
    setAuth(null);
  }, []);

  const isAuthenticated = !!auth?.accessToken && !isJwtExpired(auth.accessToken);

  const value = useMemo(() => {
    const refreshToken = getRefreshToken();
    return {
      isAuthenticated,
      accessToken: auth?.accessToken ?? null,
      refreshToken,
      payload: auth?.payload ?? null,
      shopId: auth?.shopId ?? null,
      userId: auth?.userId ?? null,
      login,
      logout,
    };
  }, [auth, isAuthenticated, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

