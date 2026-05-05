import { useCallback, useRef, useState } from 'react'
import type React from 'react'

export interface PreventSpamClicksResult {
  // True after the first click. Use to set disabled on the button.
  // FUTURE: read by useSecureSubmit to gate submission when click count > threshold.
  isLocked: boolean
  // Total clicks including the first. Values >1 indicate spam attempts.
  // FUTURE: reported to UserActionsContext audit log.
  clickCount: number
  // Wraps an onClick handler so it only fires once. Additional clicks are counted
  // silently and suppressed. The button's disabled state prevents native interactions
  // but the wrapper guards against any programmatic calls too.
  onClickWrapper: (handler?: React.MouseEventHandler<HTMLButtonElement>) => React.MouseEventHandler<HTMLButtonElement>
  // Re-enables the button. Called by Form if submission fails validation and
  // the user should be allowed to resubmit.
  // FUTURE: called via FormErrorsContext when validation errors are present on submit.
  reset: () => void
}

export function usePreventSpamClicks(): PreventSpamClicksResult {
  // Ref tracks the true count synchronously; state drives renders.
  const clickCountRef = useRef(0)
  const [isLocked, setIsLocked] = useState(false)
  const [clickCount, setClickCount] = useState(0)

  const onClickWrapper = useCallback(
    (handler?: React.MouseEventHandler<HTMLButtonElement>): React.MouseEventHandler<HTMLButtonElement> =>
      (e) => {
        clickCountRef.current += 1
        setClickCount(clickCountRef.current)

        if (clickCountRef.current === 1) {
          console.log('First click - executing lock handler')
          setIsLocked(true)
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
