import useSWR from 'swr'
import { SoulApi } from '../soul/api'
import { salutation } from '../lib/scene-workspace.mjs'

export function useSalutation(hour: number) {
  const { data } = useSWR('soul-persona', SoulApi.persona)
  const greeting = hour < 5 ? '夜深了' : hour < 11 ? '早上好' : hour < 14 ? '中午好' : hour < 18 ? '下午好' : '晚上好'
  return salutation(greeting, data?.definition?.called)
}
