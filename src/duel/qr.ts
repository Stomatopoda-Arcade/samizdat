/** QR text longer than this is drawn at error-correction level L instead of M (see design.md). */
export const QR_LEVEL_L_THRESHOLD = 1200;

export function qrErrorLevel(text: string): 'M' | 'L' {
  return text.length > QR_LEVEL_L_THRESHOLD ? 'L' : 'M';
}
