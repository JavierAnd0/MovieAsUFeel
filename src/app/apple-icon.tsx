import { ImageResponse } from "next/og";
import { Lens } from "./site";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// iOS rounds the corners itself, so the lens sits on an opaque square
export default function AppleIcon() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#120f0c" }}>
      <Lens size={128} />
    </div>,
    size,
  );
}
