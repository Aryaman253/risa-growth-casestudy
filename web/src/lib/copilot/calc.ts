/** Safe arithmetic evaluator (no eval): numbers, + - * / ^ %, parentheses, unary minus, commas in numbers. */
export function calculate(expr: string): number {
  const src = expr.replace(/,/g, "").replace(/₹/g, "").trim();
  if (!src) throw new Error("Empty expression");
  if (src.length > 300) throw new Error("Expression too long");
  const tokens: (number | string)[] = [];
  const re = /\s*(\d+(?:\.\d+)?(?:e[+-]?\d+)?|[()+\-*/^%])/giy;
  let m: RegExpExecArray | null;
  let pos = 0;
  while (pos < src.length) {
    re.lastIndex = pos;
    m = re.exec(src);
    if (!m) throw new Error(`Unexpected character at ${pos}: "${src.slice(pos, pos + 10)}"`);
    const t = m[1];
    tokens.push(/^\d/.test(t) ? Number(t) : t);
    pos = re.lastIndex;
    while (src[pos] === " ") pos++;
  }
  let i = 0;
  const peek = () => tokens[i];
  const next = () => tokens[i++];
  function primary(): number {
    const t = next();
    if (typeof t === "number") {
      if (peek() === "%") {
        next();
        return t / 100;
      }
      return t;
    }
    if (t === "-") return -primary();
    if (t === "+") return primary();
    if (t === "(") {
      const v = expression();
      if (next() !== ")") throw new Error("Missing )");
      if (peek() === "%") {
        next();
        return v / 100;
      }
      return v;
    }
    throw new Error(`Unexpected token ${String(t)}`);
  }
  function power(): number {
    const b = primary();
    if (peek() === "^") {
      next();
      return Math.pow(b, power());
    }
    return b;
  }
  function term(): number {
    let v = power();
    while (peek() === "*" || peek() === "/") {
      const op = next();
      const r = power();
      if (op === "/" && r === 0) throw new Error("Division by zero");
      v = op === "*" ? v * r : v / r;
    }
    return v;
  }
  function expression(): number {
    let v = term();
    while (peek() === "+" || peek() === "-") {
      const op = next();
      const r = term();
      v = op === "+" ? v + r : v - r;
    }
    return v;
  }
  const v = expression();
  if (i < tokens.length) throw new Error(`Unexpected token ${String(tokens[i])}`);
  if (!Number.isFinite(v)) throw new Error("Result is not finite");
  return v;
}
