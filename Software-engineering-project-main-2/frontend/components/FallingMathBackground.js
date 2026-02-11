import { useEffect, useRef } from "react";

export default function FallingMathBackground({ color = "#000000ff", children }) {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (container) {
      container.style.backgroundColor = color;

      // Luminance calculation for text contrast
      const c = color.replace("#", "");
      const r = parseInt(c.substring(0, 2), 16) / 255;
      const g = parseInt(c.substring(2, 4), 16) / 255;
      const b = parseInt(c.substring(4, 6), 16) / 255;
      const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;

      container.style.color = luminance > 0.6 ? "#000" : "#fff";
    }
  }, [color]);

  return (
    <div
      ref={containerRef}
      style={{
        position: "fixed", // changed from absolute
        top: 0,
        left: 0,
        height: "100vh",
        width: "100%",
        zIndex: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        transition: "background-color 0.5s ease",
        fontFamily: "Arial, sans-serif",
      }}
    >
      {children || <h1></h1>}
    </div>
  );
}