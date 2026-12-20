/**
 * True when running on a phone or tablet browser. Always false in the editor and in
 * environments without a browser `navigator` (such as Node), so importing the library
 * does not require the bundler's `WL_EDITOR` define to be present.
 */
export const isMobile =
    !(typeof WL_EDITOR !== 'undefined' && WL_EDITOR) &&
    typeof navigator !== 'undefined' &&
    typeof navigator.userAgent === 'string' &&
    /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
