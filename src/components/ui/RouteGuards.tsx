import { Navigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useStore } from '../../context/StoreContext';

/**
 * Requires an authenticated customer session for checkout, order history, and addresses.
 * Note: Frontend guard is UX only; production enforcement relies on Supabase Auth & RLS.
 */
export function RequireCustomer({ children }: { children: ReactNode }) {
  const { customerSession } = useStore();
  const location = useLocation();

  if (!customerSession || customerSession.role !== 'customer') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <>{children}</>;
}

/**
 * Strictly separates /admin routes from customer sessions.
 * A logged-in customer CANNOT enter /admin.
 * Note: Production security is enforced server-side via Supabase RLS and admin RPC guards.
 */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const { adminSession } = useStore();
  const location = useLocation();

  if (!adminSession || adminSession.role !== 'admin') {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }
  return <>{children}</>;
}
