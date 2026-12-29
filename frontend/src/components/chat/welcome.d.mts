import type { WeatherNow } from '../../api'
export function clock(d: Date): string
export function dateLabel(d: Date): string
export function freshWeather(w: WeatherNow | undefined, now: number): w is WeatherNow & {at:string}
export function greeting(hour: number, weather: WeatherNow | null): string
