/** Safe evaluator for the OptiFine CEM expression language (Fresh Animations compatible).
 * Never uses eval/Function. Supports variadic lazy if(), in(), exp(), persistent
 * variables and all standard CEM math functions. Unsupported identifiers/functions
 * resolve to zero unless strict:true is set.
 */
const FUNCTIONS = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  asin: (v) => Math.asin(Math.max(-1, Math.min(1, v))),
  acos: (v) => Math.acos(Math.max(-1, Math.min(1, v))),
  atan: Math.atan,
  atan2: Math.atan2,
  abs: Math.abs,
  sqrt: (v) => (v >= 0 ? Math.sqrt(v) : 0),
  exp: (v) => Math.exp(Math.max(-700, Math.min(700, v))),
  log: (v) => (v > 0 ? Math.log(v) : 0),
  floor: Math.floor,
  ceil: Math.ceil,
  round: Math.round,
  frac: (v) => v - Math.floor(v),
  signum: (v) => (v > 0 ? 1 : v < 0 ? -1 : 0),
  min: (...args) => (args.length ? Math.min(...args) : 0),
  max: (...args) => (args.length ? Math.max(...args) : 0),
  pow: (a, b) => {
    const r = Math.pow(a, b);
    return Number.isFinite(r) ? r : 0;
  },
  clamp: (v, lo, hi) => Math.max(lo, Math.min(hi, v)),
  torad: (v) => (v * Math.PI) / 180,
  todeg: (v) => (v * 180) / Math.PI,
  between: (v, lo, hi) => (v >= lo && v <= hi ? 1 : 0),
  equals: (a, b, e = 0.00001) => (Math.abs(a - b) <= e ? 1 : 0),
  in: (x, ...values) => (values.some((v) => Math.abs(x - v) <= 1e-6) ? 1 : 0),
  random: (seed = 0) => {
    const x = Math.sin(Number(seed) * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  },
};

const PRECEDENCE = {
  '||': 1, '&&': 2,
  '==': 3, '!=': 3,
  '<': 4, '<=': 4, '>': 4, '>=': 4,
  '+': 5, '-': 5,
  '*': 6, '/': 6, '%': 6,
  '^': 7,
};

function tokenize(source) {
  const out = [];
  let i = 0;
  while (i < source.length) {
    const rest = source.slice(i);
    const ws = rest.match(/^\s+/);
    if (ws) { i += ws[0].length; continue; }
    const num = rest.match(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/);
    if (num) { out.push({ t: 'number', v: Number(num[0]) }); i += num[0].length; continue; }
    const id = rest.match(/^[A-Za-z_][A-Za-z0-9_.]*/);
    if (id) { out.push({ t: 'id', v: id[0] }); i += id[0].length; continue; }
    const op = rest.match(/^(?:<=|>=|==|!=|&&|\|\||[()+\-*/%^!,<>])/);
    if (op) { out.push({ t: op[0], v: op[0] }); i += op[0].length; continue; }
    throw new SyntaxError(`Unsupported CEM token near: ${rest.slice(0, 16)}`);
  }
  out.push({ t: 'eof' });
  return out;
}

export function compileCemExpression(source, { strict = false } = {}) {
  if (typeof source === 'number') return () => source;
  const tokens = tokenize(String(source));
  let p = 0;
  const peek = () => tokens[p];
  const take = () => tokens[p++];

  function primary() {
    const token = take();
    if (token.t === 'number') return () => token.v;
    if (token.t === '(') {
      const e = expression(0);
      if (take().t !== ')') throw new SyntaxError('Expected )');
      return e;
    }
    if (token.t === '-' || token.t === '+' || token.t === '!') {
      const e = primary();
      return (c) => {
        const v = e(c);
        return token.t === '-' ? -v : token.t === '!' ? (v ? 0 : 1) : v;
      };
    }
    if (token.t !== 'id') throw new SyntaxError('Expected value');
    const name = token.v;
    if (peek().t === '(') {
      take();
      const args = [];
      if (peek().t !== ')') {
        do {
          args.push(expression(0));
          if (peek().t !== ',') break;
          take();
        } while (true);
      }
      if (take().t !== ')') throw new SyntaxError('Expected function )');
      if (name === 'if') {
        return (c) => {
          for (let i = 0; i + 1 < args.length; i += 2) {
            if (args[i](c)) {
              const v = Number(args[i + 1](c));
              return Number.isFinite(v) ? v : 0;
            }
          }
          if (args.length % 2 === 1) {
            const v = Number(args[args.length - 1](c));
            return Number.isFinite(v) ? v : 0;
          }
          return 0;
        };
      }
      return (c) => {
        const fn = FUNCTIONS[name];
        if (!fn) {
          if (strict) throw new Error(`Unsupported CEM function: ${name}`);
          return 0;
        }
        const v = Number(fn(...args.map((a) => a(c))));
        return Number.isFinite(v) ? v : 0;
      };
    }
    if (name === 'true') return () => 1;
    if (name === 'false') return () => 0;
    if (name === 'pi') return () => Math.PI;
    return (c) => {
      if (Object.hasOwn(c, name)) return Number(c[name]) || 0;
      if (strict) throw new Error(`Unknown CEM variable: ${name}`);
      return 0;
    };
  }

  function expression(min) {
    let left = primary();
    while (PRECEDENCE[peek().t] >= min) {
      const op = take().t;
      const prec = PRECEDENCE[op];
      const right = expression(prec + (op === '^' ? 0 : 1));
      const old = left;
      left = (c) => {
        const a = old(c);
        if (op === '&&' && !a) return 0;
        if (op === '||' && a) return 1;
        const b = right(c);
        switch (op) {
          case '+': return a + b;
          case '-': return a - b;
          case '*': return a * b;
          case '/': return b === 0 ? 0 : a / b;
          case '%': return b === 0 ? 0 : a % b;
          case '^': return a ** b;
          case '<': return +(a < b);
          case '<=': return +(a <= b);
          case '>': return +(a > b);
          case '>=': return +(a >= b);
          case '==': return +(a === b);
          case '!=': return +(a !== b);
          case '&&': return +(!!b);
          case '||': return +(!!b);
          default: return 0;
        }
      };
    }
    return left;
  }

  const result = expression(1);
  if (peek().t !== 'eof') throw new SyntaxError(`Unexpected token ${peek().t}`);
  return (context) => {
    const v = result(context ?? {});
    return Number.isFinite(v) ? v : 0;
  };
}

export function evaluateCemExpression(source, context, options) {
  return compileCemExpression(source, options)(context);
}
