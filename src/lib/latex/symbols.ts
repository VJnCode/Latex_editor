/**
 * Symbol palette catalog.
 *
 * `insert` is the LaTeX inserted at the cursor. Every empty `{}` is a placeholder:
 * the cursor lands in the first one, and any selected text is wrapped into it.
 * `preview` (optional) is what the palette button renders; defaults to `insert`.
 */
export interface LatexSymbol {
  id: string;
  label: string;
  insert: string;
  preview?: string;
  keywords?: string[];
}

export interface SymbolCategory {
  id: string;
  label: string;
  symbols: LatexSymbol[];
}

const cmd = (name: string, label = name, keywords: string[] = []): LatexSymbol => ({
  id: name,
  label,
  insert: `\\${name}`,
  keywords,
});

const tpl = (
  id: string,
  label: string,
  insert: string,
  preview: string,
  keywords: string[] = [],
): LatexSymbol => ({ id, label, insert, preview, keywords });

const lit = (id: string, label: string, insert: string, keywords: string[] = []): LatexSymbol => ({
  id,
  label,
  insert,
  keywords,
});

const greekLower = [
  "alpha",
  "beta",
  "gamma",
  "delta",
  "epsilon",
  "varepsilon",
  "zeta",
  "eta",
  "theta",
  "vartheta",
  "iota",
  "kappa",
  "lambda",
  "mu",
  "nu",
  "xi",
  "pi",
  "varpi",
  "rho",
  "varrho",
  "sigma",
  "varsigma",
  "tau",
  "upsilon",
  "phi",
  "varphi",
  "chi",
  "psi",
  "omega",
];
const greekUpper = [
  "Gamma",
  "Delta",
  "Theta",
  "Lambda",
  "Xi",
  "Pi",
  "Sigma",
  "Upsilon",
  "Phi",
  "Psi",
  "Omega",
];

export const SYMBOL_CATEGORIES: SymbolCategory[] = [
  {
    id: "greek",
    label: "Greek",
    symbols: [...greekLower, ...greekUpper].map((g) => cmd(g, g, ["greek", "letter"])),
  },
  {
    id: "operators",
    label: "Operators",
    symbols: [
      lit("plus", "plus", "+", ["add"]),
      lit("minus", "minus", "-", ["subtract"]),
      cmd("pm", "plus-minus"),
      cmd("mp", "minus-plus"),
      cmd("times", "times", ["multiply", "cross"]),
      cmd("div", "divide"),
      cmd("cdot", "dot product", ["multiply"]),
      cmd("ast", "asterisk"),
      cmd("star"),
      cmd("circ", "compose"),
      cmd("bullet"),
      cmd("cap", "intersection"),
      cmd("cup", "union"),
      cmd("sqcap", "square cap"),
      cmd("sqcup", "square cup"),
      cmd("vee", "or"),
      cmd("wedge", "and"),
      cmd("setminus", "set minus"),
      cmd("oplus", "direct sum", ["xor"]),
      cmd("ominus"),
      cmd("otimes", "tensor product"),
      cmd("oslash"),
      cmd("odot"),
      cmd("wr", "wreath product"),
      cmd("triangleleft"),
      cmd("triangleright"),
      cmd("bigtriangleup"),
      cmd("bigtriangledown"),
      cmd("lhd", "normal subgroup"),
      cmd("rhd"),
      cmd("unlhd"),
      cmd("unrhd"),
      lit("slash", "slash", "/"),
      cmd("backslash"),
    ],
  },
  {
    id: "relations",
    label: "Relations",
    symbols: [
      lit("eq", "equals", "="),
      cmd("neq", "not equal"),
      lit("lt", "less than", "<"),
      lit("gt", "greater than", ">"),
      cmd("leq", "less or equal"),
      cmd("geq", "greater or equal"),
      cmd("ll", "much less"),
      cmd("gg", "much greater"),
      cmd("approx", "approximately"),
      cmd("sim", "similar"),
      cmd("simeq"),
      cmd("cong", "congruent"),
      cmd("equiv", "equivalent", ["identical"]),
      cmd("propto", "proportional"),
      cmd("in", "element of"),
      cmd("notin", "not element of"),
      cmd("ni", "contains"),
      cmd("subset"),
      cmd("supset"),
      cmd("subseteq"),
      cmd("supseteq"),
      cmd("perp", "perpendicular"),
      cmd("parallel"),
      cmd("mid", "divides"),
      cmd("models"),
      cmd("vdash", "proves"),
      cmd("prec"),
      cmd("succ"),
    ],
  },
  {
    id: "arrows",
    label: "Arrows",
    symbols: [
      cmd("to", "to", ["arrow", "maps"]),
      cmd("leftarrow"),
      cmd("rightarrow"),
      cmd("leftrightarrow"),
      cmd("Rightarrow", "implies"),
      cmd("Leftarrow", "implied by"),
      cmd("Leftrightarrow", "iff"),
      cmd("longrightarrow"),
      cmd("Longrightarrow"),
      cmd("mapsto", "maps to"),
      cmd("hookrightarrow", "injection"),
      cmd("uparrow"),
      cmd("downarrow"),
      cmd("nearrow"),
      cmd("searrow"),
      cmd("rightleftharpoons", "equilibrium"),
    ],
  },
  {
    id: "fractions",
    label: "Fractions",
    symbols: [
      tpl("frac", "fraction", "\\frac{}{}", "\\frac{a}{b}", ["divide"]),
      tpl("dfrac", "display fraction", "\\dfrac{}{}", "\\dfrac{a}{b}"),
      tpl("inline-frac", "slash fraction", "{}/{}", "a/b"),
      tpl("sqrt", "square root", "\\sqrt{}", "\\sqrt{x}", ["root"]),
      tpl("nthroot", "nth root", "\\sqrt[n]{}", "\\sqrt[n]{x}", ["root"]),
      tpl("deriv", "derivative", "\\frac{d}{dx}", "\\frac{d}{dx}", ["differential"]),
      tpl("dydx", "dy/dx", "\\frac{d{}}{dx}", "\\frac{dy}{dx}", ["derivative"]),
      tpl("d2", "second derivative", "\\frac{d^2{}}{dx^2}", "\\frac{d^2 f}{dx^2}"),
      tpl(
        "partial-frac",
        "partial derivative",
        "\\frac{\\partial {}}{\\partial x}",
        "\\frac{\\partial f}{\\partial x}",
      ),
      tpl("binom", "binomial", "\\binom{}{}", "\\binom{n}{k}", ["choose"]),
    ],
  },
  {
    id: "scripts",
    label: "Scripts & accents",
    symbols: [
      tpl("sup", "superscript", "^{}", "x^{a}", ["power", "exponent"]),
      tpl("sub", "subscript", "_{}", "x_{n}", ["index"]),
      tpl("subsup", "sub & superscript", "_{}^{}", "x_{n}^{a}"),
      tpl("presub", "pre-scripts", "{\\,}_{}^{}C", "{}_{a}^{b}C"),
      tpl("prime", "prime", "'", "f'"),
      tpl("hat", "hat", "\\hat{}", "\\hat{x}"),
      tpl("widehat", "wide hat", "\\widehat{}", "\\widehat{xy}"),
      tpl("bar", "bar", "\\bar{}", "\\bar{x}", ["mean"]),
      tpl("overline", "overline", "\\overline{}", "\\overline{xy}"),
      tpl("underline", "underline", "\\underline{}", "\\underline{x}"),
      tpl("vec", "vector", "\\vec{}", "\\vec{v}", ["arrow"]),
      tpl("dot", "dot", "\\dot{}", "\\dot{x}", ["time derivative"]),
      tpl("ddot", "double dot", "\\ddot{}", "\\ddot{x}"),
      tpl("tilde", "tilde", "\\tilde{}", "\\tilde{x}"),
      tpl("overbrace", "overbrace", "\\overbrace{}^{}", "\\overbrace{a+b}^{n}"),
      tpl("underbrace", "underbrace", "\\underbrace{}_{}", "\\underbrace{a+b}_{n}"),
    ],
  },
  {
    id: "calculus",
    label: "Calculus",
    symbols: [
      cmd("int", "integral"),
      tpl("int-limits", "definite integral", "\\int_{}^{}", "\\int_{a}^{b}"),
      tpl("int-full", "integral of f", "\\int_{a}^{b} f(x)\\,dx", "\\int_{a}^{b} f(x)\\,dx"),
      tpl("int-double", "double integral", "\\iint_{D} f(x,y)\\,dA", "\\iint_{D} f(x,y)\\,dA"),
      cmd("iint", "double integral"),
      cmd("iiint", "triple integral"),
      cmd("oint", "contour integral"),
      tpl("lim", "limit", "\\lim_{x \\to {}}", "\\lim_{x \\to a}"),
      tpl("laplace", "Laplace transform", "\\mathcal{L}\\{f(t)\\}", "\\mathcal{L}\\{f(t)\\}"),
      cmd("partial", "partial"),
      cmd("nabla", "nabla", ["gradient", "del"]),
      cmd("infty", "infinity"),
      cmd("prime"),
    ],
  },
  {
    id: "big",
    label: "Big operators",
    symbols: [
      cmd("sum", "sum", ["sigma"]),
      tpl("sum-limits", "sum with limits", "\\sum_{}^{}", "\\sum_{i=0}^{n}"),
      cmd("prod", "product"),
      tpl("prod-limits", "product with limits", "\\prod_{}^{}", "\\prod_{i=0}^{n}"),
      cmd("coprod", "coproduct"),
      tpl("coprod-limits", "coproduct with limits", "\\coprod_{}^{}", "\\coprod_{i=0}^{n}"),
      cmd("bigcup", "big union"),
      tpl("bigcup-limits", "union with limits", "\\bigcup_{}^{}", "\\bigcup_{i=0}^{n}"),
      cmd("bigcap", "big intersection"),
      tpl("bigcap-limits", "intersection with limits", "\\bigcap_{}^{}", "\\bigcap_{i=0}^{n}"),
      cmd("bigvee"),
      tpl("bigvee-limits", "big or with limits", "\\bigvee_{}^{}", "\\bigvee_{i=0}^{n}"),
      cmd("bigwedge"),
      tpl("bigwedge-limits", "big and with limits", "\\bigwedge_{}^{}", "\\bigwedge_{i=0}^{n}"),
      cmd("bigoplus"),
      cmd("bigotimes"),
      tpl("bigotimes-limits", "tensor with limits", "\\bigotimes_{}^{}", "\\bigotimes_{i=0}^{n}"),
      cmd("bigodot"),
      cmd("biguplus"),
      tpl(
        "biguplus-limits",
        "disjoint union with limits",
        "\\biguplus_{}^{}",
        "\\biguplus_{i=0}^{n}",
      ),
      cmd("bigsqcup"),
    ],
  },
  {
    id: "brackets",
    label: "Brackets",
    symbols: [
      tpl("paren", "parentheses", "\\left( {} \\right)", "\\left( x \\right)"),
      tpl("square", "square brackets", "\\left[ {} \\right]", "\\left[ x \\right]"),
      tpl("brace", "braces", "\\left\\{ {} \\right\\}", "\\left\\{ x \\right\\}", ["set"]),
      tpl("abs", "absolute value", "\\left| {} \\right|", "\\left| x \\right|"),
      tpl("norm", "norm", "\\left\\| {} \\right\\|", "\\left\\| x \\right\\|"),
      tpl("angle", "angle brackets", "\\langle {} \\rangle", "\\langle x \\rangle", [
        "inner product",
      ]),
      tpl("floor", "floor", "\\lfloor {} \\rfloor", "\\lfloor x \\rfloor"),
      tpl("ceil", "ceiling", "\\lceil {} \\rceil", "\\lceil x \\rceil"),
    ],
  },
  {
    id: "structures",
    label: "Matrices & cases",
    symbols: [
      tpl(
        "cases",
        "cases",
        "\\begin{cases} {} & \\text{if } x > 0 \\\\ 0 & \\text{otherwise} \\end{cases}",
        "x = \\begin{cases} a & \\text{if } b \\\\ c & \\text{else} \\end{cases}",
        ["piecewise"],
      ),
      tpl(
        "pmatrix",
        "matrix ( )",
        "\\begin{pmatrix} {} & b \\\\ c & d \\end{pmatrix}",
        "\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}",
      ),
      tpl(
        "bmatrix",
        "matrix [ ]",
        "\\begin{bmatrix} {} & b \\\\ c & d \\end{bmatrix}",
        "\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}",
      ),
      tpl(
        "vmatrix",
        "determinant",
        "\\begin{vmatrix} {} & b \\\\ c & d \\end{vmatrix}",
        "\\begin{vmatrix} a & b \\\\ c & d \\end{vmatrix}",
      ),
      tpl(
        "aligned",
        "aligned equations",
        "\\begin{aligned} {} &= b \\\\ c &= d \\end{aligned}",
        "\\begin{aligned} a &= b \\\\ c &= d \\end{aligned}",
      ),
    ],
  },
  {
    id: "misc",
    label: "Logic & sets",
    symbols: [
      cmd("forall", "for all"),
      cmd("exists", "exists"),
      cmd("nexists", "not exists"),
      cmd("neg", "not"),
      cmd("land", "logical and"),
      cmd("lor", "logical or"),
      cmd("emptyset", "empty set"),
      cmd("therefore"),
      cmd("because"),
      tpl("reals", "real numbers", "\\mathbb{R}", "\\mathbb{R}"),
      tpl("naturals", "natural numbers", "\\mathbb{N}", "\\mathbb{N}"),
      tpl("integers", "integers", "\\mathbb{Z}", "\\mathbb{Z}"),
      tpl("rationals", "rationals", "\\mathbb{Q}", "\\mathbb{Q}"),
      tpl("complex", "complex numbers", "\\mathbb{C}", "\\mathbb{C}"),
      cmd("aleph"),
      cmd("hbar", "h-bar", ["planck"]),
      cmd("ell"),
      cmd("Re", "real part"),
      cmd("Im", "imaginary part"),
      cmd("angle"),
      tpl("degree", "degree", "^\\circ", "90^\\circ"),
      cmd("ldots", "dots"),
      cmd("cdots", "centered dots"),
      cmd("vdots", "vertical dots"),
      cmd("ddots", "diagonal dots"),
    ],
  },
  {
    id: "functions",
    label: "Functions",
    symbols: [
      ...[
        "sin",
        "cos",
        "tan",
        "cot",
        "sec",
        "csc",
        "arcsin",
        "arccos",
        "arctan",
        "sinh",
        "cosh",
        "tanh",
      ].map((f) => cmd(f, f, ["trig"])),
      ...["log", "ln", "exp", "max", "min", "sup", "inf", "det", "gcd", "deg"].map((f) => cmd(f)),
      tpl("log-base", "log base", "\\log_{}", "\\log_{b}"),
      tpl("text", "text", "\\text{}", "\\text{abc}"),
      tpl("mathrm", "upright", "\\mathrm{}", "\\mathrm{d}"),
      tpl("mathbf", "bold", "\\mathbf{}", "\\mathbf{v}"),
      tpl("mathcal", "calligraphic", "\\mathcal{}", "\\mathcal{F}"),
    ],
  },
];

export const ALL_SYMBOLS: (LatexSymbol & { category: string })[] = SYMBOL_CATEGORIES.flatMap((c) =>
  c.symbols.map((s) => ({ ...s, category: c.id })),
);

/** Case-insensitive search across label, LaTeX source and keywords. */
export function searchSymbols(query: string) {
  const q = query.trim().toLowerCase().replace(/^\\/, "");
  if (!q) return [];
  return ALL_SYMBOLS.filter(
    (s) =>
      s.label.toLowerCase().includes(q) ||
      s.insert.toLowerCase().includes(q) ||
      s.keywords?.some((k) => k.includes(q)),
  );
}
