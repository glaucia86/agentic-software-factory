type RoundInfo = {
  rodada?: number | null
  limiteRodadas?: number
  excepcional?: boolean
}

export function roundLabel(item: RoundInfo): string {
  const { rodada: value, limiteRodadas: limit } = item
  if (!value || !Number.isSafeInteger(value) || value < 1) return ''
  const name = 'Rodada ' + value
  if (item.excepcional === true) return name + ' · excepcional'
  return limit && Number.isSafeInteger(limit) && value <= limit ? name + '/' + limit : name
}
