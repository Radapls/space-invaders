type Key = string;

export class InputManager {
  private pressed = new Set<Key>();
  /** canvas x under a finger or held mouse button; null when not touching */
  pointerX: number | null = null;

  constructor(canvas: HTMLCanvasElement) {
    window.addEventListener('keydown', e => {
      // keep arrows and space from scrolling the page while playing
      if (e.target === canvas) e.preventDefault();
      this.pressed.add(e.code);
    });
    window.addEventListener('keyup', e => this.pressed.delete(e.code));
    window.addEventListener('blur', () => this.pressed.clear());

    const track = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      this.pointerX = (e.clientX - box.left) * (canvas.width / box.width);
    };
    canvas.addEventListener('pointerdown', e => {
      canvas.setPointerCapture(e.pointerId);
      track(e);
    });
    canvas.addEventListener('pointermove', e => { if (this.pointerX !== null) track(e); });
    const release = () => { this.pointerX = null; };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
  }

  isPressed(key: Key): boolean {
    return this.pressed.has(key);
  }
}
