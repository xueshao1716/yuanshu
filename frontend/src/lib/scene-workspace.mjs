export function salutation(greeting, called) {
  const name = typeof called === 'string' ? called.trim() : ''
  return name ? greeting + '，' + name : greeting
}

export function shortcuts(values, allowed, limit = 2) {
  if (!Array.isArray(values)) return []
  return [...new Set(values.filter(value => allowed.includes(value)))].slice(0, limit)
}
