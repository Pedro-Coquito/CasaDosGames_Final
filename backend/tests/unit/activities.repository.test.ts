import { describe, expect, it } from 'vitest'
import { toMongoFilter } from '../../src/repositories/activities.repository.ts'

describe('toMongoFilter', () => {
  it('sem filtros, busca tudo', () => {
    expect(toMongoFilter({ action: '', search: '' })).toEqual({})
  })

  it('filtra por jogo usando os campos do índice composto', () => {
    expect(toMongoFilter({ action: 'game.updated', gameId: 7, search: '' })).toEqual({
      action: 'game.updated',
      'entity.type': 'game',
      'entity.id': 7,
    })
  })

  it('escapa a busca: caracteres especiais e operadores viram texto comum', () => {
    const filter = toMongoFilter({ action: '', search: '$where .* (a)' })
    expect(filter['entity.title']).toEqual({ $regex: '\\$where \\.\\* \\(a\\)', $options: 'i' })
    expect(new RegExp('\\$where \\.\\* \\(a\\)', 'i').test('$where .* (a)')).toBe(true)
    expect(new RegExp('\\$where \\.\\* \\(a\\)', 'i').test('qualquer coisa')).toBe(false)
  })
})
