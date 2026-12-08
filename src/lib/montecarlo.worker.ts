import { simulate, type SimInput, type SimResult } from './montecarlo'

export type WorkerRequest = { id: number; input: SimInput }
export type WorkerResponse = { id: number; result: SimResult } | { id: number; error: string }

// Typed as a Worker so this file compiles under the app's DOM lib.
const ctx = self as unknown as Worker

ctx.onmessage = (e: MessageEvent<WorkerRequest>) => {
  const { id, input } = e.data
  try {
    ctx.postMessage({ id, result: simulate(input) } satisfies WorkerResponse)
  } catch (err) {
    ctx.postMessage({ id, error: err instanceof Error ? err.message : String(err) } satisfies WorkerResponse)
  }
}
