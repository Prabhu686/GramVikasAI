import { useCallback, useEffect, useRef, useState } from 'react'
import api from '../services/api'

/**
 * Fetch data from an API endpoint with optional polling for near-real-time updates.
 * @param {string} endpoint - API path (e.g. '/artisans')
 * @param {object} options
 * @param {number} options.pollInterval - ms between refreshes; enables live updates
 * @param {object} options.params - query params
 * @param {boolean} options.skip - disable the fetch
 */
export function useApi(endpoint, { pollInterval = 0, params, skip = false, deps = [] } = {}) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(!skip)
  const [error, setError] = useState(null)
  const [lastUpdated, setLastUpdated] = useState(null)
  const mounted = useRef(true)

  const load = useCallback(async (silent = false) => {
    if (skip) return
    if (!silent) setLoading(true)
    try {
      const res = await api.get(endpoint, { params })
      if (mounted.current) {
        setData(res.data?.data ?? res.data)
        setError(null)
        setLastUpdated(new Date())
      }
    } catch (err) {
      if (mounted.current) setError(err.response?.data?.message || err.message)
    } finally {
      if (mounted.current) setLoading(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endpoint, skip, JSON.stringify(params), ...deps])

  useEffect(() => {
    mounted.current = true
    load()
    return () => { mounted.current = false }
  }, [load])

  useEffect(() => {
    if (!pollInterval) return
    const id = setInterval(() => load(true), pollInterval)
    return () => clearInterval(id)
  }, [pollInterval, load])

  return { data, loading, error, refresh: load, lastUpdated }
}

/** Mutations: POST/PUT/PATCH/DELETE helper with toast-friendly errors. */
export function useMutation(method = 'post') {
  const [loading, setLoading] = useState(false)

  const mutate = useCallback(async (endpoint, body, opts = {}) => {
    setLoading(true)
    try {
      const res = await api({ method: opts.method || method, url: endpoint, data: body, params: opts.params })
      return { success: true, data: res.data }
    } catch (err) {
      return { success: false, message: err.response?.data?.message || err.message }
    } finally {
      setLoading(false)
    }
  }, [method])

  return { mutate, loading }
}

/** Formats an ISO date as a short readable string. */
export const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'

export const fmtMoney = (n) =>
  n == null ? '—' : `₹${Number(n).toLocaleString('en-IN')}`
