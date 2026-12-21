import { clamp } from './math'
import type { Move } from './physics'

const controls = [
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ArrowLeft',
  'ArrowUp',
  'ArrowDown',
  'ArrowRight',
  'Space',
  'ShiftLeft',
  'ShiftRight'
]
export interface Actions {
  command: (code: string) => void
  interaction: () => void
  look: (dx: number, dy: number, touch: boolean) => void
  zoom: (v: number) => void
  enabled: () => boolean
}
export class Controls {
  private held = new Set<string>()
  private pointer: number | null = null
  private previousX = 0
  private previousY = 0
  private stick?: HTMLElement
  private joy: number | null = null
  private joyX = 0
  private joyY = 0
  private sprint = false
  private abort = new AbortController()
  private touches = new Map<number, { x: number; y: number }>()
  private initial = 0
  constructor(
    readonly target: HTMLCanvasElement,
    private actions: Actions
  ) {
    const signal = this.abort.signal
    window.addEventListener(
      'keydown',
      e => {
        if (e.metaKey || e.ctrlKey || e.altKey) return
        if (e.code === 'Escape') {
          e.preventDefault()
          if (!e.repeat) actions.command(e.code)
          return
        }
        if (
          e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLSelectElement ||
          e.target instanceof HTMLTextAreaElement
        )
          return
        if (!actions.enabled()) {
          if (
            !e.repeat &&
            (['KeyM', 'KeyP'].includes(e.code) ||
              (['Enter', 'Space'].includes(e.code) &&
                !(e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement)))
          ) {
            e.preventDefault()
            actions.command(e.code)
          }
          return
        }
        if (
          e.code === 'Space' &&
          (e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement)
        )
          return
        if (controls.includes(e.code)) {
          e.preventDefault()
          this.held.add(e.code)
          actions.interaction()
        }
        if (!e.repeat) actions.command(e.code)
      },
      { signal }
    )
    window.addEventListener('keyup', e => this.held.delete(e.code), { signal })
    window.addEventListener('blur', () => this.reset(), { signal })
    target.addEventListener('contextmenu', e => e.preventDefault(), { signal })
    target.addEventListener(
      'pointerdown',
      e => {
        if (!actions.enabled()) return
        actions.interaction()
        target.focus({ preventScroll: true })
        target.setPointerCapture(e.pointerId)
        this.touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
        if (this.touches.size > 1) {
          this.initial = this.span()
          return
        }
        this.pointer = e.pointerId
        this.previousX = e.clientX
        this.previousY = e.clientY
        target.classList.add('looking')
      },
      { signal }
    )
    target.addEventListener(
      'pointermove',
      e => {
        if (!actions.enabled() || !this.touches.has(e.pointerId)) return
        this.touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
        if (this.touches.size > 1) {
          const s = this.span()
          actions.zoom((this.initial - s) * 0.011)
          this.initial = s
          return
        }
        if (this.pointer !== e.pointerId) return
        actions.look(e.clientX - this.previousX, e.clientY - this.previousY, e.pointerType !== 'mouse')
        this.previousX = e.clientX
        this.previousY = e.clientY
      },
      { signal }
    )
    const release = (e: PointerEvent) => {
      this.touches.delete(e.pointerId)
      if (this.touches.size === 1) {
        const [id, pt] = this.touches.entries().next().value!
        this.pointer = id
        this.previousX = pt.x
        this.previousY = pt.y
      } else {
        this.pointer = null
        target.classList.remove('looking')
      }
    }
    target.addEventListener('lostpointercapture', release, { signal })
    target.addEventListener(
      'wheel',
      e => {
        if (!actions.enabled()) return
        actions.interaction()
        e.preventDefault()
        actions.zoom(clamp(e.deltaY * (e.deltaMode === 1 ? 0.1 : 0.004), -1, 1))
      },
      { passive: false, signal }
    )
  }
  private releaseStick() {
    this.joy = null
    this.joyX = this.joyY = 0
    this.stick?.style.removeProperty('--jx')
    this.stick?.style.removeProperty('--jy')
  }
  bindTouch(stick: HTMLElement, run: HTMLElement, jump: HTMLElement) {
    this.stick = stick
    const signal = this.abort.signal
    const move = (e: PointerEvent) => {
      if (e.pointerId !== this.joy) return
      const r = stick.getBoundingClientRect(),
        radius = r.width * 0.34
      let x = e.clientX - (r.x + r.width * 0.5),
        y = e.clientY - (r.y + r.height * 0.5)
      const len = Math.max(1, Math.hypot(x, y) / radius)
      x /= len
      y /= len
      this.joyX = x / radius
      this.joyY = -y / radius
      stick.style.setProperty('--jx', x + 'px')
      stick.style.setProperty('--jy', y + 'px')
    }
    stick.addEventListener(
      'pointerdown',
      e => {
        if (!this.actions.enabled() || this.joy !== null) return
        this.actions.interaction()
        this.joy = e.pointerId
        stick.setPointerCapture(e.pointerId)
        move(e)
      },
      { signal }
    )
    stick.addEventListener('pointermove', move, { signal })
    const release = (e: PointerEvent) => {
      if (e.pointerId === this.joy) this.releaseStick()
    }
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
      stick.addEventListener(event, release, { signal })

    // Browsers can omit the compatibility click after a joystick drag or
    // for the second finger. Use the press itself for game controls. Keep
    // zero-detail clicks for keyboard and assistive-technology activation.
    const onPress = (button: HTMLElement, perform: () => void) => {
      const activate = () => {
        if (!this.actions.enabled()) return
        this.actions.interaction()
        perform()
      }
      button.addEventListener(
        'pointerdown',
        e => {
          if (e.button === 0) activate()
        },
        { signal }
      )
      button.addEventListener(
        'click',
        e => {
          if (e.detail === 0) activate()
        },
        { signal }
      )
    }
    onPress(run, () => {
      this.sprint = !this.sprint
      run.setAttribute('aria-pressed', String(this.sprint))
    })
    onPress(jump, () => this.actions.command('Space'))
  }
  private span() {
    const [a, b] = Array.from(this.touches.values())
    return Math.hypot(a.x - b.x, a.y - b.y)
  }
  movement(): Move {
    const has = (a: string, b: string) => Number(this.held.has(a) || this.held.has(b))
    return {
      forward: has('KeyW', 'ArrowUp') - has('KeyS', 'ArrowDown') + this.joyY,
      right: has('KeyD', 'ArrowRight') - has('KeyA', 'ArrowLeft') + this.joyX,
      run: this.sprint || !!has('ShiftLeft', 'ShiftRight')
    }
  }
  reset() {
    this.held.clear()
    this.touches.clear()
    this.pointer = null
    this.releaseStick()
    this.target.classList.remove('looking')
  }
  dispose() {
    this.abort.abort()
  }
}
