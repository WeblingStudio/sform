import { useCallback, useRef, useState } from 'react'
import type React from 'react'

export interface PreventSpamClicksResult {
  isLocked: boolean
  // Total clicks including the first. Values >1 indicate spam attempts.
  clickCount: number
  // Wraps an onClick handler so it only fires on the first click. Additional clicks are
  // counted silently. Pass lock=true to disable the button after the first click.
  onClickWrapper: (handler?: React.MouseEventHandler<HTMLButtonElement>, lock?: boolean) => React.MouseEventHandler<HTMLButtonElement>
  // Re-enables the button. Called when async completes, validation errors appear,
  // or the fallback timeout fires.
  reset: () => void
}

export function usePreventSpamClicks(): PreventSpamClicksResult {
  // Ref tracks the true count synchronously; state drives renders.
  const clickCountRef = useRef(0)
  const [isLocked, setIsLocked] = useState(false)
  const [clickCount, setClickCount] = useState(0)

  const onClickWrapper = useCallback(
    (handler?: React.MouseEventHandler<HTMLButtonElement>, lock?: boolean): React.MouseEventHandler<HTMLButtonElement> =>
      (e) => {
        clickCountRef.current += 1
        setClickCount(clickCountRef.current)

        if (clickCountRef.current === 1) {
          setIsLocked(lock ?? false)
          handler?.(e)
        }
        // Subsequent clicks: counted (for audit) but handler suppressed
      },
    []
  )

  const reset = useCallback(() => {
    clickCountRef.current = 0
    setIsLocked(false)
    setClickCount(0)
  }, [])

  return { isLocked, clickCount, onClickWrapper, reset }
}
