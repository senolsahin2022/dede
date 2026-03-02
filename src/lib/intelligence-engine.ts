/**
 * FOOTBALL INTELLIGENCE ENGINE
 * Analyzes: Financial Health, Salary Payments, Zakat/Penalties,
 * Team Morale, Coach Stability, Squad Depth, Injury Impact, Transfer Activity
 */

export interface IntelligenceReport {
  teamId: number;
  teamName: string;
  financialScore: number;       // 0-100
  moraleScore: number;          // 0-100
  coachStabilityScore: number;  // 0-100
  squadDepthScore: number;      // 0-100
  injuryImpactScore: number;    // 0-100 (100 = no injuries)
  formScore: number;            // 0-100
  homeAwayScore: number;        // 0-100
  disciplineScore: number;      // 0-100 (penalties, red cards, zakat-style fairplay)
  overallScore: number;         // weighted average
  signals: IntelligenceSignal[];
  riskFactors: RiskFactor[];
  strengths: string[];
}

export interface IntelligenceSignal {
  type: 'positive' | 'negative' | 'neutral' | 'warning';
  category: string;
  message: string;
  weight: number;
}

export interface RiskFactor {
  name: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
}

export interface PredictionResult {
  homeWinProbability: number;
  drawProbability: number;
  awayWinProbability: number;
  predictedScore: { home: number; away: number };
  confidence: number;
  recommendation: string;
  advancedAdvice: string;
  bothTeamsScore: boolean;
  over2_5: boolean;
  homeIntelligence: IntelligenceReport;
  awayIntelligence: IntelligenceReport;
  keyFactors: string[];
  valuebet: ValueBet | null;
    rawData?: {
      homeTeamId: number;
      awayTeamId: number;
      standings: any[];
      homeRecent: any[];
      awayRecent: any[];
      homeInjuries: any[];
      awayInjuries: any[];
      h2h: any[];
      referee?: {
        name: string;
        lastMatches: any[];
      };
      venue?: any;
      weather?: any;
    };

}

export interface ValueBet {
  market: string;
  selection: string;
  reason: string;
  confidence: number;
}

// ─── FINANCIAL & MORALE ANALYSIS ─────────────────────────────────────────────

export function analyzeFinancialHealth(
  transfers: any[],
  teamStats: any,
  standings: any[],
  teamId?: number
): { score: number; signals: IntelligenceSignal[]; risks: RiskFactor[] } {
  const signals: IntelligenceSignal[] = [];
  const risks: RiskFactor[] = [];
  let score = 70; // baseline

  // Analyze recent transfer activity - massive spending without results = financial risk
  const recentTransfers = transfers?.slice(0, 20) || [];
  const recentBuys = recentTransfers.filter((t: any) =>
    t.transfers?.some((tr: any) => tr.type === 'N/A' || tr.type?.includes('€'))
  );

  if (recentBuys.length > 10) {
    score -= 15;
    signals.push({
      type: 'warning',
      category: 'Finansal',
      message: 'Son dönemde aşırı transfer harcaması - Mali baskı riski',
      weight: 0.8,
    });
    risks.push({
      name: 'Aşırı Transfer Harcaması',
      severity: 'high',
      description: 'Yüksek transfer aktivitesi mali dengeyi tehdit edebilir',
    });
  } else if (recentBuys.length === 0) {
    score -= 5;
    signals.push({
      type: 'neutral',
      category: 'Finansal',
      message: 'Transfer aktivitesi düşük - Maaş ödemelerinde sıkıntı olabilir',
      weight: 0.3,
    });
  } else {
    score += 5;
    signals.push({
      type: 'positive',
      category: 'Finansal',
      message: 'Dengeli transfer politikası - Mali sağlık normal',
      weight: 0.5,
    });
  }

  // League position — find the correct team's standing by teamId
  const allGroups: any[] = standings?.[0]?.league?.standings || [];
  const flatStandings: any[] = allGroups.flat();
  const standingEntry = teamId
    ? flatStandings.find((s: any) => s.team?.id === teamId)
    : flatStandings[0];

  if (standingEntry) {
    const rank = standingEntry.rank;
    const pts = standingEntry.points;
    const gd = standingEntry.goalsDiff;

    if (rank <= 6) {
      score += 10;
      signals.push({
        type: 'positive',
        category: 'Performans/Mali',
        message: `Lig sıralaması ${rank}. - Mali yatırım karşılık buluyor`,
        weight: 0.7,
      });
    } else if (rank >= 15) {
      score -= 10;
      signals.push({
        type: 'negative',
        category: 'Mali Kriz Riski',
        message: `Düşük sıralama (${rank}.) - Gelir kaybı riski, maaş ödemesi zorlaşabilir`,
        weight: 0.9,
      });
      risks.push({
        name: 'Gelir Kaybı Riski',
        severity: 'medium',
        description: 'Düşük lig pozisyonu TV hakları ve bilet gelirlerini düşürür',
      });
    }

    if (gd < -10) {
      score -= 8;
      risks.push({
        name: 'Performans/Mali Uyuşmazlığı',
        severity: 'medium',
        description: 'Gol averajı çok düşük - teknik yatırım verimsiz',
      });
    }
  }

  return { score: Math.max(0, Math.min(100, score)), signals, risks };
}

// ─── MORALE ANALYSIS ─────────────────────────────────────────────────────────

export function analyzeMorale(
  teamStats: any,
  recentFixtures: any[],
  injuries: any[]
): { score: number; signals: IntelligenceSignal[] } {
  const signals: IntelligenceSignal[] = [];
  let score = 60;

  const form = teamStats?.form || '';
  const lastFiveChars = form.slice(-5);
  const wins = (lastFiveChars.match(/W/g) || []).length;
  const draws = (lastFiveChars.match(/D/g) || []).length;
  const losses = (lastFiveChars.match(/L/g) || []).length;

  if (wins >= 4) {
    score += 30;
    signals.push({
      type: 'positive',
      category: 'Moral',
      message: `Son 5 maçta ${wins} galibiyet - Moral çok yüksek, momentum var`,
      weight: 1.0,
    });
  } else if (wins >= 3) {
    score += 20;
    signals.push({
      type: 'positive',
      category: 'Moral',
      message: `Son 5 maçta ${wins} galibiyet - Moral iyi`,
      weight: 0.8,
    });
  } else if (losses >= 3) {
    score -= 25;
    signals.push({
      type: 'negative',
      category: 'Moral',
      message: `Son 5 maçta ${losses} yenilgi - Moral çöküşte, psikolojik baskı yüksek`,
      weight: 1.0,
    });
  } else if (losses >= 4) {
    score -= 35;
    signals.push({
      type: 'warning',
      category: 'Moral KRİZ',
      message: `Kritik: Son 5 maçta ${losses} yenilgi - MORAL ÇÖKÜŞÜ`,
      weight: 1.0,
    });
  }

  // Consecutive losses from form string (most reliable — no team-side ambiguity)
  let consecutiveLossesFromForm = 0;
  for (let i = lastFiveChars.length - 1; i >= 0; i--) {
    if (lastFiveChars[i] === 'L') consecutiveLossesFromForm++;
    else break;
  }

  if (consecutiveLossesFromForm >= 3) {
    score -= 20;
    signals.push({
      type: 'warning',
      category: 'Moral',
      message: `${consecutiveLossesFromForm} maç üst üste yenilgi - Güven krizi`,
      weight: 0.9,
    });
  }

  // Injury to key players kills morale
  const keyPlayerInjuries = injuries?.filter((inj: any) =>
    inj.player?.type === 'player'
  ).length || 0;

  if (keyPlayerInjuries >= 4) {
    score -= 15;
    signals.push({
      type: 'negative',
      category: 'Moral/Kadro',
      message: `${keyPlayerInjuries} sakatlık - Kadro eksikliği morali olumsuz etkiliyor`,
      weight: 0.7,
    });
  }

  // Clean sheets boost morale (defensive confidence)
  const cleanSheets = teamStats?.clean_sheet?.total || 0;
  const totalGames = teamStats?.fixtures?.played?.total || 1;
  const csRate = cleanSheets / totalGames;
  if (csRate > 0.4) {
    score += 8;
    signals.push({
      type: 'positive',
      category: 'Moral',
      message: `Yüksek gol yememe oranı (%${Math.round(csRate * 100)}) - Defans güveni yüksek`,
      weight: 0.5,
    });
  }

  return { score: Math.max(0, Math.min(100, score)), signals };
}

// ─── COACH STABILITY ANALYSIS ─────────────────────────────────────────────────

export function analyzeCoach(
  coachData: any[],
  teamStats: any
): { score: number; signals: IntelligenceSignal[]; risks: RiskFactor[] } {
  const signals: IntelligenceSignal[] = [];
  const risks: RiskFactor[] = [];
  let score = 70;

  const coach = coachData?.[0];
  if (!coach) {
    score -= 20;
    signals.push({
      type: 'warning',
      category: 'Teknik Direktör',
      message: 'Teknik direktör bilgisi bulunamadı - İstikrarsızlık riski',
      weight: 0.8,
    });
    return { score, signals, risks };
  }

  const coachName = coach.name || 'Bilinmiyor';
  const career = Array.isArray(coach.career) ? coach.career : [];
  const currentTeam = career.find((c: any) => c.team?.id && !c.end);

  // How long has the coach been at the team?
  if (currentTeam?.start) {
    const startDate = new Date(currentTeam.start);
    const monthsAtClub = (Date.now() - startDate.getTime()) / (1000 * 60 * 60 * 24 * 30);

    if (monthsAtClub > 24) {
      score += 20;
      signals.push({
        type: 'positive',
        category: 'Teknik Direktör',
        message: `${coachName} - ${Math.floor(monthsAtClub / 12)} yıl+ istikrar. Takımı tam tanıyor`,
        weight: 0.9,
      });
    } else if (monthsAtClub > 12) {
      score += 10;
      signals.push({
        type: 'positive',
        category: 'Teknik Direktör',
        message: `${coachName} - ${Math.floor(monthsAtClub)} ay görevde. İstikrar iyi`,
        weight: 0.6,
      });
    } else if (monthsAtClub < 3) {
      score -= 20;
      signals.push({
        type: 'negative',
        category: 'Teknik Direktör',
        message: `${coachName} yeni (${Math.floor(monthsAtClub)} ay) - Takım henüz sistemi benimsemedi`,
        weight: 0.8,
      });
      risks.push({
        name: 'Yeni Teknik Direktör',
        severity: 'medium',
        description: 'Takım yeni sistemle henüz alışma sürecinde',
      });
    } else if (monthsAtClub < 6) {
      score -= 10;
      signals.push({
        type: 'warning',
        category: 'Teknik Direktör',
        message: `${coachName} görece yeni (${Math.floor(monthsAtClub)} ay) - Adaptasyon devam ediyor`,
        weight: 0.5,
      });
    }
  }

  // Coach experience - number of previous clubs
  if (career.length > 8) {
    score += 5;
    signals.push({
      type: 'positive',
      category: 'Teknik Direktör',
      message: `${coachName} deneyimli (${career.length} kulüp tecrübesi)`,
      weight: 0.4,
    });
  }

  // Win rate from team stats
  const wins = teamStats?.fixtures?.wins?.total || 0;
  const played = teamStats?.fixtures?.played?.total || 1;
  const winRate = (wins / played) * 100;

  if (winRate > 55) {
    score += 10;
    signals.push({
      type: 'positive',
      category: 'Teknik Direktör Performans',
      message: `${coachName} altında %${Math.round(winRate)} galibiyet oranı - Başarılı`,
      weight: 0.7,
    });
  } else if (winRate < 30) {
    score -= 15;
    signals.push({
      type: 'negative',
      category: 'Teknik Direktör Performans',
      message: `Düşük galibiyet oranı (%${Math.round(winRate)}) - Teknik direktör baskı altında`,
      weight: 0.9,
    });
    risks.push({
      name: 'Teknik Direktör Baskısı',
      severity: 'high',
      description: 'Düşük performans teknik direktörün konumunu tehdit ediyor',
    });
  }

  return { score: Math.max(0, Math.min(100, score)), signals, risks };
}

// ─── SQUAD DEPTH ANALYSIS ─────────────────────────────────────────────────────

export function analyzeSquadDepth(
  squad: any[],
  injuries: any[],
  players: any[]
): { score: number; signals: IntelligenceSignal[] } {
  const signals: IntelligenceSignal[] = [];
  let score = 70;

  // squad API returns [{ team, players: [...] }] — sum all players across entries
  const squadSize = squad?.reduce((acc: number, s: any) => acc + (s?.players?.length || 0), 0) || 0;
  const injuredCount = injuries?.length || 0;
  // If squad data missing, estimate from player stats
  const effectiveSquadSize = squadSize > 0 ? squadSize : (players?.length || 22);
  const availablePlayers = Math.max(0, effectiveSquadSize - injuredCount);

  if (squadSize === 0) {
    // No squad data — neutral, use injuries only
    if (injuredCount >= 5) {
      score -= 15;
      signals.push({
        type: 'negative',
        category: 'Kadro Derinliği',
        message: `${injuredCount} sakatlık kaydı - Kadro eksik`,
        weight: 0.7,
      });
    } else {
      signals.push({
        type: 'neutral',
        category: 'Kadro Derinliği',
        message: `Detaylı kadro verisi yok, ${injuredCount} sakatlık kaydı`,
        weight: 0.3,
      });
    }
  } else if (availablePlayers >= 20) {
    score += 15;
    signals.push({
      type: 'positive',
      category: 'Kadro Derinliği',
      message: `${availablePlayers} sağlıklı oyuncu - Kadro derinliği mükemmel`,
      weight: 0.7,
    });
  } else if (availablePlayers >= 16) {
    score += 5;
    signals.push({
      type: 'neutral',
      category: 'Kadro Derinliği',
      message: `${availablePlayers} sağlıklı oyuncu - Kadro yeterli`,
      weight: 0.4,
    });
  } else if (availablePlayers < 14) {
    score -= 20;
    signals.push({
      type: 'negative',
      category: 'Kadro Derinliği',
      message: `Sadece ${availablePlayers} sağlıklı oyuncu - Ciddi kadro sorunu`,
      weight: 0.9,
    });
  }

  // Star player injuries (high rating players)
  const topPlayers = players?.filter((p: any) => {
    const rating = parseFloat(p.statistics?.[0]?.games?.rating || '0');
    return rating > 7.5;
  }) || [];

  const injuredIds = new Set(injuries?.map((i: any) => i.player?.id) || []);
  const injuredStars = topPlayers.filter((p: any) => injuredIds.has(p.player?.id));

  if (injuredStars.length > 0) {
    score -= injuredStars.length * 10;
    signals.push({
      type: 'warning',
      category: 'Yıldız Sakatlığı',
      message: `${injuredStars.length} yıldız oyuncu sakatlık listesinde - Büyük eksiklik`,
      weight: 1.0,
    });
  }

  return { score: Math.max(0, Math.min(100, score)), signals };
}

// ─── DISCIPLINE / ZAKAT-STYLE FAIR PLAY ANALYSIS ─────────────────────────────

export function analyzeDiscipline(
  teamStats: any,
  players: any[]
): { score: number; signals: IntelligenceSignal[] } {
  const signals: IntelligenceSignal[] = [];
  let score = 80;

  const yellowCards = teamStats?.cards?.yellow;
  const redCards = teamStats?.cards?.red;

  // Count total yellow cards from all intervals
  let totalYellows = 0;
  let totalReds = 0;

  if (yellowCards) {
    Object.values(yellowCards).forEach((interval: any) => {
      totalYellows += interval?.total || 0;
    });
  }
  if (redCards) {
    Object.values(redCards).forEach((interval: any) => {
      totalReds += interval?.total || 0;
    });
  }

  const played = teamStats?.fixtures?.played?.total || 1;
  const yellowPerGame = totalYellows / played;
  const redPerGame = totalReds / played;

  if (yellowPerGame > 2.5) {
    score -= 15;
    signals.push({
      type: 'negative',
      category: 'Disiplin/Ceza',
      message: `Maç başına ${yellowPerGame.toFixed(1)} sarı kart - Disiplin sorunu, ceza riski`,
      weight: 0.7,
    });
  } else if (yellowPerGame < 1.5) {
    score += 10;
    signals.push({
      type: 'positive',
      category: 'Disiplin',
      message: `Düşük kart ortalaması (${yellowPerGame.toFixed(1)}/maç) - Disiplinli futbol`,
      weight: 0.5,
    });
  }

  if (redPerGame > 0.2) {
    score -= 20;
    signals.push({
      type: 'negative',
      category: 'Disiplin/Kırmızı Kart',
      message: `Yüksek kırmızı kart riski (${(redPerGame * 10).toFixed(1)} / 10 maç) - Kriz sinyali`,
      weight: 0.8,
    });
  }

  if (totalReds >= 3) {
    signals.push({
      type: 'warning',
      category: 'Ceza/Fair Play',
      message: `Sezonda ${totalReds} kırmızı kart - FIFA/UEFA ceza riski (Zakat ilkesi: adil oyun ihlali)`,
      weight: 0.6,
    });
  }

  // Penalty analysis
  const penaltiesScored = teamStats?.penalty?.scored?.total || 0;
  const penaltiesMissed = teamStats?.penalty?.missed?.total || 0;
  const penaltyRate = penaltiesScored / ((penaltiesScored + penaltiesMissed) || 1);

  if (penaltyRate < 0.5 && penaltiesScored + penaltiesMissed > 3) {
    score -= 10;
    signals.push({
      type: 'negative',
      category: 'Penaltı Zafiyeti',
      message: `Penaltı başarı oranı düşük (%${Math.round(penaltyRate * 100)}) - Zihinsel baskı`,
      weight: 0.6,
    });
  } else if (penaltyRate > 0.8 && penaltiesScored > 2) {
    score += 5;
    signals.push({
      type: 'positive',
      category: 'Penaltı',
      message: `Güçlü penaltı dönüşümü (%${Math.round(penaltyRate * 100)})`,
      weight: 0.4,
    });
  }

  return { score: Math.max(0, Math.min(100, score)), signals };
}

// ─── FORM & HOME/AWAY ANALYSIS ────────────────────────────────────────────────

export function analyzeForm(teamStats: any, isHome: boolean): {
  formScore: number;
  homeAwayScore: number;
  signals: IntelligenceSignal[];
} {
  const signals: IntelligenceSignal[] = [];
  let formScore = 50;
  let homeAwayScore = 50;

  const form = teamStats?.form || '';
  const last5 = form.slice(-5);

  // Form score
  let formPoints = 0;
  for (const result of last5) {
    if (result === 'W') formPoints += 3;
    else if (result === 'D') formPoints += 1;
  }
  formScore = Math.min(100, (formPoints / 15) * 100);

  // Home/Away specific stats
  const homeStats = teamStats?.fixtures;
  if (isHome) {
    const homeWins = homeStats?.wins?.home || 0;
    const homePlayed = homeStats?.played?.home || 1;
    const homeWinRate = homeWins / homePlayed;

    homeAwayScore = Math.min(100, homeWinRate * 100 + 20);
    if (homeWinRate > 0.6) {
      signals.push({
        type: 'positive',
        category: 'Ev Sahibi Avantajı',
        message: `Ev sahibi galibiyet oranı %${Math.round(homeWinRate * 100)} - Güçlü ev performansı`,
        weight: 0.8,
      });
    } else if (homeWinRate < 0.3) {
      signals.push({
        type: 'negative',
        category: 'Ev Sahibi Zafiyeti',
        message: `Ev sahibi zayıf (%${Math.round(homeWinRate * 100)}) - Ev avantajı yok`,
        weight: 0.7,
      });
    }
  } else {
    const awayWins = homeStats?.wins?.away || 0;
    const awayPlayed = homeStats?.played?.away || 1;
    const awayWinRate = awayWins / awayPlayed;

    homeAwayScore = Math.min(100, awayWinRate * 100 + 20);
    if (awayWinRate > 0.4) {
      signals.push({
        type: 'positive',
        category: 'Deplasman Performansı',
        message: `Deplasman galibiyet oranı %${Math.round(awayWinRate * 100)} - Güçlü deplasman ekibi`,
        weight: 0.7,
      });
    }
  }

  // Goals per game
  const goalsFor = teamStats?.goals?.for?.average?.total || 0;
  const goalsAgainst = teamStats?.goals?.against?.average?.total || 0;

  if (parseFloat(goalsFor) > 2) {
    formScore += 10;
    signals.push({
      type: 'positive',
      category: 'Hücum',
      message: `Maç başına ${parseFloat(goalsFor).toFixed(1)} gol - Güçlü hücum`,
      weight: 0.7,
    });
  }
  if (parseFloat(goalsAgainst) > 2) {
    formScore -= 8;
    signals.push({
      type: 'negative',
      category: 'Defans',
      message: `Maç başına ${parseFloat(goalsAgainst).toFixed(1)} gol yeniyor - Defans zayıf`,
      weight: 0.7,
    });
  }

  return {
    formScore: Math.max(0, Math.min(100, formScore)),
    homeAwayScore: Math.max(0, Math.min(100, homeAwayScore)),
    signals,
  };
}

// ─── MASTER INTELLIGENCE BUILDER ─────────────────────────────────────────────

export function buildIntelligenceReport(
  teamId: number,
  teamName: string,
  isHome: boolean,
  data: {
    teamStats: any;
    standings: any[];
    transfers: any[];
    coach: any[];
    injuries: any[];
    squad: any[];
    players: any[];
    recentFixtures: any[];
  }
): IntelligenceReport {
  const financial = analyzeFinancialHealth(data.transfers, data.teamStats, data.standings, teamId);
  const morale = analyzeMorale(data.teamStats, data.recentFixtures, data.injuries);
  const coach = analyzeCoach(data.coach, data.teamStats);
  const squad = analyzeSquadDepth(data.squad, data.injuries, data.players);
  const discipline = analyzeDiscipline(data.teamStats, data.players);
  const formAnalysis = analyzeForm(data.teamStats, isHome);

  const allSignals: IntelligenceSignal[] = [
    ...financial.signals,
    ...morale.signals,
    ...coach.signals,
    ...squad.signals,
    ...discipline.signals,
    ...formAnalysis.signals,
  ];

  const allRisks: RiskFactor[] = [...financial.risks, ...coach.risks];

  const strengths: string[] = [];
  allSignals
    .filter((s) => s.type === 'positive')
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 3)
    .forEach((s) => strengths.push(s.message));

    // injury impact: 100 = sağlıklı, aşağı düştükçe takım zayıflıyor
    const injuryImpact = Math.max(0, 100 - (data.injuries?.length || 0) * 12);

    // Weighted overall score (toplam = 1.0)
    const overallScore =
      financial.score    * 0.12 +
      morale.score       * 0.22 +
      coach.score        * 0.13 +
      squad.score        * 0.12 +
      injuryImpact       * 0.11 +
      discipline.score   * 0.08 +
      formAnalysis.formScore     * 0.12 +
      formAnalysis.homeAwayScore * 0.10;

  return {
    teamId,
    teamName,
    financialScore: financial.score,
    moraleScore: morale.score,
    coachStabilityScore: coach.score,
    squadDepthScore: squad.score,
    injuryImpactScore: Math.max(0, 100 - (data.injuries?.length || 0) * 12),
    formScore: formAnalysis.formScore,
    homeAwayScore: formAnalysis.homeAwayScore,
    disciplineScore: discipline.score,
    overallScore: Math.max(0, Math.min(100, overallScore)),
    signals: allSignals,
    riskFactors: allRisks,
    strengths,
  };
}
