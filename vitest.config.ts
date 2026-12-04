import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // Testes sem banco: rodam em qualquer máquina e no CI.
    // Os de integração (bancos reais) ficam em vitest.integration.config.ts.
    include: ['backend/tests/unit/**/*.test.ts', 'backend/tests/http/**/*.test.ts', 'src/**/*.test.ts'],
    environment: 'node',
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      include: ['backend/src/**/*.ts', 'src/utils/**/*.ts'],
      exclude: [
        // Camadas que só falam com banco real: cobertas por npm run test:integration.
        'backend/src/database/**',
        'backend/src/repositories/**',
        'backend/src/services/health.service.ts',
        'backend/src/types/**',
        '**/*.test.ts',
      ],
      reporter: ['text', 'html'],
    },
  },
})
