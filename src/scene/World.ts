import * as THREE from "three";

export const FOV = 42;

/** Renderer, scene, camera and the frame loop. */
export class World {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly loading = new THREE.LoadingManager();
  private readonly tickers = new Set<(dt: number, t: number) => void>();
  private readonly timer = new THREE.Timer();
  /** True while a full-screen overlay hides the scene: no ticks, no draws. */
  paused = false;
  /** When the visitor last did anything, or the director last changed state (see wake). */
  private lastWake = performance.now();
  private skipped = false;

  constructor(readonly canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    // Touch screens draw at most 1.5 pixels per CSS pixel: the scene barely moves, and phones pay for every pixel.
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, matchMedia("(pointer: coarse)").matches ? 1.5 : 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    // The desk's pictures and screens are already in final colours (Desk.ts): no tone mapping, lights or shadows.
    this.scene.background = new THREE.Color("#0b0d10");

    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 40);
    this.scene.add(this.camera);

    this.resize();
    window.addEventListener("resize", () => this.resize());
    this.timer.connect(document);
    for (const type of ["pointermove", "pointerdown", "keydown", "wheel", "touchstart"] as const) {
      window.addEventListener(type, () => this.wake(), { passive: true });
    }

    this.renderer.setAnimationLoop((time) => {
      this.timer.update(time);
      if (this.paused) return;
      // Nothing has happened for a while: only the slow idle drift moves, so draw every other frame.
      if (time - this.lastWake > World.IDLE_MS) {
        this.skipped = !this.skipped;
        if (this.skipped) return;
      }
      const dt = Math.min(this.timer.getDelta(), 0.1);
      const t = this.timer.getElapsed();
      for (const fn of this.tickers) fn(dt, t);
      this.renderer.render(this.scene, this.camera);
    });
  }

  static readonly IDLE_MS = 6000;

  /** Back to full frame rate: called on input, and by the director on every state change. */
  wake() {
    this.lastWake = performance.now();
  }

  onTick(fn: (dt: number, t: number) => void) {
    this.tickers.add(fn);
    return () => this.tickers.delete(fn);
  }

  get aspect() {
    return this.camera.aspect;
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    window.dispatchEvent(new CustomEvent("world:resize"));
  }
}
