import { NextRequest, NextResponse } from 'next/server';
import {
  getFixtureById,
  getTeamStatistics,
  getStandings,
  getTransfers,
  getCoach,
  getInjuries,
  getSquad,
  getPlayers,
  getHeadToHead,
  getFixtures,
  getPredictions,
  getOdds,
} from '@/lib/api-football';
import { generatePrediction } from '@/lib/prediction-engine';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const fixtureId = searchParams.get('fixtureId');
  const league = searchParams.get('league');
  const season = searchParams.get('season');
  const includeH2H = searchParams.get('includeH2H') !== 'false';

  if (!fixtureId || !league || !season) {
    return NextResponse.json({ error: 'fixtureId, league, season gerekli' }, { status: 400 });
  }

  try {
    const leagueNum = parseInt(league);
    const seasonNum = parseInt(season);
    const fixtureNum = parseInt(fixtureId);

    // Fetch fixture info
    const fixtureData = await getFixtureById(fixtureNum);
    const fixture = fixtureData?.[0];
    if (!fixture) {
      return NextResponse.json({ error: 'Maç bulunamadı' }, { status: 404 });
    }

    const homeTeamId = fixture.teams.home.id;
    const awayTeamId = fixture.teams.away.id;
    const h2hStr = `${homeTeamId}-${awayTeamId}`;
    const venueId = fixture.fixture.venue?.id;
    const city = fixture.fixture.venue?.city;

    // Parallel fetch all data
    const promises = [
      getTeamStatistics(homeTeamId, leagueNum, seasonNum), // 0
      getTeamStatistics(awayTeamId, leagueNum, seasonNum), // 1
      getStandings(leagueNum, seasonNum), // 2
      getTransfers(homeTeamId), // 3
      getTransfers(awayTeamId), // 4
      getCoach(homeTeamId), // 5
      getCoach(awayTeamId), // 6
      getInjuries(homeTeamId, leagueNum, seasonNum), // 7
      getInjuries(awayTeamId, leagueNum, seasonNum), // 8
      getSquad(homeTeamId), // 9
      getSquad(awayTeamId), // 10
      getPlayers(homeTeamId, seasonNum), // 11
      getPlayers(awayTeamId, seasonNum), // 12
      getFixtures({ team: homeTeamId, season: seasonNum, last: 10, status: 'FT' }), // 13
      getFixtures({ team: awayTeamId, season: seasonNum, last: 10, status: 'FT' }), // 14
      getHeadToHead(h2hStr), // 15
      getPredictions(fixtureNum), // 16
      getOdds(fixtureNum), // 17
      getFixtures({ league: leagueNum, season: seasonNum }), // 18 (All league fixtures to filter by referee)
    ];

    const results = await Promise.allSettled(promises);

    const apiStatuses = [
      { name: 'Takım İstatistikleri (E)', status: results[0].status === 'fulfilled' && results[0].value ? 'success' : 'failed' },
      { name: 'Takım İstatistikleri (D)', status: results[1].status === 'fulfilled' && results[1].value ? 'success' : 'failed' },
      { name: 'Puan Durumu', status: results[2].status === 'fulfilled' && results[2].value ? 'success' : 'failed' },
      { name: 'Transferler (E)', status: results[3].status === 'fulfilled' && results[3].value ? 'success' : 'failed' },
      { name: 'Transferler (D)', status: results[4].status === 'fulfilled' && results[4].value ? 'success' : 'failed' },
      { name: 'Teknik Direktör (E)', status: results[5].status === 'fulfilled' && results[5].value ? 'success' : 'failed' },
      { name: 'Teknik Direktör (D)', status: results[6].status === 'fulfilled' && results[6].value ? 'success' : 'failed' },
      { name: 'Sakatlıklar (E)', status: results[7].status === 'fulfilled' && results[7].value ? 'success' : 'failed' },
      { name: 'Sakatlıklar (D)', status: results[8].status === 'fulfilled' && results[8].value ? 'success' : 'failed' },
      { name: 'Kadro Derinliği (E)', status: results[9].status === 'fulfilled' && results[9].value ? 'success' : 'failed' },
      { name: 'Kadro Derinliği (D)', status: results[10].status === 'fulfilled' && results[10].value ? 'success' : 'failed' },
      { name: 'Oyuncu Performansı (E)', status: results[11].status === 'fulfilled' && results[11].value ? 'success' : 'failed' },
      { name: 'Oyuncu Performansı (D)', status: results[12].status === 'fulfilled' && results[12].value ? 'success' : 'failed' },
      { name: 'Son Maçlar (E)', status: results[13].status === 'fulfilled' && results[13].value ? 'success' : 'failed' },
      { name: 'Son Maçlar (D)', status: results[14].status === 'fulfilled' && results[14].value ? 'success' : 'failed' },
      { name: 'Kafa Kafaya (H2H)', status: results[15].status === 'fulfilled' && results[15].value ? 'success' : 'failed' },
      { name: 'API Tahminleri', status: results[16].status === 'fulfilled' && results[16].value ? 'success' : 'failed' },
      { name: 'Maç Oranları', status: results[17].status === 'fulfilled' && results[17].value ? 'success' : 'failed' },
      { name: 'Hakem Geçmişi', status: results[18].status === 'fulfilled' && results[18].value ? 'success' : 'failed' },
    ];

    const safeValue = (result: PromiseSettledResult<any>) =>
      result.status === 'fulfilled' ? result.value : null;

    // Filter referee matches
    const refereeName = fixture.fixture.referee;
    const allFixtures = safeValue(results[18]);
    let refereeMatches = [];
    if (refereeName && allFixtures) {
        // Filter and sort by date descending
        refereeMatches = allFixtures
            .filter((f: any) => f.fixture.referee && f.fixture.referee.includes(refereeName) && f.fixture.status.short === 'FT')
            .sort((a: any, b: any) => new Date(b.fixture.date).getTime() - new Date(a.fixture.date).getTime())
            .slice(0, 10);
    }

    // Attempt to get weather (simulated or simple fetch)
    let weather = null;
    if (city) {
        try {
            // Using wttr.in for simple weather
            const weatherRes = await fetch(`https://wttr.in/${encodeURIComponent(city)}?format=j1`).then(r => r.json());
            const current = weatherRes.current_condition?.[0];
            if (current) {
                weather = {
                    temp: current.temp_C,
                    desc: current.lang_tr?.[0]?.value || current.weatherDesc?.[0]?.value,
                    humidity: current.humidity,
                    wind: current.windspeedKmph,
                    icon: current.weatherIconUrl?.[0]?.value
                };
            }
        } catch (e) {
            console.warn('Weather fetch failed:', e);
        }
    }

    // Deduplicate injuries by player id — API returns one record per match per player
    const dedupeInjuries = (injuries: any[] | null) => {
      if (!injuries) return [];
      const seen = new Set<number>();
      return injuries.filter((inj: any) => {
        const pid = inj.player?.id;
        if (!pid || seen.has(pid)) return false;
        seen.add(pid);
        return true;
      });
    };

    const prediction = generatePrediction({
      fixture,
      homeTeamStats: safeValue(results[0]),
      awayTeamStats: safeValue(results[1]),
      homeStandings: safeValue(results[2]) || [],
      awayStandings: safeValue(results[2]) || [], 
      homeTransfers: safeValue(results[3]) || [],
      awayTransfers: safeValue(results[4]) || [],
      homeCoach: safeValue(results[5]) || [],
      awayCoach: safeValue(results[6]) || [],
      homeInjuries: dedupeInjuries(safeValue(results[7])),
      awayInjuries: dedupeInjuries(safeValue(results[8])),
      homeSquad: safeValue(results[9]) || [],
      awaySquad: safeValue(results[10]) || [],
      homePlayers: safeValue(results[11]) || [],
      awayPlayers: safeValue(results[12]) || [],
      homeRecentFixtures: safeValue(results[13]) || [],
      awayRecentFixtures: safeValue(results[14]) || [],
      h2hFixtures: safeValue(results[15]) || [],
      apiPrediction: safeValue(results[16])?.[0] || null,
      odds: safeValue(results[17]) || [],
      refereeMatches,
      weather,
      includeH2H,
    });

    return NextResponse.json({ prediction, fixture, apiStatuses });

  } catch (err: any) {
    console.error('Prediction error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
