import type { TimeTask } from '../api'
export function dayItems(tasks: TimeTask[], now?: Date): (TimeTask & { ran: boolean })[]
