import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { pool } from '../../src/database/connection.ts'
import { prepareMysql } from '../../src/database/mysql-setup.ts'
import * as games from '../../src/repositories/games.repository.ts'
import * as users from '../../src/repositories/users.repository.ts'
import type { GameInput } from '../../src/types/game.ts'

function game(title: string, genre = 'Shooter'): GameInput {
  return {
    title,
    genre,
    platform: 'PC',
    short_description: `Descrição de ${title}`,
    thumbnail: '',
    game_url: '',
  }
}

beforeAll(async () => {
  await prepareMysql()
})

beforeEach(async () => {
  await pool.query('TRUNCATE TABLE games')
  await pool.query('TRUNCATE TABLE users')
})

afterAll(async () => {
  await pool.end()
})

describe('games.repository (MySQL real)', () => {
  it('insere, consulta por id, atualiza e exclui', async () => {
    const id = await games.insert(game('Neon Strike'))
    expect(await games.findById(id)).toMatchObject({ id, title: 'Neon Strike' })

    await games.update(id, { ...game('Neon Strike 2'), platform: 'Web Browser' })
    expect(await games.findById(id)).toMatchObject({ title: 'Neon Strike 2', platform: 'Web Browser' })

    await games.remove(id)
    expect(await games.findById(id)).toBeNull()
  })

  it('o índice único recusa título repetido, sem diferenciar maiúsculas e acentos', async () => {
    await games.insert(game('Circuito Íon'))
    await expect(games.insert(game('circuito ion'))).rejects.toMatchObject({ code: 'ER_DUP_ENTRY' })
    expect(await games.findByTitle('CIRCUITO ION')).toMatchObject({ title: 'Circuito Íon' })
  })

  it('pagina, filtra e conta no banco com o mesmo filtro', async () => {
    for (const title of ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo']) {
      await games.insert(game(title, title === 'Delta' ? 'MOBA' : 'Shooter'))
    }

    const page2 = await games.findFiltered({ search: '', genre: '', sort: 'title-asc', limit: 2, offset: 2 })
    expect(page2.map((g) => g.title)).toEqual(['Charlie', 'Delta'])
    expect(await games.countFiltered({ search: '', genre: '' })).toBe(5)

    const shooters = await games.findFiltered({
      search: '',
      genre: 'Shooter',
      sort: 'title-desc',
      limit: 10,
      offset: 0,
    })
    expect(shooters.map((g) => g.title)).toEqual(['Echo', 'Charlie', 'Bravo', 'Alpha'])
    expect(await games.countFiltered({ search: 'ha', genre: '' })).toBe(2)
  })

  it('trata % e _ da busca como texto, não como curinga do LIKE', async () => {
    await games.insert(game('100% Ação'))
    await games.insert(game('Sem porcentagem'))
    expect(await games.countFiltered({ search: '%', genre: '' })).toBe(1)
    expect(await games.countFiltered({ search: '_', genre: '' })).toBe(0)
  })

  it('valor malicioso na busca não altera o SQL', async () => {
    await games.insert(game('Alpha'))
    const injected = "' OR 1=1; DROP TABLE games; --"
    expect(await games.countFiltered({ search: injected, genre: '' })).toBe(0)
    expect(await games.countFiltered({ search: '', genre: '' })).toBe(1)
  })

  it('busca vários ids de uma vez (favoritos)', async () => {
    const a = await games.insert(game('Alpha'))
    await games.insert(game('Bravo'))
    const c = await games.insert(game('Charlie'))
    const found = await games.findByIds([c, a, 9999])
    expect(found.map((g) => g.title)).toEqual(['Alpha', 'Charlie'])
  })

  it('seed só insere com a tabela vazia', async () => {
    expect(await games.insertManyIfEmpty([game('Alpha'), game('Bravo')])).toHaveLength(2)
    expect(await games.insertManyIfEmpty([game('Charlie')])).toHaveLength(0)
  })
})

describe('users.repository (MySQL real)', () => {
  it('cria os usuários de teste uma vez e encontra pelo e-mail', async () => {
    const created = await users.insertManyIfEmpty([
      { name: 'Administrador', email: 'admin@email.com', passwordHash: 'scrypt$aa$bb' },
    ])
    expect(created).toBe(1)
    expect(
      await users.insertManyIfEmpty([{ name: 'Outro', email: 'outro@email.com', passwordHash: 'x' }]),
    ).toBe(0)
    expect(await users.findByEmail('admin@email.com')).toMatchObject({ id: 1, name: 'Administrador' })
    expect(await users.findByEmail('nao@existe.com')).toBeNull()
  })
})
