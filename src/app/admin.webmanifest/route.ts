import { appIcons } from "@/lib/appIcons";

/** A second manifest so the admin installs as its own app, separate from the store. */
export function GET() {
  return new Response(JSON.stringify({ id: "/admin", name: "Senator Prime Admin", short_name: "SPV Admin", start_url: "/admin", scope: "/admin", display: "standalone", background_color: "#0B0905", theme_color: "#0B0905", icons: appIcons }), { headers: { "Content-Type": "application/manifest+json" } });
}
