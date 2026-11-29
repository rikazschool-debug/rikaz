/** باركود CODE128 (مجموعة C للأرقام الزوجية، وإلا B) كـ SVG نصي لبطاقات الطلاب؛ بديل jsbarcode في الويب دون حزم جديدة. */
const P = "212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112".split(" ");
export const CODE128_PATTERNS = P;

/** قيم الرموز (بما فيها البداية والمجموع الاختباري والنهاية). */
export function code128Values(text: string): number[] {
  const codes: number[] = [];
  if (/^\d+$/.test(text) && text.length % 2 === 0) {
    codes.push(105);
    for (let i = 0; i < text.length; i += 2) codes.push(Number(text.slice(i, i + 2)));
  } else {
    codes.push(104);
    for (const ch of text) { const c = ch.charCodeAt(0) - 32; codes.push(c >= 0 && c < 95 ? c : 0); }
  }
  const sum = codes.reduce((a, c, i) => a + c * (i === 0 ? 1 : i), 0);
  return [...codes, sum % 103, 106];
}
export function code128Svg(text: string, opt: { module?: number; height?: number; font?: number } = {}): string {
  const m = opt.module ?? 2, h = opt.height ?? 60, f = opt.font ?? 12, quiet = 10 * m;
  let x = quiet; let bars = "";
  for (const v of code128Values(text)) {
    const w = P[v]!;
    for (let i = 0; i < w.length; i++) { const n = Number(w[i]) * m; if (i % 2 === 0) bars += `<rect x="${x}" y="0" width="${n}" height="${h}"/>`; x += n; }
  }
  const W = x + quiet; const safe = text.replace(/[&<>"']/g, "");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${h + f + 6}" width="${W}" height="${h + f + 6}"><g fill="#000">${bars}</g><text x="${W / 2}" y="${h + f + 2}" font-size="${f}" text-anchor="middle" font-family="monospace">${safe}</text></svg>`;
}
