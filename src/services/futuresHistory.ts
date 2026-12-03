// lightweight rolling price history per symbol for the futures chart
const liveHistory: Record<string, number[]> = {}
export function pushFuturesHistory(symbol: string, price: number) {
  const arr = (liveHistory[symbol] ??= [])
  arr.push(price)
  if (arr.length > 20) arr.shift()
}
export function getFuturesHistory(symbol: string): number[] {
  return liveHistory[symbol] ?? []
}
