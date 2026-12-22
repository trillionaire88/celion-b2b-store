const SUBDOMAIN_MAP = {
  "12v-lithium-and-off-grid-power": "caravan-lithium-au",
  "12v-lithium-off-grid-power": "caravan-lithium-au",
  "acoustic-office-pods": "office-pods-au",
  "acoustic-panels": "acoustic-panels-au",
  "acoustic-panels-au": "acoustic-panels-au",
  "argosy-marine": "argosy-marine-au",
  "argosy-marine-au": "argosy-marine-au",
  "batteries": "celion-batteries",
  "batteries-and-energy-storage": "celion-batteries",
  "batteries-energy-storage": "celion-batteries",
  "building-materials": "building-materials-r-us",
  "building-materials-r-us": "building-materials-r-us",
  "caravan-lithium": "caravan-lithium-au",
  "caravan-lithium-au": "caravan-lithium-au",
  "celion-batteries": "celion-batteries",
  "celion-concrete": "celion-concrete",
  "celion-switchgear": "celion-switchgear",
  "coffee-supply": "coffee-supply-au",
  "coffee-supply-au": "coffee-supply-au",
  "cold-room-panels": "coldroom-panels-au",
  "coldroom-panels": "coldroom-panels-au",
  "coldroom-panels-au": "coldroom-panels-au",
  "commercial-access-and-smart-locks": "smart-locks-au",
  "commercial-access-smart-locks": "smart-locks-au",
  "commercial-cctv-and-security": "security-cctv-au",
  "commercial-cctv-security": "security-cctv-au",
  "commercial-coffee-supply": "coffee-supply-au",
  "commercial-dehumidifiers": "dehumidifiers-au",
  "commercial-drone-power": "drone-power-au",
  "commercial-espresso-machines": "espresso-machines-au",
  "commercial-ev-chargers": "ev-chargers-au",
  "commercial-fridges": "commercial-fridges-au",
  "commercial-fridges-au": "commercial-fridges-au",
  "commercial-ice-machines": "ice-machines-au",
  "commercial-led-lighting": "highbay-led-au",
  "commercial-refrigeration": "commercial-fridges-au",
  "commercial-ro-water-systems": "ro-water-au",
  "commercial-saunas-and-ice-baths": "sauna-icebath-au",
  "commercial-saunas-ice-baths": "sauna-icebath-au",
  "commercial-shade-structures": "shade-sails-au",
  "commercial-stainless-kitchens": "stainless-kitchens-au",
  "commercial-water-filtration": "water-filtration-au",
  "concrete": "celion-concrete",
  "concrete-sleepers": "celion-concrete",
  "crystal-imports": "crystal-imports-au",
  "crystal-imports-au": "crystal-imports-au",
  "dehumidifiers": "dehumidifiers-au",
  "dehumidifiers-au": "dehumidifiers-au",
  "diesel-generators": "diesel-generators-au",
  "diesel-generators-au": "diesel-generators-au",
  "drone-power": "drone-power-au",
  "drone-power-au": "drone-power-au",
  "espresso-machines": "espresso-machines-au",
  "espresso-machines-au": "espresso-machines-au",
  "ev-chargers": "ev-chargers-au",
  "ev-chargers-au": "ev-chargers-au",
  "highbay-led": "highbay-led-au",
  "highbay-led-au": "highbay-led-au",
  "ice-machines": "ice-machines-au",
  "ice-machines-au": "ice-machines-au",
  "marine": "argosy-marine-au",
  "marine-hardware": "marine-hardware-au",
  "marine-hardware-au": "marine-hardware-au",
  "marine-supply": "argosy-marine-au",
  "modular-cabins-and-site-offices": "prefab-cabins-au",
  "modular-cabins-site-offices": "prefab-cabins-au",
  "natural-crystals-wholesale": "crystal-imports-au",
  "off-grid-solar-inverters": "solar-inverters-au",
  "office-pods": "office-pods-au",
  "office-pods-au": "office-pods-au",
  "prefab-cabins": "prefab-cabins-au",
  "prefab-cabins-au": "prefab-cabins-au",
  "ro-water": "ro-water-au",
  "ro-water-au": "ro-water-au",
  "sauna-icebath": "sauna-icebath-au",
  "sauna-icebath-au": "sauna-icebath-au",
  "security-cctv": "security-cctv-au",
  "security-cctv-au": "security-cctv-au",
  "shade-sails": "shade-sails-au",
  "shade-sails-au": "shade-sails-au",
  "sintered-stone": "zyl-stone",
  "smart-locks": "smart-locks-au",
  "smart-locks-au": "smart-locks-au",
  "solar-bore-and-farm-pumps": "solar-pumps-au",
  "solar-bore-farm-pumps": "solar-pumps-au",
  "solar-inverters": "solar-inverters-au",
  "solar-inverters-au": "solar-inverters-au",
  "solar-pumps": "solar-pumps-au",
  "solar-pumps-au": "solar-pumps-au",
  "stainless-kitchens": "stainless-kitchens-au",
  "stainless-kitchens-au": "stainless-kitchens-au",
  "stone": "zyl-stone",
  "switchgear": "celion-switchgear",
  "switchgear-and-electrical": "celion-switchgear",
  "switchgear-electrical": "celion-switchgear",
  "water-filtration": "water-filtration-au",
  "water-filtration-au": "water-filtration-au",
  "zyl-stone": "zyl-stone",
};

const STATIC_PREFIXES = ["/img/", "/data/", "/products/", "/feeds/", "/divisions/", "/.well-known/"];
const STATIC_FILES = new Set([
  "/styles.css",
  "/seo-pages.css",
  "/app.js",
  "/favicon.ico",
  "/favicon.svg",
  "/favicon-32x32.png",
  "/apple-touch-icon.png",
  "/robots.txt",
  "/sitemap.xml",
  "/stripe-config.json",
  "/55c44115ae4206758855cbae5001a52c.txt"
]);

export const config = {
  matcher: "/((?!img/|data/|products/|feeds/|divisions/|styles\\.css|seo-pages\\.css|app\\.js|favicon|apple-touch-icon|robots\\.txt|sitemap\\.xml|stripe-config\\.json).*)"
};

export default function middleware(request) {
  const url = new URL(request.url);
  const host = (request.headers.get("host") || url.hostname).toLowerCase().split(":")[0];

  if (host.endsWith(".celionsupply.com")) {
    const sub = host.slice(0, -".celionsupply.com".length);
    const slug = Object.prototype.hasOwnProperty.call(SUBDOMAIN_MAP, sub)
      ? SUBDOMAIN_MAP[sub]
      : undefined;

    if (slug) {
      const path = url.pathname;
      const isRoot = path === "/" || path === "" || path === "/index.html";
      const isStatic = STATIC_FILES.has(path) || STATIC_PREFIXES.some(prefix => path.startsWith(prefix));

      if (isRoot) {
        const target = new URL("/divisions/" + slug, url.origin);
        target.search = url.search;
        return new Response(null, {
          headers: { "x-middleware-rewrite": target.toString() }
        });
      }

      if (!isStatic) {
        return new Response(null, { headers: { "x-middleware-next": "1" } });
      }
    }
  }

  return new Response(null, { headers: { "x-middleware-next": "1" } });
}
