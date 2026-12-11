/**
 * Converts a place name into lat/lng.
 * Common Bangladesh places come from a built-in list; anything else is looked up
 * on OpenStreetMap Nominatim. If the place cannot be found it returns null:
 * the caller must refuse, never guess a location.
 */

type Coords = { lat: number; lng: number };

const KNOWN_LOCATIONS: Record<string, Coords> = {
  dhaka: { lat: 23.8103, lng: 90.4125 },
  sylhet: { lat: 24.8949, lng: 91.8687 },
  chittagong: { lat: 22.3569, lng: 91.7832 },
  chattogram: { lat: 22.3569, lng: 91.7832 },
  feni: { lat: 23.0159, lng: 91.3976 },
  sunamganj: { lat: 25.0658, lng: 91.395 },
  kurigram: { lat: 25.8054, lng: 89.6361 },
  khulna: { lat: 22.8456, lng: 89.5403 },
  coxsbazar: { lat: 21.4272, lng: 92.0058 },
  "cox's bazar": { lat: 21.4272, lng: 92.0058 },
  barisal: { lat: 22.701, lng: 90.3535 },
  rajshahi: { lat: 24.3636, lng: 88.6241 },
  rangpur: { lat: 25.7439, lng: 89.2752 },
  mymensingh: { lat: 24.7471, lng: 90.4203 },
  comilla: { lat: 23.4607, lng: 91.1809 },
  cumilla: { lat: 23.4607, lng: 91.1809 },
  bogura: { lat: 24.8481, lng: 89.373 },
  bogra: { lat: 24.8481, lng: 89.373 },
  noakhali: { lat: 22.8696, lng: 91.0993 },
};

export async function geocodeLocation(locationStr: string): Promise<Coords | null> {
  const place = typeof locationStr === 'string' ? locationStr.trim() : '';
  if (!place) return null;

  const normalized = place.toLowerCase();

  for (const [key, coords] of Object.entries(KNOWN_LOCATIONS)) {
    if (normalized.includes(key)) {
      // Add tiny jitter so markers in the same city don't completely overlap
      const jitterLat = (Math.random() - 0.5) * 0.03;
      const jitterLng = (Math.random() - 0.5) * 0.03;
      return {
        lat: Number((coords.lat + jitterLat).toFixed(4)),
        lng: Number((coords.lng + jitterLng).toFixed(4)),
      };
    }
  }

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(place)}`;
    const res = await fetch(url, { headers: { 'User-Agent': 'RescueLink/1.0' } });
    if (res.ok) {
      const data = (await res.json()) as Array<{ lat: string; lon: string }>;
      const lat = parseFloat(data?.[0]?.lat);
      const lng = parseFloat(data?.[0]?.lon);
      if (Number.isFinite(lat) && Number.isFinite(lng)) return { lat, lng };
    }
  } catch {
    // Network failure: report "not found" rather than guess a place.
  }

  return null;
}