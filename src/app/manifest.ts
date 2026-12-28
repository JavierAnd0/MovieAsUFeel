import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MovieAsUFeel",
    short_name: "MovieAsUFeel",
    description: "Películas para tu estado de ánimo",
    lang: "es",
    start_url: "/",
    display: "standalone",
    background_color: "#120f0c",
    theme_color: "#120f0c",
    icons: [192, 512].map((side) => ({ src: `/icon/${side}`, sizes: `${side}x${side}`, type: "image/png" })),
  };
}
