import { NextRequest, NextResponse } from 'next/server';
import { getFixtures } from '@/lib/api-football';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const league = searchParams.get('league');
  const season = searchParams.get('season');
  const date = searchParams.get('date'); // 'today' or YYYY-MM-DD
  const mode = searchParams.get('mode'); // 'today' | 'next' | 'last'

  try {
    let fixtures: any[] = [];

    // Mode: today across all leagues or for specific league
    if (mode === 'today' || date === 'today') {
      const today = new Date().toISOString().split('T')[0];
      const params: Record<string, string | number> = { date: today };
      if (league) params.league = parseInt(league);
      if (season) params.season = parseInt(season);
      fixtures = await getFixtures(params);
    } else if (date && date !== 'today') {
      // Specific date
      const params: Record<string, string | number> = { date };
      if (league) params.league = parseInt(league);
      if (season) params.season = parseInt(season);
      fixtures = await getFixtures(params);
    } else if (league && season) {
      // Try next 30 upcoming
      fixtures = await getFixtures({
        league: parseInt(league),
        season: parseInt(season),
        next: 30,
      });

      // Fallback: last 30 finished if nothing upcoming
      if (!fixtures || fixtures.length === 0) {
        fixtures = await getFixtures({
          league: parseInt(league),
          season: parseInt(season),
          last: 30,
          status: 'FT',
        });
      }
    } else {
      return NextResponse.json({ error: 'Geçersiz parametreler' }, { status: 400 });
    }

    return NextResponse.json({ fixtures: fixtures || [] });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
