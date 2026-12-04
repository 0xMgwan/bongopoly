// Thin client for the Bongopoly rooms API. In dev Vite proxies /api → :8791.
import type { Game, Rules } from '../game/engine'
import type { Fx, Op } from '../game/net'
import type { TokenId } from '../game/tokens'

const BASE = (import.meta as any).env?.VITE_API_URL ?? ''

export type SeatView = { seat: number; name: string; token: TokenId; color: string; bot: boolean; host: boolean; gone: boolean; online: boolean }
export type RoomView = {
  id: string; code: string; status: 'lobby' | 'live' | 'over' | 'closed'; ver: number; now: number; rules: Rules
  me: number; host: boolean; seats: SeatView[]; game: Game | null; fx: (Fx & { ver: number }) | null; deadline: number | null
}
export type Same = { same: true; ver: number; now: number; deadline: number | null; online: boolean[]; status: RoomView['status'] }

export class ApiError extends Error {
  constructor(public status: number, msg: string, public code?: string) { super(msg) }
}

export async function api<T = any>(path: string, opts: { body?: unknown; key?: string | null } = {}): Promise<T> {
  let res: Response
  try {
    res = await fetch(BASE + '/api' + path, {
      method: opts.body !== undefined ? 'POST' : 'GET',
      headers: { ...(opts.body !== undefined ? { 'content-type': 'application/json' } : {}), ...(opts.key ? { 'x-seat-key': opts.key } : {}) },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    })
  } catch {
    throw new ApiError(0, 'Hakuna mtandao. Angalia intaneti yako.', 'offline')
  }
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new ApiError(res.status, body.error || 'Hitilafu. Jaribu tena.', body.code)
  return body as T
}

export const rooms = {
  create: (p: { name: string; token: TokenId; color: string; rules: Rules }) => api<{ key: string; room: RoomView }>('/rooms', { body: p }),
  join: (p: { code: string; name: string; token: TokenId; color: string }) => api<{ key: string; room: RoomView }>('/rooms/join', { body: p }),
  poll: (id: string, key: string, v: number) => api<RoomView | Same>(`/rooms/${id}?v=${v}`, { key }),
  lobby: (id: string, key: string, body: Record<string, unknown>) => api<RoomView>(`/rooms/${id}/lobby`, { key, body }),
  start: (id: string, key: string) => api<RoomView>(`/rooms/${id}/start`, { key, body: {} }),
  act: (id: string, key: string, op: Op) => api<RoomView & { reply?: Fx['reply'] }>(`/rooms/${id}/act`, { key, body: { op } }),
  leave: (id: string, key: string) => api<{ ok: true }>(`/rooms/${id}/leave`, { key, body: {} }),
}
