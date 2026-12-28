import { generate } from '../src/stock.ts'
import { plan } from '../src/planner.ts'
// All consecutive seeds stay in the bank. Only printed runs determine
// the targets. Scores from the blind and blank policies play no part.
export function calibrate(seed: number) {
  const t = generate(seed)
  const trials = Array.from({ length: 18 }, (_, i) => {
    const policy = 67507 + 100003 * i
    return { policy, ...plan(t, policy) }
  }).sort((a, b) => a.peak - b.peak)
  const best = trials.at(-1)!
  const high = best.peak
  const floor = trials[0]!.peak
  const targets = [
    floor - 6,
    floor - 2,
    trials[1]!.peak,
    trials[2]!.peak,
    trials[4]!.peak,
    trials[9]!.peak,
    trials[14]!.peak,
    high,
  ]
  for (let i = 0; i < 7; i++)
    targets[i] = Math.min(high - 7 + i, Math.max((targets[i - 1] ?? 0) + 1, targets[i]!))
  if (targets[0]! <= 0) throw Error('Insufficient progression on seed ' + seed)
  return [seed, best.policy, ...targets]
}
