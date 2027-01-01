import { createContext, useContext, useLayoutEffect, useRef } from 'react'
import type { Playback } from '../simulation/usePlayback'
import type { Snapshot } from './format'

export const Launch = createContext<Snapshot | null>(null)
export function useLaunch() {
  return useContext(Launch)
}
export function useRestore(player: Playback) {
  const launch = useLaunch()
  const loaded = useRef(false)
  useLayoutEffect(() => {
    if (!launch || loaded.current) return
    loaded.current = true
    player.setSpeed(launch.speed)
    player.controls.seek(launch.step)
  }, [launch, player])
}
