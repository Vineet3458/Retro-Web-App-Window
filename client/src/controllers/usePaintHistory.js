// Paint Undo/Redo History Controller powered by useReducer (eliminates stale histIdx closures)
import { useReducer, useCallback, useRef } from 'react'

const initialState = {
  stack: [],
  index: -1,
}

function historyReducer(state, action) {
  switch (action.type) {
    case 'RESET': {
      const snapshot = action.snapshot ?? null
      return snapshot ? { stack: [snapshot], index: 0 } : initialState
    }
    case 'PUSH': {
      if (!action.snapshot) return state
      const maxSteps = Math.max(2, action.maxSteps || 30)
      const head = state.stack.slice(0, state.index + 1)
      const next = [...head, action.snapshot]
      const trimmed = next.length > maxSteps ? next.slice(next.length - maxSteps) : next
      return {
        stack: trimmed,
        index: trimmed.length - 1,
      }
    }
    case 'UNDO': {
      if (state.index <= 0) return state
      return {
        ...state,
        index: state.index - 1,
      }
    }
    case 'REDO': {
      if (state.index < 0 || state.index >= state.stack.length - 1) return state
      return {
        ...state,
        index: state.index + 1,
      }
    }
    case 'CLEAR': {
      return initialState
    }
    default:
      return state
  }
}

export function usePaintHistory(maxSteps = 30) {
  const [state, dispatch] = useReducer(historyReducer, initialState)
  const stateRef = useRef(state)
  stateRef.current = state

  const initHistory = useCallback((snapshot) => {
    dispatch({ type: 'RESET', snapshot })
  }, [])

  const pushSnapshot = useCallback(
    (snapshot) => {
      dispatch({ type: 'PUSH', snapshot, maxSteps })
    },
    [maxSteps]
  )

  const undo = useCallback((onApply) => {
    const cur = stateRef.current
    if (cur.index <= 0) return null
    const target = cur.stack[cur.index - 1] ?? null
    dispatch({ type: 'UNDO' })
    if (target && typeof onApply === 'function') {
      onApply(target)
    }
    return target
  }, [])

  const redo = useCallback((onApply) => {
    const cur = stateRef.current
    if (cur.index < 0 || cur.index >= cur.stack.length - 1) return null
    const target = cur.stack[cur.index + 1] ?? null
    dispatch({ type: 'REDO' })
    if (target && typeof onApply === 'function') {
      onApply(target)
    }
    return target
  }, [])

  const clearHistory = useCallback(() => {
    dispatch({ type: 'CLEAR' })
  }, [])

  const currentSnapshot = state.index >= 0 ? state.stack[state.index] : null

  return {
    canUndo: state.index > 0,
    canRedo: state.index >= 0 && state.index < state.stack.length - 1,
    historyIndex: state.index,
    historyLength: state.stack.length,
    currentSnapshot,
    initHistory,
    pushSnapshot,
    undo,
    redo,
    resetHistory: initHistory,
    clearHistory,
  }
}

export default usePaintHistory
