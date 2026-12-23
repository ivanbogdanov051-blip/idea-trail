// Collision groups: membership in the high 16 bits, filter in the low 16.
const S = 1, P = 2, RD = 4, D = 8, BALL = 16;
const g = (m, f) => ((m << 16) | f) >>> 0;
export const G = {
  static: g(S, 0xffff), player: g(P, S | P | BALL | D), ragdoll: g(RD, S | BALL), debris: g(D, S | D | P | BALL), ball: g(BALL, S | P | RD | D | BALL),
  qStatic: g(0xffff, S), qAll: g(0xffff, S | P | RD | BALL), qSolid: g(0xffff, S | BALL),
};
