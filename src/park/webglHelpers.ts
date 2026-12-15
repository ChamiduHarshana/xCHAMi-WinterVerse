import * as THREE from 'three';

export interface ResilientRendererOptions {
  alpha?: boolean;
  preferAntialias?: boolean;
  isMobile?: boolean;
  preserveDrawingBuffer?: boolean;
  label?: string;
}

export interface ResilientRendererResult {
  renderer: THREE.WebGLRenderer;
  isSoftwareGl: boolean;
  maxSafePixelRatio: number;
}

export function detectSoftwareGlFromContext(
  gl: WebGLRenderingContext | WebGL2RenderingContext | null,
): boolean {
  if (!gl) return true;
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export function createResilientWebGLRenderer(
  options: ResilientRendererOptions = {},
): ResilientRendererResult {
  const {
    alpha = false,
    preferAntialias = true,
    isMobile = false,
    preserveDrawingBuffer = false,
    label = 'ChristmasParkVR',
  } = options;

  const attemptErrors: string[] = [];

  const tryCreate = (
    useAntialias: boolean,
    explicitContext?: WebGL2RenderingContext | WebGLRenderingContext,
    existingCanvas?: HTMLCanvasElement,
  ): THREE.WebGLRenderer | null => {
    const canvas = existingCanvas ?? document.createElement('canvas');
    let creationReason = '';
    const onCreationError = (ev: Event) => {
      const msg = (ev as WebGLContextEvent).statusMessage;
      if (msg) creationReason = msg;
    };
    canvas.addEventListener('webglcontextcreationerror', onCreationError);
    try {
      const renderer = new THREE.WebGLRenderer({
        canvas,
        context: explicitContext,
        alpha,
        antialias: useAntialias,
        depth: true,
        stencil: false,
        powerPreference: 'default',
        failIfMajorPerformanceCaveat: false,
        preserveDrawingBuffer,
      });
      const ctx = renderer.getContext();
      if (!ctx || ctx.isContextLost?.()) {
        renderer.dispose();
        attemptErrors.push(
          `${explicitContext ? 'explicit-ctx' : 'auto'}(aa=${useAntialias}): acquired context is null or lost`,
        );
        return null;
      }
      return renderer;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      attemptErrors.push(
        `${explicitContext ? 'explicit-ctx' : 'auto'}(aa=${useAntialias}): ${msg}${creationReason ? ` [${creationReason}]` : ''}`,
      );
      return null;
    } finally {
      canvas.removeEventListener('webglcontextcreationerror', onCreationError);
    }
  };

  // Attempt 1: Safe defaults with requested antialias on desktop (no AA on mobile for frame-budget & driver safety)
  let renderer = tryCreate(preferAntialias && !isMobile);

  // Attempt 2: Retry without antialiasing
  if (!renderer) {
    renderer = tryCreate(false);
  }

  // Attempt 3: Explicitly acquire WebGL2 context with failIfMajorPerformanceCaveat: false
  if (!renderer) {
    const fallbackCanvas = document.createElement('canvas');
    let creationReason = '';
    const onErr = (ev: Event) => {
      const msg = (ev as WebGLContextEvent).statusMessage;
      if (msg) creationReason = msg;
    };
    fallbackCanvas.addEventListener('webglcontextcreationerror', onErr);
    const attrs: WebGLContextAttributes = {
      alpha,
      antialias: false,
      depth: true,
      stencil: false,
      powerPreference: 'default',
      failIfMajorPerformanceCaveat: false,
      preserveDrawingBuffer,
    };
    const gl2 = fallbackCanvas.getContext('webgl2', attrs) as WebGL2RenderingContext | null;
    fallbackCanvas.removeEventListener('webglcontextcreationerror', onErr);
    if (gl2) {
      renderer = tryCreate(false, gl2, fallbackCanvas);
    } else {
      attemptErrors.push(
        `explicit-webgl2: returned null${creationReason ? ` [${creationReason}]` : ''}`,
      );
    }
  }

  // Attempt 4: Ultra-minimal WebGL2 context attributes for restrictive mobile/iframe WebViews
  if (!renderer) {
    const minimalCanvas = document.createElement('canvas');
    let creationReason = '';
    const onErr = (ev: Event) => {
      const msg = (ev as WebGLContextEvent).statusMessage;
      if (msg) creationReason = msg;
    };
    minimalCanvas.addEventListener('webglcontextcreationerror', onErr);
    const gl2Minimal = minimalCanvas.getContext('webgl2', {
      powerPreference: 'default',
      failIfMajorPerformanceCaveat: false,
    }) as WebGL2RenderingContext | null;
    minimalCanvas.removeEventListener('webglcontextcreationerror', onErr);
    if (gl2Minimal) {
      renderer = tryCreate(false, gl2Minimal, minimalCanvas);
    } else {
      attemptErrors.push(
        `minimal-webgl2: returned null${creationReason ? ` [${creationReason}]` : ''}`,
      );
    }
  }

  if (!renderer) {
    console.warn(`[${label}] WebGLRenderer initialization failed across all fallbacks:`, {
      attempts: attemptErrors,
      isMobile,
      devicePixelRatio: typeof window !== 'undefined' ? window.devicePixelRatio : 1,
      viewport:
        typeof window !== 'undefined' ? `${window.innerWidth}x${window.innerHeight}` : 'unknown',
    });
    throw new Error(attemptErrors[0] || 'WebGL context unavailable');
  }

  const gl = renderer.getContext();
  const isSoftwareGl = detectSoftwareGlFromContext(gl);
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  const maxSafePixelRatio = isSoftwareGl ? 1.0 : Math.min(dpr, isMobile ? 1.25 : 2);

  return { renderer, isSoftwareGl, maxSafePixelRatio };
}
