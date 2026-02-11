import MathTex from "./MathTex";

export default function MathRich({ text = "" }) {
  if (!text) return null;
  const out = [];
  const blocks = text.split(/(\$\$[^$]+\$\$)/g);
  blocks.forEach((chunk, i) => {
    if (/^\$\$[^$]+\$\$$/.test(chunk)) {
      const inner = chunk.slice(2, -2);
      out.push(<div key={`b${i}`} style={{ margin: "6px 0" }}><MathTex text={inner} display /></div>);
    } else {
      const inline = chunk.split(/(\$[^$]+\$)/g);
      inline.forEach((seg, j) => {
        if (/^\$[^$]+\$/.test(seg)) out.push(<MathTex key={`i${i}-${j}`} text={seg.slice(1, -1)} />);
        else if (seg) out.push(<span key={`t${i}-${j}`}>{seg}</span>);
      });
    }
  });
  return <>{out}</>;
}

