import { afterEach, describe, expect, it } from 'vitest'
import { enqueueAnalytics } from './analytics'

describe('enqueueAnalytics', () => {
  afterEach(() => {
    // Allow microtasks to settle cleanly between specs
  })

  it('runs analytics requests sequentially and prioritizes high over low tasks', async () => {
    const order: string[] = []
    let releaseFirst!: () => void
    const firstGate = new Promise<void>((res) => {
      releaseFirst = res
    })

    const p1 = enqueueAnalytics(async () => {
      order.push('first-start')
      await firstGate
      order.push('first-end')
      return 1
    }, 'high')

    const p2 = enqueueAnalytics(async () => {
      order.push('low')
      return 2
    }, 'low')

    const p3 = enqueueAnalytics(async () => {
      order.push('high')
      return 3
    }, 'high')

    expect(order).toEqual(['first-start'])
    releaseFirst()

    await Promise.all([p1, p2, p3])
    expect(order).toEqual(['first-start', 'first-end', 'high', 'low'])
  })
})
