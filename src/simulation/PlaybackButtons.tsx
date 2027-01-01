import type { Playback } from './usePlayback'
import { Action, Tool } from '../ui/Controls'
export function Play({ player }: { player: Playback }) {
  return (
    <Action
      className="run"
      aria-label={player.label}
      icon={player.running ? 'pause' : 'play'}
      onClick={player.controls.toggle}
    >
      <span>{player.label}</span>
    </Action>
  )
}
export function StepButtons({ player, merge = false }: { player: Playback; merge?: boolean }) {
  const { controls, time } = player
  return (
    <>
      <Tool name="reset" label="Về đầu" onClick={controls.reset} />
      <Tool
        name="prev"
        label={merge ? 'Lượt trước' : 'Bước trước'}
        disabled={time === 0}
        onClick={controls.previous}
      />
      <Tool
        name="next"
        label={merge ? 'Lượt tiếp theo' : 'Bước tiếp theo'}
        disabled={time === controls.last}
        onClick={controls.next}
      />
    </>
  )
}
