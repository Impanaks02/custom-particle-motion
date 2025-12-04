export enum MovementType {
  FLOAT = 'float',
  SPIRAL = 'spiral',
  VORTEX = 'vortex',
  PULSE = 'pulse',
  RAIN = 'rain',
  EXPLOSION = 'explosion'
}

export interface ParticleConfig {
  /** The primary color of the particles in Hex format */
  color: string;
  /** Background color of the scene in Hex format */
  backgroundColor: string;
  /** Number of particles (recommended 1000-20000) */
  count: number;
  /** Base size of particles */
  size: number;
  /** Speed of animation */
  speed: number;
  /** The type of mathematical movement pattern */
  movementType: MovementType;
  /** Chaos factor (randomness) 0-1 */
  noise: number;
  /** A short description of what was generated */
  description: string;
}

export interface AIResponse {
  config: ParticleConfig;
}