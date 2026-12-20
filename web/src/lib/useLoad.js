import { useCallback, useEffect, useState } from 'react'

// Loads data for a page. `data` stays undefined while loading, `error` holds an ApiError.
export function useLoad(fn, deps) {
  const [state, setState] = useState({ data: undefined, error: null })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(fn, deps)

  const reload = useCallback(async () => {
    try {
      const data = await run()
      setState({ data, error: null })
      return data
    } catch (error) {
      setState((s) => ({ data: s.data, error }))
      return undefined
    }
  }, [run])

  useEffect(() => {
    let live = true
    setState({ data: undefined, error: null })
    run().then(
      (data) => live && setState({ data, error: null }),
      (error) => live && setState({ data: undefined, error }),
    )
    return () => { live = false }
  }, [run])

  const setData = useCallback((data) => setState((s) => ({ ...s, data: typeof data === 'function' ? data(s.data) : data })), [])
  return { ...state, loading: state.data === undefined && !state.error, reload, setData }
}
