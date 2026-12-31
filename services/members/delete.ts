import {
  ConnectorError,
  MEMBER_HAS_RELATIONSHIPS,
  type Connector
} from '@/connectors'
import { getAvatarStoragePath } from '@/core/members/avatar'
import { personsRepository, relationshipsRepository } from '@/repositories'
import { PersonNotDeletedError } from '@/utils/writeErrors'

/**
 * Deletes a member: the row first, the avatar file second. A delete the user
 * may not do removes no row and raises no error, so zero rows throw
 * `PersonNotDeletedError` with the file left untouched. A failed file removal
 * after the row is gone only leaves an orphan file, so it is logged and
 * reported as `fileRemoved: false`. Only a path inside the `avatars` bucket
 * (see `getAvatarStoragePath`) is ever removed.
 */
export async function deleteMember(
  connector: Pick<Connector, 'gateway' | 'files'>,
  memberId: string
): Promise<{ fileRemoved: boolean }> {
  const persons = personsRepository(connector.gateway)
  const person = await persons.get(memberId, ['avatar_url'])

  if (!(await persons.remove(memberId))) throw new PersonNotDeletedError()

  const storagePath = getAvatarStoragePath(person?.avatar_url)
  if (!storagePath) return { fileRemoved: true }

  try {
    await connector.files.remove('avatars', [storagePath])
    return { fileRemoved: true }
  } catch (err) {
    console.error('Avatar file was not removed', storagePath, err)
    return { fileRemoved: false }
  }
}

/**
 * Deletes a member and all of their family relationships on the user's request.
 * Removing links first satisfies data sources that reject deleting a linked person.
 * `refused`: the user may not delete it or it is gone already.
 */
export async function removeMember(
  connector: Pick<Connector, 'gateway' | 'files'>,
  memberId: string
): Promise<'deleted' | 'has_relationships' | 'refused'> {
  const relationships = relationshipsRepository(connector.gateway)
  await relationships.removeForPerson(memberId)
  try {
    await deleteMember(connector, memberId)
  } catch (err) {
    if (err instanceof PersonNotDeletedError) return 'refused'
    // A link added concurrently after removeForPerson ran.
    if (err instanceof ConnectorError && err.rule === MEMBER_HAS_RELATIONSHIPS)
      return 'has_relationships'
    throw err
  }
  return 'deleted'
}
