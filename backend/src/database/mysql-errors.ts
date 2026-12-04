/** true quando o MySQL recusou o comando por violar um índice UNIQUE. */
export function isDuplicateKeyError(error: unknown): boolean {
  return Boolean(error && typeof error === 'object' && 'code' in error && error.code === 'ER_DUP_ENTRY')
}
