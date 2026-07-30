import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';

const SCRIPT_ID = 'google-gsi-script';
let gsiInitialized = false;
let gsiResolve = null;
let gsiReject = null;

export default function useGoogleSignIn() {
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const { loginWithGoogle } = useAuth();
  const timeoutRef = useRef(null);

  useEffect(() => {
    if (document.getElementById(SCRIPT_ID)) {
      if (window.google?.accounts) {
        initGSI();
        setLoaded(true);
      }
      return;
    }

    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.setAttribute('data-fedcm', 'true');
    script.onload = () => {
      initGSI();
      setLoaded(true);
    };
    script.onerror = () => setError('Failed to load Google Sign-In');
    document.body.appendChild(script);

    return () => {
      const s = document.getElementById(SCRIPT_ID);
      if (s) s.remove();
    };
  }, []);

  const signIn = useCallback(async () => {
    if (!loaded || !window.google?.accounts) {
      setError('Google Sign-In not loaded yet');
      return;
    }

    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (!clientId) {
      setError('Google Client ID not configured. Add VITE_GOOGLE_CLIENT_ID to .env');
      return;
    }

    setLoading(true);
    setError(null);

    const credentialPromise = new Promise((resolve, reject) => {
      gsiResolve = resolve;
      gsiReject = reject;
    });

    timeoutRef.current = setTimeout(() => {
      if (gsiReject) {
        gsiReject(new Error('Google Sign-In timed out'));
        gsiResolve = null;
        gsiReject = null;
      }
    }, 60000);

    window.google.accounts.id.prompt((notification) => {
      if (!notification) return;
      try {
        if (typeof notification.isNotDisplayed === 'function' && notification.isNotDisplayed()) {
          clearTimeout(timeoutRef.current);
          if (gsiReject) {
            gsiReject(new Error('Google Sign-In could not be displayed. Check client ID or browser settings.'));
            gsiResolve = null;
            gsiReject = null;
          }
          return;
        }
      } catch (_) {}
      try {
        if (typeof notification.isSkipped === 'function' && notification.isSkipped()) {
          clearTimeout(timeoutRef.current);
          if (gsiReject) {
            gsiReject(new Error('Google Sign-In was skipped'));
            gsiResolve = null;
            gsiReject = null;
          }
          return;
        }
      } catch (_) {}
      try {
        if (typeof notification.isDismissedMoment === 'function' && notification.isDismissedMoment()) {
          clearTimeout(timeoutRef.current);
          if (gsiReject) {
            gsiReject(new Error('Google Sign-In was dismissed'));
            gsiResolve = null;
            gsiReject = null;
          }
          return;
        }
      } catch (_) {}
    });

    try {
      const credential = await credentialPromise;
      const result = await loginWithGoogle({ credential });
      return result;
    } catch (err) {
      const msg = err?.response?.data?.message || err.message || 'Google Sign-In failed';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
      clearTimeout(timeoutRef.current);
      gsiResolve = null;
      gsiReject = null;
    }
  }, [loaded, loginWithGoogle]);

  return { signIn, loading, error, loaded };
}

function initGSI() {
  if (gsiInitialized || !window.google?.accounts) return;
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  if (!clientId) return;

  window.google.accounts.id.initialize({
    client_id: clientId,
    callback: (response) => {
      if (response.credential && gsiResolve) {
        gsiResolve(response.credential);
      } else if (!response.credential && gsiReject) {
        gsiReject(new Error('No credential returned'));
      }
      gsiResolve = null;
      gsiReject = null;
    },
    cancel_on_tap_outside: false,
    fedcm: true,
  });
  gsiInitialized = true;
}
