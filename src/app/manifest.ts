import type { MetadataRoute } from "next";
import { withBase } from "@/lib/paths";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "animeclubch_",
    short_name: "animeclubch_",
    description: "アニソン・ボカロ・VTuber系クラブイベントのスケジュール",
    lang: "ja",
    start_url: withBase("/"),
    scope: withBase("/"),
    display: "standalone",
    background_color: "#0c0b10",
    theme_color: "#0c0b10",
    icons: [{ src: withBase("/icon.svg"), sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
