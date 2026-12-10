import { rpc } from './api'

// al_list and al_content both return 25 records per page.
export async function readCollection<T extends { id: string }>(
  name: string,
  args: Record<string, unknown>,
  active: () => boolean,
) {
  const items = new Map<string, T>()
  for (let page = 0; active(); page++) {
    const rows = await rpc<T[]>(name, { ...args, p_page: page })
    const previousSize = items.size
    for (const row of rows) items.set(row.id, row)
    if (rows.length < 25) break
    if (items.size === previousSize) throw Error('Halaman data berulang.')
  }
  return [...items.values()]
}
