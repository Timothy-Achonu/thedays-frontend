import { cn } from '@/lib/utils/cn'

const skeletonLine =
  'inline-block h-[0.65em] max-w-full align-middle animate-pulse-soft rounded-md bg-gradient-to-r from-soft via-parchment to-soft'

export function TrackerSummarySkeleton() {
  return <span aria-hidden="true" className={cn(skeletonLine, 'w-48')} />
}

function TrackerRowSkeleton() {
  return (
    <div aria-hidden="true" className="collection-row pointer-events-none">
      <div className="min-w-0">
        <small>
          <span className={cn(skeletonLine, 'w-20')} />
        </small>
        <h2>
          <span className={cn(skeletonLine, 'w-[4em]')} />{' '}
          <span className={cn(skeletonLine, 'w-[2.5em]')} />
        </h2>
        <p>
          <span className={cn(skeletonLine, 'w-24')} />
        </p>
      </div>
      <div className="min-w-0">
        <strong>
          <span className={cn(skeletonLine, 'w-[3em]')} />
        </strong>
        <p>
          <span className={cn(skeletonLine, 'w-24')} />{' '}
          <span className={cn(skeletonLine, 'w-12')} />
        </p>
      </div>
      <div className="flex gap-1">
        {Array.from({ length: 7 }, (_, index) => (
          <i key={index} className="animate-pulse-soft bg-soft" />
        ))}
      </div>
      <span>
        <span className={cn(skeletonLine, 'text-transparent leading-none')}>
          ↗
        </span>
      </span>
    </div>
  )
}

export function TrackerListSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div
      role="status"
      aria-label="Loading your trackers"
      className="collection"
    >
      {Array.from({ length: count }, (_, index) => (
        <TrackerRowSkeleton key={index} />
      ))}
    </div>
  )
}
