import { defineConfig } from 'vitest/config'

/**
 * Testes de integração: usam o MySQL e o MongoDB de verdade, em bancos separados (casa_dos_games_test),
 * para não mexer nos dados da aplicação. Precisam dos dois serviços ligados e do .env configurado.
 * Uso: npm run test:integration
 */
export default defineConfig({
  test: {
    include: ['backend/tests/integration/**/*.test.ts'],
    environment: 'node',
    env: {
      DB_NAME: 'casa_dos_games_test',
      MONGO_DB: 'casa_dos_games_test',
    },
    setupFiles: ['dotenv/config'],
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 30_000,
    coverage: {
      provider: 'v8',
      include: ['backend/src/repositories/**/*.ts', 'backend/src/database/**/*.ts'],
      exclude: ['backend/src/database/setup.ts'],
      reporter: ['text', 'html'],
      reportsDirectory: 'coverage/integration',
    },
  },
})
