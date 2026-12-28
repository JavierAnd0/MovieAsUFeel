import type { MetadataRoute } from "next";
import { siteUrl } from "./site";

// /lista is left out: it only shows what each visitor saved in their browser
export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/privacidad"].map((path) => ({ url: new URL(path, siteUrl).href }));
}
