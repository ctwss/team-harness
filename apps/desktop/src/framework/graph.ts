import type { WebBootEntry } from '@deepseek-ai/dsh-client-modules/client'

/** Validate the fixed demo's package edges before the original Harness boot.
 * Harness allows package enrollment cycles; this static delivery's contract does not.
 */
export function assertGraphDependencies(
  rows: readonly Pick<WebBootEntry, 'id' | 'inject'>[],
): void {
  const byId = new Map(rows.map((row) => [row.id, row]))
  const active = new Set<string>()
  const done = new Set<string>()
  const visit = (id: string, trail: string[]) => {
    if (active.has(id)) throw new Error(`Plugin dependency cycle: ${[...trail, id].join(' → ')}`)
    if (done.has(id)) return
    const row = byId.get(id)
    if (!row) throw new Error(`Missing plugin dependency: ${[...trail, id].join(' → ')}`)
    active.add(id)
    for (const dependency of row.inject ?? []) visit(dependency, [...trail, id])
    active.delete(id)
    done.add(id)
  }
  for (const row of rows) visit(row.id, [])
}

