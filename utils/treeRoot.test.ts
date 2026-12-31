import { describe, expect, it } from 'bun:test'

import type { Person, Relationship } from '@/core/types'
import {
  pickAllRoots,
  pickDefaultRootId,
  resolveRootId,
  ROOT_STORAGE_KEY,
  saveChosenRoot,
  savedRootAction
} from '@/utils/treeRoot'

const person = (
  id: string,
  extra: Partial<{
    generation: number | null
    is_in_law: boolean
    birth_year: number | null
  }> = {}
) => ({
  id,
  generation: null,
  is_in_law: false,
  birth_year: null,
  ...extra
})

const child = (a: string, b: string) => ({
  type: 'biological_child' as const,
  person_b: b,
  person_a: a
})

describe('pickDefaultRootId', () => {
  it('prefers the ancestor over an in-law born earlier', () => {
    const persons = [
      person('bride', { is_in_law: true, birth_year: 1900 }),
      person('root', { generation: 1, birth_year: 1920 }),
      person('kid', { generation: 2, birth_year: 1950 })
    ]
    expect(pickDefaultRootId(persons, [child('root', 'kid')])).toBe('root')
  })

  it('keeps generation 1 without a birth year ahead of older non-gen-1', () => {
    const persons = [
      person('old', { birth_year: 1800 }),
      person('g1', { generation: 1 })
    ]
    expect(pickDefaultRootId(persons, [])).toBe('g1')
  })

  it('falls back to the earliest born blood root when no generation 1', () => {
    const persons = [
      person('a', { birth_year: 1950 }),
      person('b', { birth_year: 1930 }),
      person('c', { is_in_law: true, birth_year: 1900 })
    ]
    expect(pickDefaultRootId(persons, [])).toBe('b')
  })

  it('uses an in-law root only when nobody else is a root', () => {
    const persons = [person('in', { is_in_law: true }), person('kid')]
    expect(pickDefaultRootId(persons, [child('in', 'kid')])).toBe('in')
  })

  it('returns the first person when the graph is all cycles', () => {
    const persons = [person('a'), person('b')]
    const rels = [child('a', 'b'), child('b', 'a')]
    expect(pickDefaultRootId(persons, rels)).toBe('a')
  })

  it('returns undefined for no people', () => {
    expect(pickDefaultRootId([], [])).toBeUndefined()
  })
})

describe('resolveRootId', () => {
  const map = new Map([
    ['a', {}],
    ['b', {}]
  ])

  it('keeps a chosen id that still exists', () => {
    expect(resolveRootId('b', map, 'a')).toBe('b')
  })

  it('falls back to the default for an unknown id', () => {
    expect(resolveRootId('gone', map, 'a')).toBe('a')
  })

  it('uses the default when nothing is chosen', () => {
    expect(resolveRootId(null, map, 'a')).toBe('a')
    expect(resolveRootId(undefined, map, 'a')).toBe('a')
  })

  it('returns null for an empty map', () => {
    expect(resolveRootId('a', new Map(), 'a')).toBeNull()
  })
})

describe('resolveRootId', () => {
  const map = new Map([
    ['a', {}],
    ['b', {}]
  ])

  it('keeps a chosen id that still exists', () => {
    expect(resolveRootId('b', map, 'a')).toBe('b')
  })

  it('falls back to the default for an unknown id', () => {
    expect(resolveRootId('gone', map, 'a')).toBe('a')
  })

  it('uses the default when nothing is chosen', () => {
    expect(resolveRootId(null, map, 'a')).toBe('a')
    expect(resolveRootId(undefined, map, 'a')).toBe('a')
  })

  it('returns null for an empty map', () => {
    expect(resolveRootId('a', new Map(), 'a')).toBeNull()
  })
})

describe('saveChosenRoot', () => {
  it('stores the picked root', () => {
    const saved = new Map<string, string>()
    saveChosenRoot({ setItem: (k, v) => void saved.set(k, v) }, 'p1')
    expect(saved.get(ROOT_STORAGE_KEY)).toBe('p1')
  })

  it('ignores a storage that throws or is missing', () => {
    const warn = console.warn
    console.warn = () => {}
    try {
      expect(() =>
        saveChosenRoot(
          {
            setItem: () => {
              throw new Error('quota')
            }
          },
          'p1'
        )
      ).not.toThrow()
      expect(() => saveChosenRoot(undefined, 'p1')).not.toThrow()
    } finally {
      console.warn = warn
    }
  })
})

describe('savedRootAction', () => {
  const exists = (id: string) => id === 'p1'

  it('restores the saved root when neither the URL nor the state names one', () => {
    expect(savedRootAction(null, null, 'p1', exists)).toEqual({ restore: 'p1' })
  })

  it('keeps the root of a shared link or the one already shown', () => {
    expect(savedRootAction('p2', null, 'p1', exists)).toBeNull()
    expect(savedRootAction(null, 'p2', 'p1', exists)).toBeNull()
  })

  it('restores again after a client navigation drops ?rootId=', () => {
    // First visit from a link: the link wins.
    expect(savedRootAction('p2', 'p2', 'p1', exists)).toBeNull()
    // Same mounted page, now at /members without rootId: state was reset to null.
    expect(savedRootAction(null, null, 'p1', exists)).toEqual({ restore: 'p1' })
  })

  it('forgets a saved root that left the family and does nothing without one', () => {
    expect(savedRootAction(null, null, 'gone', exists)).toEqual({
      forget: true
    })
    expect(savedRootAction(null, null, null, exists)).toBeNull()
  })
})

describe('pickAllRoots', () => {
  const fullPerson = (
    id: string,
    extra: Partial<Person> = {}
  ): Person => ({
    id,
    full_name: id,
    gender: 'male',
    birth_year: null,
    birth_month: null,
    birth_day: null,
    death_year: null,
    death_month: null,
    death_day: null,
    death_lunar_year: null,
    death_lunar_month: null,
    death_lunar_day: null,
    is_deceased: false,
    is_in_law: false,
    birth_order: null,
    generation: null,
    other_names: null,
    avatar_url: null,
    note: null,
    created_at: '',
    updated_at: '',
    ...extra
  })

  const rel = (
    type: Relationship['type'],
    person_a: string,
    person_b: string
  ): Relationship => ({
    id: `${type}-${person_a}-${person_b}`,
    type,
    person_a,
    person_b,
    note: null,
    divorced: false,
    divorce_year: null,
    created_at: '',
    updated_at: ''
  })

  it('picks one root per disconnected branch without duplicating spouses or children', () => {
    const persons = [
      fullPerson('a', { generation: 1, birth_year: 1920 }),
      fullPerson('spouseA', { gender: 'female', is_in_law: true }),
      fullPerson('childA', { generation: 2 }),
      fullPerson('branchB', { generation: 1, birth_year: 1940 }),
      fullPerson('lone')
    ]
    const rels = [
      rel('marriage', 'a', 'spouseA'),
      rel('biological_child', 'a', 'childA')
    ]
    expect(pickAllRoots(persons, rels).map((p) => p.id)).toEqual([
      'a',
      'branchB',
      'lone'
    ])
  })
})
