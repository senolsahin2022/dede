const BASE_URL = process.env.API_FOOTBALL_BASE_URL || 'https://v3.football.api-sports.io';
const API_KEY = process.env.API_FOOTBALL_KEY || '';

const headers = {
  'x-apisports-key': API_KEY,
};

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function apiFetch(endpoint: string, params: Record<string, string | number> = {}, retries = 3) {
  const url = new URL(`${BASE_URL}${endpoint}`);
  Object.entries(params).forEach(([k, v]) => url.searchParams.append(k, String(v)));
  
  // Endpoints that MUST return data for a valid prediction
  // Note: /injuries, /transfers, /players, /players/squads, /odds, /fixtures/headtohead 
  // can legitimately return empty arrays — don't retry on empty for these
  const CRITICAL_ENDPOINTS = [
    '/teams/statistics', 
    '/standings', 
    '/coachs', 
    '/predictions',
  ];
  
  const isCritical = CRITICAL_ENDPOINTS.some(e => endpoint.startsWith(e));
  const maxRetries = isCritical ? 10 : retries;
  
  let lastError: any = null;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const res = await fetch(url.toString(), { headers, cache: 'no-store' });
      
      if (!res.ok) {
        throw new Error(`API error ${res.status} on ${endpoint}`);
      }
      
      const data = await res.json();
      
      // Check if we got a valid response property
      if (!data.response) {
        throw new Error(`Invalid response format from ${endpoint}`);
      }

      // If the response is empty and it's a critical endpoint, retry
      // Note: Some endpoints legitimately return [] (e.g., no injuries), 
      // but the user says it "sometimes finds it, sometimes it doesn't",
      // so we'll be more persistent.
      if (Array.isArray(data.response) && data.response.length === 0 && isCritical && attempt < maxRetries) {
        console.warn(`[ScoutAI] [CRITICAL] Empty response for ${endpoint} (Attempt ${attempt}/${maxRetries}). Retrying in ${attempt}s...`);
        await sleep(1000 * attempt);
        continue;
      }
      
      return data.response;
    } catch (err: any) {
      lastError = err;
      if (attempt === maxRetries) {
        console.error(`[ScoutAI] Final API failure after ${maxRetries} attempts for ${endpoint}:`, err.message);
        break;
      }
      const delay = isCritical ? 1000 * attempt : 1500;
      console.warn(`[ScoutAI] API attempt ${attempt} failed for ${endpoint}: ${err.message}. Retrying in ${delay/1000}s...`);
      await sleep(delay);
    }
  }
  
  // Return null or empty array based on what's expected if all retries fail, 
  // but don't throw to avoid "breaking the motor"
  return null;
}

export async function getLeagues() {
  return apiFetch('/leagues');
}

export async function getStandings(league: number, season: number) {
  return apiFetch('/standings', { league, season });
}

export async function getFixtures(params: Record<string, string | number>) {
  return apiFetch('/fixtures', params);
}

export async function getFixtureById(fixtureId: number) {
  return apiFetch('/fixtures', { id: fixtureId });
}

export async function getFixtureStatistics(fixtureId: number) {
  return apiFetch('/fixtures/statistics', { fixture: fixtureId });
}

export async function getFixturePlayers(fixtureId: number) {
  return apiFetch('/fixtures/players', { fixture: fixtureId });
}

export async function getFixtureEvents(fixtureId: number) {
  return apiFetch('/fixtures/events', { fixture: fixtureId });
}

export async function getFixtureLineups(fixtureId: number) {
  return apiFetch('/fixtures/lineups', { fixture: fixtureId });
}

export async function getHeadToHead(h2h: string, last = 10) {
  return apiFetch('/fixtures/headtohead', { h2h, last });
}

export async function getPredictions(fixtureId: number) {
  return apiFetch('/predictions', { fixture: fixtureId });
}

export async function getTeamStatistics(team: number, league: number, season: number) {
  return apiFetch('/teams/statistics', { team, league, season });
}

export async function getTeamInfo(teamId: number) {
  return apiFetch('/teams', { id: teamId });
}

export async function getPlayers(team: number, season: number) {
  return apiFetch('/players', { team, season });
}

export async function getSquad(team: number) {
  return apiFetch('/players/squads', { team });
}

export async function getCoach(team: number) {
  return apiFetch('/coachs', { team });
}

export async function getInjuries(team: number, league: number, season: number) {
  return apiFetch('/injuries', { team, league, season });
}

export async function getTransfers(team: number) {
  return apiFetch('/transfers', { team });
}

export async function getTopScorers(league: number, season: number) {
  return apiFetch('/players/topscorers', { league, season });
}

export async function getTopAssists(league: number, season: number) {
  return apiFetch('/players/topassists', { league, season });
}

export async function getOdds(fixtureId: number) {
  return apiFetch('/odds', { fixture: fixtureId });
}

export async function getSidelined(playerId: number) {
  return apiFetch('/sidelined', { player: playerId });
}

export async function getVenueInfo(venueId: number) {
  return apiFetch('/venues', { id: venueId });
}
