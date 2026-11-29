// Lullock's constants: one slow ring, eight wooden pieces, nothing that hurries.
export const PIECES = 8;
/** Degrees a piece may be off before it settles into place. */
export const SNAP_DEGREES = 5;
/** How fast a piece turns while dragged or keyed, in degrees per second. */
export const TURN_SPEED = 55;
/** Seconds the ring takes to ease a piece into its settled slot. */
export const SETTLE_SECONDS = 0.9;
/** The session's sky: dusk at the start, deep night when the ring is whole. */
export const SKY_START = { top: [58, 74, 110], bottom: [214, 158, 118] };
export const SKY_END = { top: [10, 14, 32], bottom: [32, 40, 66] };
/** Ambient sound starts here and fades to here as pieces settle. */
export const VOLUME_START = 0.5;
export const VOLUME_END = 0.07;
/** One slow breath: seconds in, seconds out, breaths before good night. */
export const BREATH_IN_SECONDS = 5;
export const BREATH_OUT_SECONDS = 5;
export const BREATH_COUNT = 3;
/** Fixed step for the world, so a staged screenshot always lands the same way. */
export const STEP = 1 / 60;
/** The ring's inner and outer edge, as a share of the smaller canvas side. */
export const RING_INNER = 0.2;
export const RING_OUTER = 0.31;
/** The ring's centre, as a share of the canvas height (the title lives above it). */
export const RING_CY = 0.47;
