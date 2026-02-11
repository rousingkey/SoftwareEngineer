import MathRich from "./MathRich";

function toInlineLatex(s = "") {
  if (!s) return s;
  if (/\$[^$]+\$/.test(s) || /\$\$[^$]+\$\$/.test(s)) return s;
  let out = s;
  out = out.replace(/\b([A-Za-z])\s*\^\s*([A-Za-z0-9+\-]+)\b/g, (_m, b, e) => `$${b}^{${e}}$`);
  out = out.replace(/\b([A-Za-z])([0-9]+)(?![A-Za-z0-9])/g, (_m, b, e) => `$${b}^{${e}}$`);
  out = out.replace(/\be\s*([A-Za-df-z])\b/gi, (_m, v) => `$e^{${v}}$`);
  out = out.replace(/\b([0-9]+)\s*\/\s*\(([^\)]+)\)/g, (_m, a, b) => `$\\frac{${a}}{${b}}$`);
  out = out.replace(/\b([0-9]+)\s*\/\s*([A-Za-z][A-Za-z0-9]*)\b/g, (_m, a, b) => `$\\frac{${a}}{${b}}$`);
  out = out.replace(/\bd\s*\/\s*dx\b/gi, "$\\frac{d}{dx}$");
  out = out.replace(/\bdx\s*\/\s*dx\b/gi, "$\\frac{d}{dx}$");
  out = out.replace(/\b(dxdx|ddx)\b/gi, "$\\frac{d}{dx}$");
  out = out.replace(/\b(sin|cos|tan|ln)\s*\(([^\)]+)\)/gi, (_m, fn, arg) => `$\\${fn.toLowerCase()}(${arg})$`);
  out = out.replace(/=\s*([A-Za-z])([0-9]+)\b/g, (_m, b, e) => `= $${b}^{${e}}$`);
  return out;
}

export default function AutoMath({ text = "" }) {
  return <MathRich text={toInlineLatex(text)} />;
}

