import { NextRequest, NextResponse } from 'next/server';
import { getLeagues } from '@/lib/api-football';

export async function GET(req: NextRequest) {
  try {
    const leagues = await getLeagues();
    // Return popular leagues
    const popular = leagues?.filter((l: any) =>
      [39, 140, 135, 61, 78, 2, 3, 203, 197, 179].includes(l.league?.id)
    ) || [];
    return NextResponse.json({ leagues: popular.length > 0 ? popular : leagues?.slice(0, 50) });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
