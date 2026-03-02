/**
 * MATCH PREDICTION ENGINE
 * Combines: API Football data + Intelligence Reports + Poisson Distribution
 * to generate final match prediction
 */

import {
  buildIntelligenceReport,
  IntelligenceReport,
  PredictionResult,
  ValueBet,
} from './intelligence-engine';

// ─── POISSON DISTRIBUTION ─────────────────────────────────────────────────────

function poisson(lambda: number, k: number): number {
  if (lambda <= 0) return k === 0 ? 1 : 0;
  let result = Math.exp(-lambda);
  for (let i = 1; i <= k; i++) result = (result * lambda) / i;
  return result;
}

function buildScoreMatrix(homeLambda: number, awayLambda: number, maxGoals = 6) {
  const matrix: number[][] = [];
  for (let h = 0; h <= maxGoals; h++) {
    matrix[h] = [];
    for (let a = 0; a <= maxGoals; a++) {
      matrix[h][a] = poisson(homeLambda, h) * poisson(awayLambda, a);
    }
  }
  return matrix;
}

function getScoreFromMatrix(matrix: number[][]): { home: number; away: number } {
  let maxProb = 0;
  let bestScore = { home: 1, away: 0 };
  for (let h = 0; h < matrix.length; h++) {
    for (let a = 0; a < matrix[h].length; a++) {
      if (matrix[h][a] > maxProb) {
        maxProb = matrix[h][a];
        bestScore = { home: h, away: a };
      }
    }
  }
  return bestScore;
}

// ─── EXPECTED GOALS CALCULATOR ────────────────────────────────────────────────

function calcGoalsAvgFromRecent(recentFixtures: any[], teamId: number, side: 'for' | 'against'): number | null {
  if (!recentFixtures?.length) return null;
  const finished = recentFixtures.filter(f => f.fixture?.status?.short === 'FT' && f.goals?.home !== null);
  if (!finished.length) return null;

  let total = 0;
  for (const f of finished) {
    const isHome = f.teams?.home?.id === teamId;
    if (side === 'for') {
      total += isHome ? (f.goals?.home ?? 0) : (f.goals?.away ?? 0);
    } else {
      total += isHome ? (f.goals?.away ?? 0) : (f.goals?.home ?? 0);
    }
  }
  return total / finished.length;
}

function calculateExpectedGoals(
  teamStats: any,
  opponentStats: any,
  isHome: boolean,
  teamRecentFixtures?: any[],
  opponentRecentFixtures?: any[],
  teamId?: number,
  opponentId?: number
): number {
  // Try stats first, fallback to recent fixtures
  const statsGoalsFor = parseFloat(
    isHome ? teamStats?.goals?.for?.average?.home : teamStats?.goals?.for?.average?.away
  ) || parseFloat(teamStats?.goals?.for?.average?.total) || null;

  const recentGoalsFor = (teamId && teamRecentFixtures)
    ? calcGoalsAvgFromRecent(teamRecentFixtures, teamId, 'for')
    : null;

  const goalsForAvg = statsGoalsFor ?? recentGoalsFor ?? 1.2;

  const statsGoalsAgainst = parseFloat(
    isHome ? opponentStats?.goals?.against?.average?.away : opponentStats?.goals?.against?.average?.home
  ) || parseFloat(opponentStats?.goals?.against?.average?.total) || null;

  const recentGoalsAgainst = (opponentId && opponentRecentFixtures)
    ? calcGoalsAvgFromRecent(opponentRecentFixtures, opponentId, 'against')
    : null;

  const goalsAgainstOpponent = statsGoalsAgainst ?? recentGoalsAgainst ?? 1.2;

  // Base xG = team's scoring avg * opponent's conceding avg / league avg
  const leagueAvg = 1.3;
  const xG = (goalsForAvg * goalsAgainstOpponent) / leagueAvg;

  return Math.max(0.3, Math.min(4.0, xG));
}

// ─── INTELLIGENCE ADJUSTMENT ─────────────────────────────────────────────────

function applyIntelligenceModifier(
  baseXG: number,
  intelligence: IntelligenceReport
): number {
  let modifier = 1.0;

  // Morale impact
  if (intelligence.moraleScore > 75) modifier *= 1.15;
  else if (intelligence.moraleScore > 60) modifier *= 1.05;
  else if (intelligence.moraleScore < 40) modifier *= 0.85;
  else if (intelligence.moraleScore < 25) modifier *= 0.75;

  // Financial crisis reduces performance
  if (intelligence.financialScore < 40) modifier *= 0.88;
  else if (intelligence.financialScore < 55) modifier *= 0.94;

  // Coach instability
  if (intelligence.coachStabilityScore < 40) modifier *= 0.90;
  else if (intelligence.coachStabilityScore > 80) modifier *= 1.08;

  // Injury impact
  if (intelligence.injuryImpactScore < 40) modifier *= 0.80;
  else if (intelligence.injuryImpactScore < 60) modifier *= 0.90;

  // Discipline (red card risk affects performance)
  if (intelligence.disciplineScore < 50) modifier *= 0.93;

  return Math.max(0.2, baseXG * modifier);
}

// ─── H2H ANALYSIS ─────────────────────────────────────────────────────────────

function analyzeH2H(
  h2hFixtures: any[],
  homeTeamId: number,
  awayTeamId: number
): {
  homeAdvantage: number;
  awayAdvantage: number;
  summary: string;
} {
  if (!h2hFixtures?.length) {
    return { homeAdvantage: 0, awayAdvantage: 0, summary: 'H2H verisi şu an sağlanamıyor (Gelişmiş analize dahil edilmedi)' };
  }

  // homeTeamId = current fixture's home team; awayTeamId = current fixture's away team
  // In H2H history, either team could have been home or away — track by team id
  let homeTeamWins = 0, awayTeamWins = 0, draws = 0;
  // Sort by date descending to guarantee most recent matches first
  const sorted = [...h2hFixtures].sort(
    (a, b) => new Date(b.fixture.date).getTime() - new Date(a.fixture.date).getTime()
  );
  const last10 = sorted.slice(0, 10);

  for (const fixture of last10) {
    const fixtureHomeId = fixture.teams?.home?.id;
    const fixtureAwayId = fixture.teams?.away?.id;
    const homeGoals = fixture.goals?.home;
    const awayGoals = fixture.goals?.away;

    if (homeGoals === null || homeGoals === undefined || awayGoals === null || awayGoals === undefined) continue;

    let winnerId: number | null = null;
    if (homeGoals > awayGoals) winnerId = fixtureHomeId;
    else if (awayGoals > homeGoals) winnerId = fixtureAwayId;
    else draws++;

    if (winnerId === homeTeamId) homeTeamWins++;
    else if (winnerId === awayTeamId) awayTeamWins++;
  }

  const total = homeTeamWins + awayTeamWins + draws || 1;
  const homeAdv = (homeTeamWins / total) * 20 - (awayTeamWins / total) * 10;
  const awayAdv = (awayTeamWins / total) * 20 - (homeTeamWins / total) * 10;

  return {
    homeAdvantage: Math.max(-15, Math.min(15, homeAdv)),
    awayAdvantage: Math.max(-15, Math.min(15, awayAdv)),
    summary: `Son ${last10.length} karşılaşma: ${homeTeamWins}G - ${draws}B - ${awayTeamWins}G`,
  };
}

// ─── ODDS ANALYSIS ────────────────────────────────────────────────────────────

function findValueBet(
  probs: {
    homeWin: number;
    draw: number;
    awayWin: number;
    over25: number;
    under25: number;
    btts: number;
    noBtts: number;
  },
  odds: any[]
): ValueBet | null {
  if (!odds?.length) return null;

  // Find a bookmaker that has bets (API-Football sometimes returns empty bookmakers)
  const bookmaker = odds[0]?.bookmakers?.find((b: any) => b.bets?.length > 0) || odds[0]?.bookmakers?.[0];
  if (!bookmaker || !bookmaker.bets) return null;

  const findOdd = (betName: string, selectionName: string) => {
    const bet = bookmaker.bets.find((b: any) => b.name === betName);
    if (!bet) return 0;
    const value = bet.values?.find((v: any) => 
        v.value.toLowerCase().includes(selectionName.toLowerCase()) || 
        selectionName.toLowerCase().includes(v.value.toLowerCase())
    );
    return parseFloat(value?.odd || '0');
  };

  const opportunities: ValueBet[] = [];

  // 1. Match Winner
  const homeOdd = findOdd('Match Winner', 'Home');
  const drawOdd = findOdd('Match Winner', 'Draw');
  const awayOdd = findOdd('Match Winner', 'Away');

  if (homeOdd > 1) opportunities.push({ market: 'Maç Kazananı', selection: 'Ev Sahibi', reason: `Ev sahibi galibiyeti için piyasa fiyatı avantajlı (Oran: ${homeOdd.toFixed(2)})`, confidence: 0, value: probs.homeWin * homeOdd - 1 });
  if (drawOdd > 1) opportunities.push({ market: 'Maç Kazananı', selection: 'Beraberlik', reason: `Beraberlik için piyasa fiyatı avantajlı (Oran: ${drawOdd.toFixed(2)})`, confidence: 0, value: probs.draw * drawOdd - 1 });
  if (awayOdd > 1) opportunities.push({ market: 'Maç Kazananı', selection: 'Deplasman', reason: `Deplasman galibiyeti için piyasa fiyatı avantajlı (Oran: ${awayOdd.toFixed(2)})`, confidence: 0, value: probs.awayWin * awayOdd - 1 });

  // 2. Over/Under 2.5
  const overOdd = findOdd('Goals Over/Under', 'Over 2.5');
  const underOdd = findOdd('Goals Over/Under', 'Under 2.5');

  if (overOdd > 1) opportunities.push({ market: '2.5 Alt/Üst', selection: 'Üst', reason: `2.5 Üst için piyasa fiyatı avantajlı (Oran: ${overOdd.toFixed(2)})`, confidence: 0, value: probs.over25 * overOdd - 1 });
  if (underOdd > 1) opportunities.push({ market: '2.5 Alt/Üst', selection: 'Alt', reason: `2.5 Alt için piyasa fiyatı avantajlı (Oran: ${underOdd.toFixed(2)})`, confidence: 0, value: probs.under25 * underOdd - 1 });

  // 3. Both Teams to Score
  const bttsYesOdd = findOdd('Both Teams Score', 'Yes');
  const bttsNoOdd = findOdd('Both Teams Score', 'No');

  if (bttsYesOdd > 1) opportunities.push({ market: 'Karşılıklı Gol', selection: 'Var', reason: `KG Var seçeneği piyasa ortalamasının üzerinde (Oran: ${bttsYesOdd.toFixed(2)})`, confidence: 0, value: probs.btts * bttsYesOdd - 1 });
  if (bttsNoOdd > 1) opportunities.push({ market: 'Karşılıklı Gol', selection: 'Yok', reason: `KG Yok seçeneği piyasa ortalamasının üzerinde (Oran: ${bttsNoOdd.toFixed(2)})`, confidence: 0, value: probs.noBtts * bttsNoOdd - 1 });

  // 4. Double Chance
  const dc1XOdd = findOdd('Double Chance', 'Home/Draw') || findOdd('Double Chance', '1X');
  const dcX2Odd = findOdd('Double Chance', 'Draw/Away') || findOdd('Double Chance', 'X2');
  const dc12Odd = findOdd('Double Chance', 'Home/Away') || findOdd('Double Chance', '12');

  if (dc1XOdd > 1) opportunities.push({ market: 'Çifte Şans', selection: '1X (Ev Sahibi veya Beraberlik)', reason: `Çifte şans (1X) için piyasa fiyatı çok cazip (Oran: ${dc1XOdd.toFixed(2)})`, confidence: 0, value: (probs.homeWin + probs.draw) * dc1XOdd - 1 });
  if (dcX2Odd > 1) opportunities.push({ market: 'Çifte Şans', selection: 'X2 (Beraberlik veya Deplasman)', reason: `Çifte şans (X2) için piyasa fiyatı çok cazip (Oran: ${dcX2Odd.toFixed(2)})`, confidence: 0, value: (probs.awayWin + probs.draw) * dcX2Odd - 1 });
  if (dc12Odd > 1) opportunities.push({ market: 'Çifte Şans', selection: '12 (Ev Sahibi veya Deplasman)', reason: `Maçın berabere bitmeyeceği beklentisi piyasada karşılık buluyor (Oran: ${dc12Odd.toFixed(2)})`, confidence: 0, value: (probs.homeWin + probs.awayWin) * dc12Odd - 1 });

  // Filter valid opportunities (value > 5%) and sort by value desc
  const bestOpp = opportunities
    .filter(o => (o as any).value >= 0.05)
    .sort((a, b) => (b as any).value - (a as any).value)[0];

  if (!bestOpp) return null;

  // Calculate confidence based on value and probability
  const val = (bestOpp as any).value;
  bestOpp.confidence = Math.min(95, Math.round(val * 100 + 50));

  delete (bestOpp as any).value;
  return bestOpp;
}

// ─── MASTER PREDICTION ENGINE ─────────────────────────────────────────────────

export interface PredictionInput {
  fixture: any;
  homeTeamStats: any;
  awayTeamStats: any;
  homeStandings: any[];
  awayStandings: any[];
  homeTransfers: any[];
  awayTransfers: any[];
  homeCoach: any[];
  awayCoach: any[];
  homeInjuries: any[];
  awayInjuries: any[];
  homeSquad: any[];
  awaySquad: any[];
  homePlayers: any[];
  awayPlayers: any[];
  homeRecentFixtures: any[];
  awayRecentFixtures: any[];
  h2hFixtures: any[];
  apiPrediction: any;
  odds: any[];
  refereeMatches?: any[];
  venueInfo?: any;
  weather?: any;
  includeH2H?: boolean;
}

export function generatePrediction(input: PredictionInput): PredictionResult {
  const homeTeamId = input.fixture?.teams?.home?.id;
  const awayTeamId = input.fixture?.teams?.away?.id;
  const homeTeamName = input.fixture?.teams?.home?.name || 'Ev Sahibi';
  const awayTeamName = input.fixture?.teams?.away?.name || 'Deplasman';
  const includeH2H = input.includeH2H !== false; // Default to true

  // Build intelligence reports
  const homeIntelligence = buildIntelligenceReport(homeTeamId, homeTeamName, true, {
    teamStats: input.homeTeamStats,
    standings: input.homeStandings,
    transfers: input.homeTransfers,
    coach: input.homeCoach,
    injuries: input.homeInjuries,
    squad: input.homeSquad,
    players: input.homePlayers,
    recentFixtures: input.homeRecentFixtures,
  });

  const awayIntelligence = buildIntelligenceReport(awayTeamId, awayTeamName, false, {
    teamStats: input.awayTeamStats,
    standings: input.awayStandings,
    transfers: input.awayTransfers,
    coach: input.awayCoach,
    injuries: input.awayInjuries,
    squad: input.awaySquad,
    players: input.awayPlayers,
    recentFixtures: input.awayRecentFixtures,
  });

  // Calculate base xG from stats, fallback to recent fixtures
  let homeXG = calculateExpectedGoals(
    input.homeTeamStats, input.awayTeamStats, true,
    input.homeRecentFixtures, input.awayRecentFixtures, homeTeamId, awayTeamId
  );
  let awayXG = calculateExpectedGoals(
    input.awayTeamStats, input.homeTeamStats, false,
    input.awayRecentFixtures, input.homeRecentFixtures, awayTeamId, homeTeamId
  );

  // Home advantage boost
  homeXG *= 1.1;

  // Apply intelligence modifiers
  homeXG = applyIntelligenceModifier(homeXG, homeIntelligence);
  awayXG = applyIntelligenceModifier(awayXG, awayIntelligence);

  // H2H adjustment
  const h2h = analyzeH2H(includeH2H ? input.h2hFixtures : [], homeTeamId, awayTeamId);
  
  // If H2H is disabled, show it in the summary
  if (!includeH2H) {
    h2h.summary = 'H2H ANALİZİ DEVRE DIŞI BIRAKILDI';
  }

  homeXG *= 1 + h2h.homeAdvantage / 100;
  awayXG *= 1 + h2h.awayAdvantage / 100;

    // Blend with API prediction if available
    if (input.apiPrediction?.predictions) {
      const apiWinner = input.apiPrediction.predictions?.winner?.id;
      if (apiWinner === homeTeamId) homeXG *= 1.08;
      else if (apiWinner === awayTeamId) awayXG *= 1.08;

      const comparison = input.apiPrediction.comparison;
      if (comparison) {
        // API attack % — normalize so they sum to 1.0
        const rawHome = parseFloat(comparison.att?.home?.replace('%', '') || '50');
        const rawAway = parseFloat(comparison.att?.away?.replace('%', '') || '50');
        const total = rawHome + rawAway || 100;
        const homeAttackShare = rawHome / total; // 0–1, sums to 1 with awayAttackShare
        const awayAttackShare = rawAway / total;
        // Blend: 70% kendi xG + 30% API attack yönlendirmesi
        homeXG = homeXG * 0.70 + homeXG * (homeAttackShare * 2) * 0.30;
        awayXG = awayXG * 0.70 + awayXG * (awayAttackShare * 2) * 0.30;
      }
    }

  // Build score probability matrix
  const scoreMatrix = buildScoreMatrix(homeXG, awayXG);

  // Calculate win/draw/loss probabilities
  let homeWinProb = 0, drawProb = 0, awayWinProb = 0;
  let bothScore = 0, over25 = 0;

  for (let h = 0; h < scoreMatrix.length; h++) {
    for (let a = 0; a < scoreMatrix[h].length; a++) {
      const p = scoreMatrix[h][a];
      if (h > a) homeWinProb += p;
      else if (h === a) drawProb += p;
      else awayWinProb += p;
      if (h > 0 && a > 0) bothScore += p;
      if (h + a > 2) over25 += p;
    }
  }

  // Normalize to 100% (matrix truncates at maxGoals so total < 1)
  const totalProb = homeWinProb + drawProb + awayWinProb;
  if (totalProb > 0) {
    homeWinProb /= totalProb;
    drawProb /= totalProb;
    awayWinProb /= totalProb;
  }

  const predictedScore = getScoreFromMatrix(scoreMatrix);

  const maxProb = Math.max(homeWinProb, drawProb, awayWinProb);

    // Confidence: veri kalitesi + olasılık dominasyonu
    // dataQuality 0-5 arası; maxProb ne kadar yüksekse o kadar emin
    const dataQuality =
      (input.homeTeamStats ? 1 : 0) +
      (input.awayTeamStats ? 1 : 0) +
      (input.homeCoach?.length ? 1 : 0) +
      (input.awayCoach?.length ? 1 : 0) +
      (input.h2hFixtures?.length ? 1 : 0);
    // maxProb 0.33 (tam eşit) → 0.70+ (baskın favori)
    // normalize etmeden önce 0.33'ü taban al
    const probStrength = Math.max(0, (maxProb - 0.33) / 0.67); // 0–1
    const confidence = Math.round(probStrength * 60 + (dataQuality / 5) * 35 + 30);

  // Recommendation
  let recommendation = '';
  if (homeWinProb > 0.5) recommendation = `${homeTeamName} Galibiyeti`;
  else if (awayWinProb > 0.5) recommendation = `${awayTeamName} Galibiyeti`;
  else if (homeWinProb > 0.4) recommendation = `${homeTeamName} Galibiyeti veya Beraberlik`;
  else if (awayWinProb > 0.4) recommendation = `${awayTeamName} Galibiyeti veya Beraberlik`;
  else recommendation = 'Beraberlik veya Yakın Maç';

  // Key factors
  const keyFactors: string[] = [h2h.summary];

  const highImpactSignals = [
    ...homeIntelligence.signals.filter((s) => s.weight >= 0.8 && s.type !== 'positive'),
    ...awayIntelligence.signals.filter((s) => s.weight >= 0.8 && s.type !== 'positive'),
  ]
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 4);

  highImpactSignals.forEach((s) => keyFactors.push(`[${s.type === 'negative' ? '⚠' : 'ℹ'}] ${s.message}`));

  // Advanced advice
  let advancedAdvice = '';
  const homeOverall = homeIntelligence.overallScore;
  const awayOverall = awayIntelligence.overallScore;
  const gap = Math.abs(homeOverall - awayOverall);

  if (gap > 20) {
    const stronger = homeOverall > awayOverall ? homeTeamName : awayTeamName;
    advancedAdvice = `İstihbarat analizi ${stronger} takımını ${gap.toFixed(0)} puan üstün gösteriyor. Mali sağlık, moral ve teknik kadro göz önüne alındığında ${stronger} güçlü favori.`;
  } else {
    advancedAdvice = `İki takım arasında istihbarat skoru farkı az (${gap.toFixed(0)} puan). Ev sahibi avantajı, form ve H2H belirleyici olabilir.`;
  }

  const valueBet = findValueBet({
    homeWin: homeWinProb,
    draw: drawProb,
    awayWin: awayWinProb,
    over25: over25,
    under25: 1 - over25,
    btts: bothScore,
    noBtts: 1 - bothScore,
  }, input.odds);

  return {
    homeWinProbability: Math.round(homeWinProb * 100),
    drawProbability: Math.round(drawProb * 100),
    awayWinProbability: Math.round(awayWinProb * 100),
    predictedScore,
    confidence: Math.min(95, confidence),
    recommendation,
    advancedAdvice,
    bothTeamsScore: bothScore > 0.5,
    over2_5: over25 > 0.5,
    homeIntelligence,
    awayIntelligence,
    keyFactors,
    valuebet: valueBet,
      rawData: {
        homeTeamId,
        awayTeamId,
        standings: input.homeStandings,
        homeRecent: input.homeRecentFixtures,
        awayRecent: input.awayRecentFixtures,
        homeInjuries: input.homeInjuries,
        awayInjuries: input.awayInjuries,
          h2h: [...(input.h2hFixtures || [])].sort(
            (a, b) => new Date(b.fixture.date).getTime() - new Date(a.fixture.date).getTime()
          ),
        referee: {
          name: input.fixture?.fixture?.referee || 'Bilinmiyor',
          lastMatches: input.refereeMatches || [],
        },
        venue: input.venueInfo || input.fixture?.fixture?.venue,
        weather: input.weather,
      },

  };
}
