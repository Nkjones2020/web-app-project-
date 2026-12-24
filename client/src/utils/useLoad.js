import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Loads data when the page opens and again whenever `deps` change.
 * Replies that arrive after a newer request are ignored.
 */
export function useLoad(load, deps) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const latest = useRef(0);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const reload = useCallback(async () => {
    const run = ++latest.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await load();
      if (run === latest.current) setState({ data, error: null, loading: false });
    } catch (error) {
      if (run === latest.current) setState({ data: null, error, loading: false });
    }
  }, deps);

  useEffect(() => {
    reload();
    return () => { latest.current++; };
  }, [reload]);

  return { ...state, reload };
}
