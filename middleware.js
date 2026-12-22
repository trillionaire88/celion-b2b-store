const SUBDOMAIN_MAP = {
  "acoustic-panels-au": "acoustic-panels-au",
  "acoustic-panels": "acoustic-panels-au",
  "argosy-marine-au": "argosy-marine-au",
  "argosy-marine": "argosy-marine-au",
  "marine": "argosy-marine-au",
  "building-materials-r-us": "building-materials-r-us",
  "building-materials": "building-materials-r-us",
  "caravan-lithium-au": "caravan-lithium-au",
  "caravan-lithium": "caravan-lithium-au",
  "celion-batteries": "celion-batteries",
  "batteries": "celion-batteries",
  "celion-concrete": "celion-concrete",
  "concrete": "celion-concrete",
  "celion-switchgear": "celion-switchgear",
  "switchgear": "celion-switchgear",
  "coffee-supply-au": "coffee-supply-au",
  "coffee-supply": "coffee-supply-au",
  "coldroom-panels-au": "coldroom-panels-au",
  "coldroom-panels": "coldroom-panels-au",
  "commercial-fridges-au": "commercial-fridges-au",
  "commercial-fridges": "commercial-fridges-au",
  "crystal-imports-au": "crystal-imports-au",
  "crystal-imports": "crystal-imports-au",
  "dehumidifiers-au": "dehumidifiers-au",
  "dehumidifiers": "dehumidifiers-au",
  "diesel-generators-au": "diesel-generators-au",
  "diesel-generators": "diesel-generators-au",
  "drone-power-au": "drone-power-au",
  "drone-power": "drone-power-au",
  "espresso-machines-au": "espresso-machines-au",
  "espresso-machines": "espresso-machines-au",
  "ev-chargers-au": "ev-chargers-au",
  "ev-chargers": "ev-chargers-au",
  "highbay-led-au": "highbay-led-au",
  "highbay-led": "highbay-led-au",
  "ice-machines-au": "ice-machines-au",
  "ice-machines": "ice-machines-au",
  "marine-hardware-au": "marine-hardware-au",
  "marine-hardware": "marine-hardware-au",
  "office-pods-au": "office-pods-au",
  "office-pods": "office-pods-au",
  "prefab-cabins-au": "prefab-cabins-au",
  "prefab-cabins": "prefab-cabins-au",
  "ro-water-au": "ro-water-au",
  "ro-water": "ro-water-au",
  "sauna-icebath-au": "sauna-icebath-au",
  "sauna-icebath": "sauna-icebath-au",
  "security-cctv-au": "security-cctv-au",
  "security-cctv": "security-cctv-au",
  "shade-sails-au": "shade-sails-au",
  "shade-sails": "shade-sails-au",
  "smart-locks-au": "smart-locks-au",
  "smart-locks": "smart-locks-au",
  "solar-inverters-au": "solar-inverters-au",
  "solar-inverters": "solar-inverters-au",
  "solar-pumps-au": "solar-pumps-au",
  "solar-pumps": "solar-pumps-au",
  "stainless-kitchens-au": "stainless-kitchens-au",
  "stainless-kitchens": "stainless-kitchens-au",
  "water-filtration-au": "water-filtration-au",
  "water-filtration": "water-filtration-au",
  "zyl-stone": "zyl-stone",
  "stone": "zyl-stone",
  "sintered-stone": "zyl-stone"
};

export const config = { matcher: "/" };

export default function middleware(request) {
  const url = new URL(request.url);
  const host = (request.headers.get("host") || url.hostname).toLowerCase().split(":")[0];

  if (host.endsWith(".celionsupply.com")) {
    const sub = host.slice(0, -".celionsupply.com".length);
    const slug = Object.prototype.hasOwnProperty.call(SUBDOMAIN_MAP, sub)
      ? SUBDOMAIN_MAP[sub]
      : undefined;

    if (slug) {
      return new Response(null, {
        headers: {
          "x-middleware-rewrite": new URL(
            "/divisions/" + slug + "/index.html",
            url.origin
          ).toString()
        }
      });
    }
  }

  return new Response(null, { headers: { "x-middleware-next": "1" } });
}
