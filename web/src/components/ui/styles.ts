/**
 * Class strings shared by the interactive primitives in this folder.
 * Plain strings so callers can compose them with `cn()`.
 */

/** Keyboard focus ring in the focus token. The offset shows the background behind the control. */
export const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'

/**
 * Grows the tap target to at least 44×44px around the control without changing how big it looks
 * (an invisible ::before, centred). Makes the host `relative`; an `absolute`/`fixed` className still wins.
 * A scrolling parent clips the extension, so controls in scroll rows should be ≥36px themselves.
 */
export const hitArea = 'relative before:absolute before:inset-[min(0px,calc((100%_-_2.75rem)/2))]'
