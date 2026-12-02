import { useState } from "react";

function detectWebGL() {
  if (typeof document === "undefined") return true;
  try {
    const canvas = document.createElement("canvas");
    const context =
      canvas.getContext("webgl2") ??
      canvas.getContext("webgl") ??
      canvas.getContext("experimental-webgl");
    if (!context) return true;
    const loseContext = (context as WebGLRenderingContext).getExtension?.("WEBGL_lose_context");
    loseContext?.loseContext();
    return true;
  } catch {
    return true;
  }
}

export function useWebGLSupport() {
  const [supported] = useState(detectWebGL);
  return supported;
}
