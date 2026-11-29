function normalizePlace(value) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
}

function placeNames(value) {
  return value.split("/").map(part => part.trim()).filter(Boolean);
}

export function workshopRoute(address) {
  const match = String(address ?? "").trim().match(/^(.+),\s*((?:03|12|46)\d{3}),\s*([^,]+)(?:,\s*([^,]+))?$/);
  if (!match) return "";
  const [, rawStreet, postalCode, city, province = ""] = match;
  const aliases = new Set([...placeNames(city), ...placeNames(province)].map(normalizePlace));
  const parts = rawStreet.split(new RegExp("\\b" + postalCode + "\\b"));
  let street = rawStreet.trim();

  if (parts.length === 2) {
    const suffix = parts[1].split(/[,./]/).map(normalizePlace).filter(Boolean);
    if (suffix.every(part => aliases.has(part) || part === "espana")) {
      street = parts[0].trim().replace(/,\s*$/, "");
    }
  }
  if (!street) return "";

  const places = [placeNames(city)[0], placeNames(province)[0]].filter(Boolean);
  const uniquePlaces = places.filter((place, index) =>
    places.findIndex(other => normalizePlace(other) === normalizePlace(place)) === index);
  const destination = [street, postalCode, ...uniquePlaces, "España"].join(", ");
  return "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(destination);
}
