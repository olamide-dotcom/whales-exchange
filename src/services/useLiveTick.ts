import { useEffect, useState } from 'react'
import { subscribe as subscribeFeed, startMarketFeed } from './marketFeed'
import { onTick, refreshEngine, subscribeEngine as subscribeEng } from './tradingEngine'

// Starts the global feed once and returns a bump counter on every price tick,
// so any component can simply read `useLiveTick()` to re-render live.
export function useLiveTick(): number {
  const [tick, setTick] = useState(0)
  useEffect(() => {
    startMarketFeed()
    const unsubFeed = subscribeFeed(() => setTick((n) => n + 1))
    const unsubEng = subscribeEng(() => setTick((n) => n + 1))
    return () => {
      unsubFeed()
      unsubEng()
    }
  }, [])
  return tick
}

export function useLiveMarketTick(): number {
  const [tick, setTick] = useState(0)
  useEffect(() => {
    startMarketFeed()
    void refreshEngine()
    const unsub = subscribeFeed(() => {
      onTick()
      setTick((n) => n + 1)
    })
    return unsub
  }, [])
  return tick
}

export function useEngineTick(): number {
  const [tick, setTick] = useState(0)
  useEffect(() => {
    startMarketFeed()
    void refreshEngine()
    const unsub = subscribeEng(() => setTick((n) => n + 1))
    return unsub
  }, [])
  return tick
}
