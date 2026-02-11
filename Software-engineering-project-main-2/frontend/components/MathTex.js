import { useMemo } from "react";
import katex from "katex";

export default function MathTex({ text = "", display = false }) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(text, {
        displayMode: display,
        throwOnError: false,
        strict: "ignore",
      });
    } catch {
      return text;
    }
  }, [text, display]);

  return <span dangerouslySetInnerHTML={{ __html: html }} />;
}

