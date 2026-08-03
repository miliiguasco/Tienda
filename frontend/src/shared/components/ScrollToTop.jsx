import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  hasPendingCatalogReturn,
  peekCatalogReturn,
  storeKeyFromPathname,
} from '../../store/utils/catalogScroll';

export function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    const storeKey = storeKeyFromPathname(pathname);
    const pendingReturn = storeKey ? peekCatalogReturn(storeKey) : null;

    if (storeKey && (hasPendingCatalogReturn(storeKey) || pendingReturn?.productId)) {
      return;
    }

    if (hash) {
      const id = hash.slice(1);
      const target = document.getElementById(id);
      if (target) {
        requestAnimationFrame(() => {
          target.scrollIntoView({ block: 'start' });
        });
      }
      return;
    }

    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [pathname, hash]);

  return null;
}
