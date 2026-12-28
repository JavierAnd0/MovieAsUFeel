import { ImageResponse } from "next/og";
import { Lens } from "./site";

export const alt = "MovieAsUFeel: películas para tu estado de ánimo";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72,
        color: "#efe7d6", backgroundColor: "#120f0c",
        backgroundImage: "radial-gradient(circle at 85% 15%, rgba(207,164,94,0.32), rgba(18,15,12,0) 60%)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 24, fontSize: 40 }}>
        <Lens size={72} />
        MovieAsUFeel
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: 124, lineHeight: 1, letterSpacing: -4 }}>¿Cómo te</div>
        <div style={{ fontSize: 124, lineHeight: 1.1, letterSpacing: -4 }}>sientes hoy?</div>
        <div style={{ marginTop: 28, fontSize: 36, color: "#b8ae9d" }}>Películas para tu estado de ánimo</div>
      </div>
    </div>,
    size,
  );
}
