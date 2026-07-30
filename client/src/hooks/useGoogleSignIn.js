import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';

const SCRIPT_ID = 'google-gsi-script';

export default function useGoogleSignIn() {
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const { loginWithGoogle } = useAuth();
  const initializedRef = useRef(false);

  useEffect(() => {
    if (document.getElementById(SCRIPT_ID)) {
      if (window.google?.accounts) setLoaded(true);
      return;
    }

    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => setLoaded(true);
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

    let resolveRef, rejectRef;
    const credentialPromise = new Promise((resolve, reject) => {
      resolveRef = resolve;
      rejectRef = reject;
    });

    const timeout = setTimeout(() => {
      rejectRef(new Error('Google Sign-In timed out'));
    }, 60000);

    try {
      if (!initializedRef.current) {
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (response) => {
            clearTimeout(timeout);
            if (response.credential) {
              resolveRef(response.credential);
            } else {
              rejectRef(new Error('No credential returned'));
            }
          },
          cancel_on_tap_outside: false,
        });
        initializedRef.current = true;
      }

      window.google.accounts.id.prompt((notification) => {
        if (notification.isNotDisplayed()) {
          clearTimeout(timeout);
          rejectRef(new Error('Google Sign-In could not be displayed. Check client ID or browser settings.'));
        }
        if (notification.isSkipped()) {
          clearTimeout(timeout);
          rejectRef(new Error('Google Sign-In was skipped'));
        }
        if (notification.isDismissedMoment()) {
          clearTimeout(timeout);
          rejectRef(new Error('Google Sign-In was dismissed'));
        }
      });

      const credential = await credentialPromise;
      const result = await loginWithGoogle({ credential });
      return result;
    } catch (err) {
      const msg = err?.response?.data?.message || err.message || 'Google Sign-In failed';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
      clearTimeout(timeout);
    }
  }, [loaded, loginWithGoogle]);

  return { signIn, loading, error, loaded };
}
