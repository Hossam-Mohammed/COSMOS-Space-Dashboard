/**
 * COSMOS API layer
 * ------------------------------------------------------------------
 * Talks to three public APIs:
 *  - NASA APOD              https://api.nasa.gov/planetary/apod
 *  - Solar System OpenData  https://api.le-systeme-solaire.net/rest/bodies
 *  - Launch Library 2       https://ll.thespacedevs.com/2.3.0/launches/upcoming/
 */

const CosmosAPI = (() => {
  const STORAGE_KEYS = { nasa: "cosmos_nasa_key", solar: "cosmos_solar_token" };

  function getNasaKey() {
    return localStorage.getItem(STORAGE_KEYS.nasa) || "DEMO_KEY";
  }
  function getSolarToken() {
    return localStorage.getItem(STORAGE_KEYS.solar) || "";
  }
  function setKeys({ nasaKey, solarToken }) {
    if (nasaKey !== undefined) localStorage.setItem(STORAGE_KEYS.nasa, nasaKey || "DEMO_KEY");
    if (solarToken !== undefined) localStorage.setItem(STORAGE_KEYS.solar, solarToken || "");
  }

  /** Astronomy Picture of the Day. `date` is YYYY-MM-DD or omitted for today. */
  async function fetchApod(date) {
    const url = new URL("https://api.nasa.gov/planetary/apod");
    url.searchParams.set("api_key", getNasaKey());
    if (date) url.searchParams.set("date", date);

    const res = await fetch(url.toString());
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body?.msg || body?.error?.message || `NASA APOD request failed (${res.status})`);
    }
    return res.json();
  }

  /** All 8 planets from Solar System OpenData, falling back to bundled reference data. */
  async function fetchPlanets() {
    const token = getSolarToken();
    if (!token) {
      return { data: FALLBACK_PLANETS, source: "fallback" };
    }
    try {
      const res = await fetch("https://api.le-systeme-solaire.net/rest/bodies?filter[]=isPlanet,eq,true", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(`Solar System OpenData request failed (${res.status})`);
      const json = await res.json();
      const bodies = (json.bodies || json).filter((b) => b.isPlanet);
      if (!bodies.length) throw new Error("No planet data returned");
      // Merge in our descriptive copy/colors that the API doesn't provide.
      const merged = bodies.map((b) => {
        const ref = FALLBACK_PLANETS.find((f) => f.id === b.id) || {};
        return { ...ref, ...b, description: ref.description, facts: ref.facts, color: ref.color };
      });
      return { data: merged, source: "live" };
    } catch (err) {
      console.warn("Falling back to bundled planet data:", err.message);
      return { data: FALLBACK_PLANETS, source: "fallback" };
    }
  }

  /** Upcoming launches from Launch Library 2. */
  async function fetchLaunches(limit = 12) {
    const url = `https://ll.thespacedevs.com/2.3.0/launches/upcoming/?limit=${limit}&mode=list&ordering=net`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Launch Library request failed (${res.status})`);
    return res.json();
  }

  return { fetchApod, fetchPlanets, fetchLaunches, getNasaKey, getSolarToken, setKeys };
})();
