import { ImageResponse } from "next/og";
import { Lens } from "./site";

// 32 for the browser tab, the other two for the manifest: /icon/32, /icon/192, /icon/512
export function generateImageMetadata() {
  return [32, 192, 512].map((side) => ({ id: String(side), size: { width: side, height: side }, contentType: "image/png" }));
}

export default function Icon({ id }: { id: string }) {
  const side = Number(id);
  return new ImageResponse(<Lens size={side} />, { width: side, height: side });
}
