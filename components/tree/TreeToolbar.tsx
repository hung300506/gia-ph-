'use client'

import { Button } from '@homielab/vui-react/button'
import {
  ChevronsUpDownIcon,
  Maximize2Icon,
  Minimize2Icon,
  ScanIcon,
  ZoomInIcon,
  ZoomOutIcon
} from '@homielab/vui-react/icons'
import { Join } from '@homielab/vui-react/join'

import { useI18n } from '@/lib/i18n/useI18n'

import BaseToolbar, { type BaseToolbarProps } from './BaseToolbar'

interface TreeToolbarProps extends BaseToolbarProps {
  scale: number
  handleZoomIn: () => void
  handleZoomOut: () => void
  handleResetZoom: () => void
  handleFit: () => void
  onExpandAll?: () => void
  isAllExpanded?: boolean
  isFullscreen: boolean
  /** Left out where the browser has no full screen: no button then. */
  onToggleFullscreen?: () => void
}

type TreeToolbarControlsProps = Pick<
  TreeToolbarProps,
  | 'scale'
  | 'handleZoomIn'
  | 'handleZoomOut'
  | 'handleResetZoom'
  | 'handleFit'
  | 'onExpandAll'
  | 'isAllExpanded'
  | 'isFullscreen'
  | 'onToggleFullscreen'
>

export function TreeToolbarControls({
  scale,
  handleZoomIn,
  handleZoomOut,
  handleResetZoom,
  handleFit,
  onExpandAll,
  isAllExpanded,
  isFullscreen,
  onToggleFullscreen
}: TreeToolbarControlsProps) {
  const { t } = useI18n()

  return (
    <>
      {/* Zoom Controls */}
      <Join>
        <Button
          variant='secondary'
          icon={<ZoomOutIcon className='block size-4' />}
          onClick={handleZoomOut}
          aria-label={t('zoomOut')}
          title={t('zoomOut')}
          disabled={scale <= 0.3}
        />
        <Button
          variant='secondary'
          onClick={handleResetZoom}
          className='min-w-16 px-2 tabular-nums'
          title={t('resetZoom')}>
          {Math.round(scale * 100)}%
        </Button>
        <Button
          variant='secondary'
          icon={<ZoomInIcon className='block size-4' />}
          onClick={handleZoomIn}
          aria-label={t('zoomIn')}
          title={t('zoomIn')}
          disabled={scale >= 2}
        />
      </Join>

      <Button
        variant='secondary'
        icon={<ScanIcon className='block size-4' />}
        onClick={handleFit}
        aria-label={t('fitTree')}
        title={t('fitTree')}
      />

      {onExpandAll && (
        <Button
          variant='secondary'
          icon={<ChevronsUpDownIcon className='block size-4' />}
          onClick={onExpandAll}
          aria-pressed={isAllExpanded || undefined}
          aria-label={t('showAll')}
          title={t('showAll')}>
          <span className='hidden sm:inline'>{t('showAll')}</span>
        </Button>
      )}

      {onToggleFullscreen && (
        <Button
          variant='secondary'
          icon={
            isFullscreen ? (
              <Minimize2Icon className='block size-4' />
            ) : (
              <Maximize2Icon className='block size-4' />
            )
          }
          onClick={onToggleFullscreen}
          aria-label={isFullscreen ? t('exitFullscreen') : t('fullscreen')}
          title={isFullscreen ? t('exitFullscreen') : t('fullscreen')}
        />
      )}
    </>
  )
}

export default function TreeToolbar({
  scale,
  handleZoomIn,
  handleZoomOut,
  handleResetZoom,
  handleFit,
  onExpandAll,
  isAllExpanded,
  isFullscreen,
  onToggleFullscreen,
  ...baseProps
}: TreeToolbarProps) {
  return (
    <BaseToolbar {...baseProps} inPlace={isFullscreen}>
      <TreeToolbarControls
        scale={scale}
        handleZoomIn={handleZoomIn}
        handleZoomOut={handleZoomOut}
        handleResetZoom={handleResetZoom}
        handleFit={handleFit}
        onExpandAll={onExpandAll}
        isAllExpanded={isAllExpanded}
        isFullscreen={isFullscreen}
        onToggleFullscreen={onToggleFullscreen}
      />
    </BaseToolbar>
  )
}
