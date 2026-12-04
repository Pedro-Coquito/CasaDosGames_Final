import * as gamesRepository from '../repositories/games.repository.ts'
import * as usersRepository from '../repositories/users.repository.ts'
import { recordSeededGames } from '../services/activities.service.ts'
import type { GameInput } from '../types/game.ts'
import { hashPassword } from '../utils/password.ts'

/**
 * Contas de teste. Elas só existem aqui para criar as linhas da tabela users no primeiro setup;
 * o login consulta o MySQL e compara o hash, não esta lista.
 */
const SEED_USERS = [
  { name: 'Administrador', email: 'admin@email.com', password: '123456' },
  { name: 'Usuário de teste', email: 'usuario@email.com', password: 'senha123' },
]

const SEED_GAMES: GameInput[] = [
  {
    title: 'Eldoria Online',
    genre: 'MMORPG',
    platform: 'PC',
    short_description: 'Mundo persistente com clãs, masmorras e comércio entre jogadores.',
    game_url: 'https://example.com/jogos/eldoria-online',
  },
  {
    title: 'Neon Strike',
    genre: 'Shooter',
    platform: 'PC',
    short_description: 'Tiro tático em arenas neon, com rodadas curtas e ranking semanal.',
    game_url: 'https://example.com/jogos/neon-strike',
  },
  {
    title: 'Reino de Ferro',
    genre: 'Strategy',
    platform: 'PC',
    short_description: 'Construa fortalezas, gerencie recursos e dispute o mapa em turnos.',
    game_url: 'https://example.com/jogos/reino-de-ferro',
  },
  {
    title: 'Arena Luminosa',
    genre: 'MOBA',
    platform: 'PC',
    short_description: 'Partidas 5 contra 5 com rotas, objetivos e heróis desbloqueáveis.',
    game_url: 'https://example.com/jogos/arena-luminosa',
  },
  {
    title: 'Cartas do Abismo',
    genre: 'Card',
    platform: 'Web Browser',
    short_description: 'Duelos de cartas colecionáveis com partidas rápidas direto no navegador.',
    game_url: 'https://example.com/jogos/cartas-do-abismo',
  },
  {
    title: 'Zona Zero',
    genre: 'Battle Royale',
    platform: 'PC',
    short_description: 'Cem jogadores, zona encolhendo e loot espalhado pela cidade.',
    game_url: 'https://example.com/jogos/zona-zero',
  },
  {
    title: 'Copa das Ruas',
    genre: 'Sports',
    platform: 'PC',
    short_description: 'Futebol de rua com times personalizados e campeonatos locais.',
    game_url: 'https://example.com/jogos/copa-das-ruas',
  },
  {
    title: 'Circuito Íon',
    genre: 'Racing',
    platform: 'PC',
    short_description: 'Corridas antigravidade em pistas suspensas e voltas contra o tempo.',
    game_url: 'https://example.com/jogos/circuito-ion',
  },
  {
    title: 'Crônicas de Aether',
    genre: 'MMORPG',
    platform: 'Web Browser',
    short_description: 'Campanha cooperativa no navegador, com missões diárias e guildas.',
    game_url: 'https://example.com/jogos/cronicas-de-aether',
  },
  {
    title: 'Sniper Hollow',
    genre: 'Shooter',
    platform: 'PC',
    short_description: 'Missões de precisão em mapas abertos, sem hud poluído.',
    game_url: 'https://example.com/jogos/sniper-hollow',
  },
  {
    title: 'Império Silencioso',
    genre: 'Strategy',
    platform: 'PC',
    short_description: 'Expanda colônias, pesquise tecnologia e negocie com facções rivais.',
    game_url: 'https://example.com/jogos/imperio-silencioso',
  },
  {
    title: 'Duelo das Torres',
    genre: 'MOBA',
    platform: 'Web Browser',
    short_description: 'Defenda a torre central e escolha talentos a cada abate.',
    game_url: 'https://example.com/jogos/duelo-das-torres',
  },
]

export interface SeedResult {
  games: number
  users: number
  activities: number
}

export async function seedIfEmpty(): Promise<SeedResult> {
  // Sem thumbnail: o frontend desenha a capa a partir do título e do gênero.
  const games = SEED_GAMES.map((game) => ({ ...game, thumbnail: '' }))
  const insertedGames = await gamesRepository.insertManyIfEmpty(games)
  // O catálogo inicial também aparece no histórico do MongoDB como "game.created" de origem seed.
  const activities = await recordSeededGames(insertedGames)

  const users = await Promise.all(
    SEED_USERS.map(async (user) => ({
      name: user.name,
      email: user.email,
      passwordHash: await hashPassword(user.password),
    })),
  )
  const insertedUsers = await usersRepository.insertManyIfEmpty(users)

  return { games: insertedGames.length, users: insertedUsers, activities }
}
