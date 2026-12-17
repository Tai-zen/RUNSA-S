export type RunsaLightingMode = 'studio' | 'full';

export interface RunsaPose {
  x?: number;
  y?: number;
  z?: number;
  rotX?: number;
  rotY?: number;
  scale?: number;
  ringX?: string;
  ringY?: string;
  ringScale?: number;
  ringOpacity?: number;
}

export interface RunsaScenePoses {
  desktop: RunsaPose[];
  mobile: RunsaPose[];
}

export interface RunsaShowcaseOptions {
  initialScene?: number;
  initialLighting?: RunsaLightingMode;
  initialOrbit?: boolean;
  showHalo?: boolean;
  enableParallax?: boolean;
  injectStyles?: boolean;
  poses?: RunsaScenePoses;
}

export interface RunsaShowcaseController {
  setScene: (idx: number) => void;
  setPose: (pose: RunsaPose) => void;
  setOrbitMode: (enabled: boolean) => void;
  setLighting: (mode?: RunsaLightingMode) => void;
  resetView: () => void;
  resize: () => void;
  destroy: () => void;
}

export declare const DEFAULT_SCENE_POSES: RunsaScenePoses;

export declare function mountRunsa3DShowcase(
  container: HTMLElement,
  options?: RunsaShowcaseOptions
): RunsaShowcaseController;
