import { buildAdjacencyLists, getNodeChildren } from '@/core/tree/treeHelpers'
import { Person, Relationship } from '@/core/types'

export const ALL_ROOTS_ID = 'all'

type RootPerson = Pick<Person, 'id' | 'generation' | 'is_in_law' | 'birth_year'>
type RootRelationship = Pick<Relationship, 'type' | 'person_b'>

// Earliest birth year first; people without a birth year go last (stable).
function earliest<T extends RootPerson>(people: T[]): T | undefined {
  let best: T | undefined
  for (const p of people) {
    if (!best || (p.birth_year ?? Infinity) < (best.birth_year ?? Infinity)) {
      best = p
    }
  }
  return best
}

/**
 * Picks the person the tree opens on when no root is chosen: among people
 * who are nobody's child, prefer generation 1 (not married in), then any
 * blood-line person, then anyone; earliest birth year breaks ties.
 */
export function pickDefaultRootId(
  persons: RootPerson[],
  relationships: RootRelationship[]
): string | undefined {
  const childIds = new Set(
    relationships
      .filter(
        (r) => r.type === 'biological_child' || r.type === 'adopted_child'
      )
      .map((r) => r.person_b)
  )
  const roots = persons.filter((p) => !childIds.has(p.id))
  const blood = roots.filter((p) => !p.is_in_law)
  const pick =
    earliest(blood.filter((p) => p.generation === 1)) ??
    earliest(blood) ??
    earliest(roots)
  return pick?.id ?? persons[0]?.id
}

/**
 * Picks one root per disconnected branch/component so the diagram shows every
 * person in the family without duplicating married couples or descendants.
 */
export function pickAllRoots(
  persons: Person[],
  relationships: Relationship[]
): Person[] {
  if (persons.length === 0) return []
  const personsMap = new Map(persons.map((p) => [p.id, p]))
  const adj = buildAdjacencyLists(relationships, personsMap)
  const childIds = new Set(
    relationships
      .filter(
        (r) => r.type === 'biological_child' || r.type === 'adopted_child'
      )
      .map((r) => r.person_b)
  )

  const covered = new Set<string>()
  const markCovered = (startId: string) => {
    const queue = [startId]
    while (queue.length > 0) {
      const id = queue.shift()!
      if (covered.has(id)) continue
      covered.add(id)
      const spouses = adj.spousesByPersonId.get(id) ?? []
      spouses.forEach((s) => covered.add(s.person.id))
      getNodeChildren(id, adj, spouses).forEach((child) => {
        if (!covered.has(child.id)) queue.push(child.id)
      })
    }
  }

  const orderedRoots: Person[] = []
  const primaryId = pickDefaultRootId(persons, relationships)
  if (primaryId && personsMap.has(primaryId)) {
    const primary = personsMap.get(primaryId)!
    orderedRoots.push(primary)
    markCovered(primary.id)
  }

  const parentless = persons
    .filter((p) => !childIds.has(p.id) && !covered.has(p.id))
    .sort((a, b) => {
      if (a.is_in_law !== b.is_in_law) return a.is_in_law ? 1 : -1
      const ga = a.generation ?? Infinity
      const gb = b.generation ?? Infinity
      if (ga !== gb) return ga - gb
      return (a.birth_year ?? Infinity) - (b.birth_year ?? Infinity)
    })

  for (const candidate of parentless) {
    if (covered.has(candidate.id)) continue
    orderedRoots.push(candidate)
    markCovered(candidate.id)
  }

  // Include any remaining cyclic component that has no parentless root.
  for (const p of persons) {
    if (covered.has(p.id)) continue
    orderedRoots.push(p)
    markCovered(p.id)
  }

  return orderedRoots
}

/**
 * The root to show: the chosen one while that person still exists (it may be
 * stale after a merge or delete, from storage or a shared link), otherwise
 * the default; null when neither exists.
 */
export function resolveRootId(
  rootId: string | null | undefined,
  personsMap: ReadonlyMap<string, unknown>,
  defaultRootId: string | null | undefined
): string | null {
  if (rootId && personsMap.has(rootId)) return rootId
  if (defaultRootId && personsMap.has(defaultRootId)) return defaultRootId
  return null
}

export const ROOT_STORAGE_KEY = 'members_rootId'

/**
 * Remembers the root the user picked in the root selector. Only a deliberate
 * pick is saved: a root from a shared `?rootId=` link must not replace it.
 */
export function saveChosenRoot(
  storage: Pick<Storage, 'setItem'> | undefined,
  id: string
) {
  try {
    storage?.setItem(ROOT_STORAGE_KEY, id)
  } catch (e) {
    console.warn('Failed to write to localStorage:', e)
  }
}

/**
 * What to do with the root saved by `saveChosenRoot` when the members page
 * shows the tree: restore it only when neither the URL nor the current state
 * names a root, so a shared `?rootId=` link still wins. Runs on every client
 * navigation, not only on the first render. A saved root that is no longer in
 * the family is forgotten.
 */
export function savedRootAction(
  urlRootId: string | null,
  currentRootId: string | null,
  savedRootId: string | null,
  exists: (id: string) => boolean
): { restore: string } | { forget: true } | null {
  if (urlRootId || currentRootId || !savedRootId) return null
  return exists(savedRootId) ? { restore: savedRootId } : { forget: true }
}
