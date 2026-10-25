import design from './design.json'

/** CSS and browser/React animation drivers consume the same semantic timings. */
export const motionTiming = design.motion
export const processEase = design.motion.processEase as [number,number,number,number]
export const processEasing = `cubic-bezier(${processEase.join(',')})`
export const seconds = (milliseconds: number) => milliseconds / 1000
