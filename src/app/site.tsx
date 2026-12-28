/** Public address of the site. Static pages read it when the app is built. */
export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
  "http://localhost:3000";

/** The brand's projector lens (.brand-mark) for ImageResponse, which can't read the stylesheet. */
export function Lens({ size }: { size: number }) {
  const circle = (inset: number) => ({
    position: "absolute" as const, top: inset, left: inset, width: size - inset * 2, height: size - inset * 2, borderRadius: size,
  });
  return (
    <div style={{ width: size, height: size, display: "flex", position: "relative", borderRadius: size * 0.32, background: "linear-gradient(145deg, #f1d49a 0%, #cfa45e 38%, #7c542b 100%)" }}>
      <div style={{ ...circle(size * 0.2), border: `${size * 0.06}px solid #120f0c` }} />
      <div style={{ ...circle(size * 0.36), background: "#120f0c" }} />
    </div>
  );
}
