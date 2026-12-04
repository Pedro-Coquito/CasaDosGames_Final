import { describe, expect, it } from 'vitest'
import type { Game } from '../types/game'
import { filterAndSortGames } from './gamesList'

const base: Omit<Game, 'id' | 'title' | 'genre'> = {
  thumbnail: '',
  short_description: 'descrição de teste',
  platform: 'PC',
  game_url: '',
}

const games: Game[] = [
  { ...base, id: 1, title: 'Zona Zero', genre: 'Battle Royale' },
  { ...base, id: 2, title: 'Arena Luminosa', genre: 'MOBA' },
  { ...base, id: 3, title: 'Neon Strike', genre: 'Shooter' },
]

describe('filterAndSortGames (medição em memória da N1)', () => {
  it('filtra por título sem diferenciar maiúsculas', () => {
    expect(filterAndSortGames(games, 'NEON', '', 'title-asc').map((g) => g.id)).toEqual([3])
  })

  it('filtra por gênero e ordena', () => {
    expect(filterAndSortGames(games, '', 'MOBA', 'title-asc').map((g) => g.id)).toEqual([2])
    expect(filterAndSortGames(games, '', '', 'title-desc').map((g) => g.id)).toEqual([1, 3, 2])
  })
})
