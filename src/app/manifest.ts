import type { MetadataRoute } from "next";
import { appIcons } from "@/lib/appIcons";

export default function manifest(): MetadataRoute.Manifest {
  return { id: "/", name: "Senator Prime Ventures", short_name: "Senator Prime", description: "Furniture, appliances, vehicles and stationery.", start_url: "/", scope: "/", display: "standalone", background_color: "#F4EBDA", theme_color: "#0B0905", icons: appIcons };
}
