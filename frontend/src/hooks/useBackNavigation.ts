import { useNavigate } from 'react-router-dom';

/**
 * useBackNavigation
 *
 * Returns a `goBack` function that:
 *  - Calls `navigate(-1)` when real browser history exists (i.e. the user
 *    navigated within the app, not a fresh tab or hard-refresh).
 *  - Falls back to `navigate(fallback)` — default `'/'` — when there is
 *    no history to go back to (fresh load, new tab, direct URL access, etc.).
 *
 * The "no history" check uses `window.history.length <= 1` combined with
 * `document.referrer === ''` to reliably distinguish "came from within the
 * SPA" vs "opened this URL directly".
 */
export function useBackNavigation(fallback: string = '/') {
  const navigate = useNavigate();

  function goBack() {
    const hasHistory =
      window.history.length > 1 && document.referrer !== '';

    if (hasHistory) {
      navigate(-1);
    } else {
      navigate(fallback, { replace: true });
    }
  }

  return { goBack };
}
