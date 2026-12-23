import { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useLazyGetMeQuery } from '../features/auth/api.js';
import {
  setUser,
  setAuthLoading,
  logout,
} from '../features/auth/authSlice.js';

/**
 * On app boot, if a token exists, validate it by calling `/auth/me`.
 * If invalid → force logout.
 */
export function useBootstrapAuth() {
  const dispatch = useDispatch();
  const token = useSelector((s) => s.auth.token);
  const ran = useRef(false);

  const [triggerGetMe] = useLazyGetMeQuery();

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;

    if (!token) return;

    dispatch(setAuthLoading(true));

    triggerGetMe()
      .unwrap()
      .then((me) => {
        const profile = me?.user ?? me?.data?.user ?? me?.data ?? me;
        if (profile && typeof profile === 'object') {
          dispatch(
            setUser({
              ...profile,
              id: profile.id ?? profile.user_id,
              email: profile.email,
              role: profile.role,
              admin_id: profile.admin_id ?? profile.organization_admin_id ?? null,
              admin: profile.admin ?? null,
              managed_by: profile.managed_by ?? null,
              admin_name: profile.admin_name ?? null,
              admin_email: profile.admin_email ?? null,
              profile_image: profile.profile_image ?? null,
            })
          );
        }
      })
      .catch(() => {
        // Invalid/expired token → wipe
        dispatch(logout());
      })
      .finally(() => {
        dispatch(setAuthLoading(false));
      });
  }, [dispatch, token, triggerGetMe]);
}
