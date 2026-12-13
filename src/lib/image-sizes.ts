/**
 * `sizes` values that match the rendered widths in CSS. Keep in step with
 * tokens.css: --measure (47rem), the hero's max width (--measure + 10rem)
 * and --gutter (clamp(1.25rem, 4vw, 2.5rem): 1.25rem up to 31.25rem wide,
 * then 4vw, so content is 92vw).
 */
export const PROSE_SIZES =
  "(min-width: 51.25rem) 47rem, (min-width: 31.25rem) 92vw, calc(100vw - 2.5rem)";

export const HERO_SIZES =
  "(min-width: 62rem) 57rem, (min-width: 31.25rem) 92vw, calc(100vw - 2.5rem)";
