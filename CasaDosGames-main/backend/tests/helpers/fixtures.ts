import type { Game } from '../../src/types/game.ts'

export function makeGame(overrides: Partial<Game> = {}): Game {
  return {
    id: 1,
    title: 'Neon Strike',
    thumbnail: '',
    short_description: 'Tiro tático em arenas neon, com rodadas curtas.',
    genre: 'Shooter',
    platform: 'PC',
    game_url: 'https://example.com/jogos/neon-strike',
    ...overrides,
  }
}

export const validGameBody = {
  title: 'Galáxia Perdida',
  short_description: 'Exploração espacial com naves montáveis.',
  genre: 'MMORPG',
  platform: 'PC',
}
