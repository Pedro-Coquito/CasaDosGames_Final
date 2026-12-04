export const GENRES = [
  'MMORPG',
  'Shooter',
  'Strategy',
  'MOBA',
  'Card',
  'Battle Royale',
  'Sports',
  'Racing',
] as const

export const PLATFORMS = ['PC', 'Web Browser'] as const

/** Cor de fundo da capa desenhada quando o jogo não tem imagem. */
export const GENRE_COLORS: Record<string, string> = {
  MMORPG: '#1f6f5b',
  Shooter: '#7f1d1d',
  Strategy: '#1e3a8a',
  MOBA: '#6d28d9',
  Card: '#92400e',
  'Battle Royale': '#9a3412',
  Sports: '#166534',
  Racing: '#0f766e',
}

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333'

export const CATALOG_PAGE_SIZE = 10
