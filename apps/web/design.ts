export const defaults = {
  traffic: 160,
  servers: 3,
  failed: false,
  hit: 50,
  shards: 2,
  copies: 2,
  workers: 2,
  seconds: 10,
}
export type Settings = typeof defaults

// Identical servers, even read distribution and a constant-rate burst from an empty queue.
export function model(s: Settings) {
  const live = s.servers - Number(s.failed)
  const accepted = Math.min(s.traffic, live * 80)
  const hits = Math.floor((accepted * s.hit) / 100)
  const reads = accepted - hits
  const readCapacity = s.shards * 40
  const served = hits + Math.min(reads, readCapacity)
  const backlog = Math.max(0, served - s.workers * 50) * s.seconds
  const done = served * s.seconds - backlog
  const busiest = Math.ceil(reads / s.shards)
  return {
    live,
    accepted,
    hits,
    reads,
    readCapacity,
    served,
    backlog,
    done,
    busiest,
    rejected: s.traffic - accepted,
    over: accepted - served,
    loads: Array.from(
      { length: live },
      (_, i) => Math.floor(accepted / live) + Number(i < accepted % live),
    ),
  }
}
