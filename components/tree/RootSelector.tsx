'use client'

import { NetworkIcon } from '@homielab/vui-react/icons'

import { useMemberListView } from '@/context/useMemberListView'
import { Person } from '@/core/types'
import { useI18n } from '@/lib/i18n/useI18n'
import { ALL_ROOTS_ID, saveChosenRoot } from '@/utils/treeRoot'

import PersonSelector from '../member/PersonSelector'

export default function RootSelector({
  persons,
  currentRootId
}: {
  persons: Person[]
  currentRootId: string
}) {
  const { t } = useI18n()
  const { setRootId } = useMemberListView()

  return (
    <PersonSelector
      persons={persons}
      selectedId={currentRootId === ALL_ROOTS_ID ? null : currentRootId}
      onSelect={(id) => {
        const nextId = id ?? ALL_ROOTS_ID
        setRootId(nextId)
        saveChosenRoot(window.localStorage, nextId)
      }}
      showAllOption
      allOptionLabel={t('showAll')}
      allOptionIcon={NetworkIcon}
      placeholder={t('choosePerson')}
      label={t('displayRoot')}
      className='w-full sm:w-72'
    />
  )
}
