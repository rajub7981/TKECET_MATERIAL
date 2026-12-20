import { useCallback, useEffect, useRef, useState } from 'react';
import { parseError } from '../services/api';

/** Run an async loader on mount / when deps change. Returns {data, loading, error, reload, setData}. */
export default function useFetch(loader, deps = [], { enabled = true } = {}) {
  const [state, setState] = useState({ data: null, loading: enabled, error: null });
  const seq = useRef(0);

  const run = useCallback(() => {
    const id = ++seq.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    Promise.resolve()
      .then(loader)
      .then((data) => { if (id === seq.current) setState({ data, loading: false, error: null }); })
      .catch((e) => { if (id === seq.current) setState({ data: null, loading: false, error: parseError(e).message }); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => { if (enabled) run(); else setState({ data: null, loading: false, error: null }); }, [run, enabled]);
  const setData = useCallback((updater) => setState((s) => ({ ...s, data: typeof updater === 'function' ? updater(s.data) : updater })), []);
  return { ...state, reload: run, setData };
}
