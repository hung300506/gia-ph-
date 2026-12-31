import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { useConnector } from '@/lib/data/ConnectorProvider'
import { useI18n } from '@/lib/i18n/useI18n'
import { removeMember } from '@/services/members'
import { memberSearchCache } from '@/utils/memberSearchCache'

/**
 * Deletes a member after a confirmation, then opens the list (unless
 * `redirectToMembers` is false, e.g. inside a modal). `onDeleted` runs once
 * the member is gone; `error` says why a delete was refused.
 */
export function useDeleteMember(
  memberId: string,
  onDeleted?: () => void,
  { redirectToMembers = true }: { redirectToMembers?: boolean } = {}
) {
  const { t } = useI18n()
  const router = useRouter()
  const connector = useConnector()
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const deleteMember = async () => {
    if (!memberId) return
    if (!window.confirm(t('deleteProfileConfirm'))) return

    setIsDeleting(true)
    setError(null)
    try {
      const outcome = await removeMember(connector, memberId)
      if (outcome !== 'deleted') {
        setError(
          t(
            outcome === 'has_relationships'
              ? 'memberHasRelationships'
              : 'memberDeleteAccessDenied'
          )
        )
        return
      }
      memberSearchCache.clear()
      onDeleted?.()
      if (redirectToMembers) router.push('/dashboard/members')
    } catch (err) {
      console.error('Delete failed:', err)
      setError(t('memberDeleteError'))
    } finally {
      setIsDeleting(false)
    }
  }

  return { deleteMember, isDeleting, error, clearError: () => setError(null) }
}
