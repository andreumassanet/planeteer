/** A phone or a tablet: nothing hovers over it, and it is pressed with a finger. */
export const handheld = typeof matchMedia === 'function' && matchMedia('(hover: none) and (pointer: coarse)').matches;
