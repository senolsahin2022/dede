'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Brain,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Target,
  Activity,
  DollarSign,
  Heart,
  Users,
  Shield,
  Zap,
  BarChart3,
  Star,
  Search,
  RefreshCw,
} from 'lucide-react';
import { RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';

interface League {
  league: { id: number; name: string; logo: string; country: string };
  country: { name: string; flag: string };
  seasons: { year: number }[];
}

interface Fixture {
  fixture: { id: number; date: string; venue: { name: string; city: string } };
  teams: {
    home: { id: number; name: string; logo: string };
    away: { id: number; name: string; logo: string };
  };
  league: { round: string; season?: number; id?: number };
}

interface PredictionResult {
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
    };
  }

interface IntelligenceReport {
  teamId: number;
  teamName: string;
  financialScore: number;
  moraleScore: number;
  coachStabilityScore: number;
  squadDepthScore: number;
  injuryImpactScore: number;
  formScore: number;
  homeAwayScore: number;
  disciplineScore: number;
  overallScore: number;
  signals: Signal[];
  riskFactors: RiskFactor[];
  strengths: string[];
}

interface Signal {
  type: 'positive' | 'negative' | 'neutral' | 'warning';
  category: string;
  message: string;
  weight: number;
}

interface RiskFactor {
  name: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
}

interface ValueBet {
  market: string;
  selection: string;
  reason: string;
  confidence: number;
}

const TODAY = new Date().toISOString().split('T')[0];

const POPULAR_LEAGUES = [
  { id: 39, name: 'Premier League', country: 'England', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿' },
  { id: 140, name: 'La Liga', country: 'Spain', flag: '🇪🇸' },
  { id: 135, name: 'Serie A', country: 'Italy', flag: '🇮🇹' },
  { id: 61, name: 'Ligue 1', country: 'France', flag: '🇫🇷' },
  { id: 78, name: 'Bundesliga', country: 'Germany', flag: '🇩🇪' },
  { id: 203, name: 'Süper Lig', country: 'Turkey', flag: '🇹🇷' },
  { id: 2, name: 'UEFA Champions League', country: 'Europe', flag: '🏆' },
  { id: 3, name: 'UEFA Europa League', country: 'Europe', flag: '🏅' },
  { id: 197, name: 'TFF 1. Lig', country: 'Turkey', flag: '🇹🇷' },
];

function ScoreBar({ value, label, color }: { value: number; label: string; color: string }) {
  return (
    <div className="flex items-center gap-2 mb-2">
      <span className="text-xs text-gray-400 w-32 shrink-0">{label}</span>
      <div className="flex-1 bg-gray-800 rounded-full h-2">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className={`h-2 rounded-full ${color}`}
        />
      </div>
      <span className="text-xs font-bold w-8 text-right">{value}</span>
    </div>
  );
}

function SignalBadge({ signal }: { signal: Signal }) {
  const colors = {
    positive: 'bg-green-900/40 border-green-700 text-green-300',
    negative: 'bg-red-900/40 border-red-700 text-red-300',
    warning: 'bg-yellow-900/40 border-yellow-700 text-yellow-300',
    neutral: 'bg-gray-800 border-gray-600 text-gray-300',
  };
  const icons = {
    positive: <CheckCircle2 size={12} className="shrink-0" />,
    negative: <AlertTriangle size={12} className="shrink-0" />,
    warning: <AlertTriangle size={12} className="shrink-0" />,
    neutral: <Activity size={12} className="shrink-0" />,
  };
  return (
    <div className={`flex items-start gap-1.5 px-2 py-1.5 rounded border text-xs ${colors[signal.type]}`}>
      {icons[signal.type]}
      <span>{signal.message}</span>
    </div>
  );
}

function IntelligenceCard({ report, isHome }: { report: IntelligenceReport; isHome: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const radarData = [
    { subject: 'Form', A: report.formScore },
    { subject: 'Moral', A: report.moraleScore },
    { subject: 'Mali', A: report.financialScore },
    { subject: 'Teknik Dir.', A: report.coachStabilityScore },
    { subject: 'Kadro', A: report.squadDepthScore },
    { subject: 'Disiplin', A: report.disciplineScore },
  ];

  const color = isHome ? '#3b82f6' : '#ef4444';
  const bgGrad = isHome
    ? 'from-blue-900/30 to-gray-900'
    : 'from-red-900/30 to-gray-900';

  const overallColor =
    report.overallScore >= 70
      ? 'text-green-400'
      : report.overallScore >= 50
      ? 'text-yellow-400'
      : 'text-red-400';

  return (
    <div className={`rounded-xl border border-gray-700 bg-gradient-to-b ${bgGrad} p-4`}>
      <div className="flex items-center justify-between mb-3">
        <div>
          <span className="text-xs text-gray-400">{isHome ? 'Ev Sahibi' : 'Deplasman'}</span>
          <h3 className="font-bold text-white text-sm">{report.teamName}</h3>
        </div>
        <div className="text-right">
          <span className="text-xs text-gray-400">İstihbarat Skoru</span>
          <div className={`text-2xl font-black ${overallColor}`}>
            {report.overallScore.toFixed(0)}
          </div>
        </div>
      </div>

      <div className="h-40 mb-3">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={radarData}>
            <PolarGrid stroke="#374151" />
            <PolarAngleAxis dataKey="subject" tick={{ fill: '#9ca3af', fontSize: 10 }} />
            <Radar dataKey="A" stroke={color} fill={color} fillOpacity={0.25} />
          </RadarChart>
        </ResponsiveContainer>
      </div>

      <div className="space-y-1 mb-3">
        <ScoreBar value={report.moraleScore} label="Moral" color="bg-purple-500" />
        <ScoreBar value={report.financialScore} label="Mali Sağlık" color="bg-green-500" />
        <ScoreBar value={report.coachStabilityScore} label="Teknik Direktör" color="bg-blue-500" />
        <ScoreBar value={report.injuryImpactScore} label="Sakatlık Durumu" color="bg-orange-500" />
        <ScoreBar value={report.disciplineScore} label="Disiplin" color="bg-yellow-500" />
      </div>

      {report.riskFactors.length > 0 && (
        <div className="mb-2">
          {report.riskFactors.slice(0, 2).map((risk, i) => (
            <div
              key={i}
              className={`text-xs px-2 py-1 rounded mb-1 ${
                risk.severity === 'critical'
                  ? 'bg-red-900/60 text-red-300 border border-red-700'
                  : risk.severity === 'high'
                  ? 'bg-orange-900/40 text-orange-300 border border-orange-700'
                  : 'bg-yellow-900/30 text-yellow-300 border border-yellow-800'
              }`}
            >
              <span className="font-bold">{risk.name}:</span> {risk.description}
            </div>
          ))}
        </div>
      )}

      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-center gap-1 text-xs text-gray-400 hover:text-white transition-colors py-1"
      >
        {expanded ? 'Sinyalleri Gizle' : `${report.signals.length} Sinyal Göster`}
        <ChevronDown
          size={14}
          className={`transition-transform ${expanded ? 'rotate-180' : ''}`}
        />
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="space-y-1 mt-2">
              {report.signals.map((s, i) => (
                <SignalBadge key={i} signal={s} />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function PredictionDisplay({
  result,
  homeName,
  awayName,
}: {
  result: PredictionResult;
  homeName: string;
  awayName: string;
}) {
  const pieData = [
    { name: homeName, value: result.homeWinProbability, color: '#3b82f6' },
    { name: 'Beraberlik', value: result.drawProbability, color: '#6b7280' },
    { name: awayName, value: result.awayWinProbability, color: '#ef4444' },
  ];

  const confidenceColor =
    result.confidence >= 70
      ? 'text-green-400'
      : result.confidence >= 50
      ? 'text-yellow-400'
      : 'text-red-400';

  return (
    <div className="space-y-4">
      {/* Main Result */}
      <div className="bg-gray-800/60 rounded-xl border border-gray-700 p-5">
        <div className="flex items-center gap-2 mb-4">
          <Target size={18} className="text-green-400" />
          <span className="font-bold text-white">Tahmin Motoru Sonucu</span>
          <span className={`ml-auto text-sm font-bold ${confidenceColor}`}>
            %{result.confidence} Güven
          </span>
        </div>

        {/* Score prediction */}
        <div className="flex items-center justify-center gap-6 mb-5">
          <div className="text-center">
            <div className="text-xs text-gray-400 mb-1">{homeName}</div>
            <div className="text-5xl font-black text-blue-400">{result.predictedScore.home}</div>
          </div>
          <div className="text-2xl text-gray-500 font-bold">—</div>
          <div className="text-center">
            <div className="text-xs text-gray-400 mb-1">{awayName}</div>
            <div className="text-5xl font-black text-red-400">{result.predictedScore.away}</div>
          </div>
        </div>

        <div className="text-center mb-4">
          <span className="bg-green-900/40 border border-green-700 text-green-300 px-4 py-1.5 rounded-full text-sm font-bold">
            {result.recommendation}
          </span>
        </div>

        {/* Probability bars */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-xs text-blue-400 w-24">{homeName.split(' ').slice(-1)[0]}</span>
            <div className="flex-1 bg-gray-700 rounded-full h-3">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${result.homeWinProbability}%` }}
                transition={{ duration: 1, ease: 'easeOut' }}
                className="h-3 bg-blue-500 rounded-full"
              />
            </div>
            <span className="text-xs font-bold text-blue-300 w-8">%{result.homeWinProbability}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-400 w-24">Beraberlik</span>
            <div className="flex-1 bg-gray-700 rounded-full h-3">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${result.drawProbability}%` }}
                transition={{ duration: 1, ease: 'easeOut', delay: 0.1 }}
                className="h-3 bg-gray-500 rounded-full"
              />
            </div>
            <span className="text-xs font-bold text-gray-300 w-8">%{result.drawProbability}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-red-400 w-24">{awayName.split(' ').slice(-1)[0]}</span>
            <div className="flex-1 bg-gray-700 rounded-full h-3">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${result.awayWinProbability}%` }}
                transition={{ duration: 1, ease: 'easeOut', delay: 0.2 }}
                className="h-3 bg-red-500 rounded-full"
              />
            </div>
            <span className="text-xs font-bold text-red-300 w-8">%{result.awayWinProbability}</span>
          </div>
        </div>
      </div>

      {/* Pie + Markets */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-gray-800/60 rounded-xl border border-gray-700 p-3">
          <div className="h-32">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="value" cx="50%" cy="50%" innerRadius={35} outerRadius={55}>
                  {pieData.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number) => `%${value}`}
                  contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: 8 }}
                  labelStyle={{ color: '#e5e7eb' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="text-center text-xs text-gray-400 mt-1">Olasılık Dağılımı</div>
        </div>

        <div className="bg-gray-800/60 rounded-xl border border-gray-700 p-3 space-y-2">
          <div className="text-xs text-gray-400 font-semibold mb-2">Piyasa Tahminleri</div>
          <div className={`flex items-center justify-between text-xs px-2 py-1.5 rounded ${
            result.bothTeamsScore ? 'bg-green-900/30 text-green-300' : 'bg-gray-700 text-gray-400'
          }`}>
            <span>KG VAR</span>
            <span className="font-bold">{result.bothTeamsScore ? 'EVET' : 'HAYIR'}</span>
          </div>
          <div className={`flex items-center justify-between text-xs px-2 py-1.5 rounded ${
            result.over2_5 ? 'bg-green-900/30 text-green-300' : 'bg-gray-700 text-gray-400'
          }`}>
            <span>2.5 Üst</span>
            <span className="font-bold">{result.over2_5 ? 'EVET' : 'HAYIR'}</span>
          </div>
        </div>
      </div>

      {/* Advanced Intelligence Advice */}
      <div className="bg-indigo-900/20 border border-indigo-700 rounded-xl p-4">
        <div className="flex items-center gap-2 mb-2">
          <Brain size={16} className="text-indigo-400" />
          <span className="text-sm font-bold text-indigo-300">İstihbarat Analizi</span>
        </div>
        <p className="text-xs text-gray-300 leading-relaxed">{result.advancedAdvice}</p>
      </div>

      {/* Key Factors */}
      {result.keyFactors.length > 0 && (
        <div className="bg-gray-800/60 border border-gray-700 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <Zap size={16} className="text-yellow-400" />
            <span className="text-sm font-bold text-white">Kritik Faktörler</span>
          </div>
          <div className="space-y-1.5">
            {result.keyFactors.map((f, i) => (
              <div key={i} className="text-xs text-gray-300 flex items-start gap-2">
                <span className="text-yellow-400 mt-0.5">•</span>
                <span>{f}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Value Bet */}
      {result.valuebet && (
        <div className="bg-yellow-900/20 border border-yellow-600 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <Star size={16} className="text-yellow-400" />
            <span className="text-sm font-bold text-yellow-300">Değer Bahis Fırsatı</span>
            <span className="ml-auto text-xs text-yellow-400 bg-yellow-900/40 px-2 py-0.5 rounded-full">
              %{result.valuebet.confidence} Güven
            </span>
          </div>
          <div className="text-sm font-bold text-white mb-1">
            {result.valuebet.market}: {result.valuebet.selection}
          </div>
          <p className="text-xs text-gray-300">{result.valuebet.reason}</p>
        </div>
      )}
    </div>
  );
}

interface ApiStatus {
  name: string;
  status: 'success' | 'failed';
}

function ApiCheckList({ 
  statuses, 
  onRetry, 
  isRetrying,
  includeH2H,
  onToggleH2H,
}: { 
  statuses: ApiStatus[]; 
  onRetry?: () => void; 
  isRetrying?: boolean;
  includeH2H?: boolean;
  onToggleH2H?: (val: boolean) => void;
}) {
  if (!statuses || statuses.length === 0) return null;

  const hasFailed = statuses.some(s => s.status === 'failed');

  return (
    <div className="mt-8 bg-gray-900 border border-gray-700 rounded-xl p-5">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-4">
        <div className="flex items-center gap-2">
          <Activity size={18} className="text-green-400" />
          <h2 className="text-lg font-bold text-white">Veri Kaynağı & Kritik Faktör Kontrol Listesi</h2>
        </div>
        
        <div className="flex items-center gap-3">
          {/* H2H Toggle */}
          <div className="flex items-center gap-2 bg-gray-800 border border-gray-700 rounded-lg px-3 py-1.5">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">H2H Analizi</span>
            <button
              onClick={() => onToggleH2H?.(!includeH2H)}
              disabled={isRetrying}
              className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                includeH2H ? 'bg-green-600' : 'bg-gray-700'
              } ${isRetrying ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <span
                className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                  includeH2H ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
            <span className={`text-[10px] font-black ${includeH2H ? 'text-green-400' : 'text-gray-500'}`}>
              {includeH2H ? 'AÇIK' : 'KAPALI'}
            </span>
          </div>

          {hasFailed && onRetry && (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={onRetry}
              disabled={isRetrying}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-black transition-all ${
                isRetrying 
                  ? 'bg-gray-800 text-gray-500 cursor-not-allowed border border-gray-700'
                  : 'bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-900/40 border border-red-500'
              }`}
            >
              <RefreshCw size={14} className={isRetrying ? 'animate-spin' : ''} />
              {isRetrying ? 'VERİLER TEKRAR ZORLANIYOR...' : 'MAÇI YENİDEN DEĞERLENDİR'}
            </motion.button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        {statuses.map((item, i) => {
          const isH2HItem = item.name.includes('H2H') || item.name.includes('Kafa Kafaya');
          const status = (isH2HItem && !includeH2H) ? 'disabled' : item.status;
          
          return (
            <div
              key={i}
              className={`flex items-center justify-between p-2.5 rounded border text-[11px] transition-colors duration-300 ${
                status === 'success'
                  ? 'bg-green-900/10 border-green-800/50 text-green-300'
                  : status === 'disabled'
                  ? 'bg-gray-800/50 border-gray-700 text-gray-500 opacity-60'
                  : 'bg-red-900/20 border-red-800 text-red-300 animate-pulse'
              }`}
            >
              <span className="truncate mr-2 font-bold uppercase tracking-tighter">{item.name}</span>
              {status === 'success' ? (
                <CheckCircle2 size={14} className="shrink-0 text-green-400" />
              ) : status === 'disabled' ? (
                <Zap size={14} className="shrink-0 text-gray-600" />
              ) : (
                <div className="flex items-center gap-1.5">
                  <span className="text-[9px] font-black bg-red-600 text-white px-1 rounded-sm">BULUNAMADI</span>
                  <AlertTriangle size={14} className="shrink-0 text-red-500" />
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex items-center gap-2 text-[10px] text-gray-500 italic border-t border-gray-800 pt-3">
        <Zap size={10} className="text-yellow-500" />
        <span>Kritik faktörler için 10 kademeli akıllı tekrar deneme (retry) mekanizması aktiftir. H2H analizini devre dışı bırakırsanız, tahminler sadece güncel form ve diğer istihbarat verileriyle saniyeler içinde yeniden hesaplanır.</span>
      </div>
    </div>
  );
}

function RawDataDisplay({ data, homeName, awayName, currentSeason }: { data: PredictionResult['rawData']; homeName: string; awayName: string; currentSeason?: number }) {
  if (!data) return null;

    const formatDateShort = (dateStr: string) => {
      const d = new Date(dateStr);
      return d.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: '2-digit' });
    };

  return (
    <div className="mt-8 space-y-6">
      {/* Standings & H2H */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Puan Durumu */}
        <div className="bg-gray-900 border border-gray-700 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 size={18} className="text-blue-400" />
            <h3 className="font-bold text-white">Lig Puan Durumu</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="text-gray-500 border-b border-gray-800">
                  <th className="py-2 pr-2 font-medium">#</th>
                  <th className="py-2 font-medium">Takım</th>
                  <th className="py-2 px-1 font-medium text-center">O</th>
                  <th className="py-2 px-1 font-medium text-center">G</th>
                  <th className="py-2 px-1 font-medium text-center">B</th>
                  <th className="py-2 px-1 font-medium text-center">M</th>
                  <th className="py-2 px-1 font-medium text-center">P</th>
                </tr>
              </thead>
                <tbody>
                  {(() => {
                    const allStandings = data.standings?.[0]?.league?.standings?.[0] || [];
                    const top10 = allStandings.slice(0, 10);
                    const homeTeam = allStandings.find((s: any) => s.team.id === data.homeTeamId || s.team.name === homeName);
                    const awayTeam = allStandings.find((s: any) => s.team.id === data.awayTeamId || s.team.name === awayName);
                    
                    const displayList = [...top10];
                    if (homeTeam && !top10.find((s: any) => s.team.id === homeTeam.team.id)) {
                      displayList.push(homeTeam);
                    }
                    if (awayTeam && !displayList.find((s: any) => s.team.id === awayTeam.team.id)) {
                      displayList.push(awayTeam);
                    }
                    
                    // Sort by rank
                    displayList.sort((a, b) => a.rank - b.rank);

                    let lastRank = 0;

                    return displayList.map((s: any, i: number) => {
                      const showGap = lastRank !== 0 && s.rank > lastRank + 1;
                      lastRank = s.rank;
                      const isHighlighted = s.team.id === data.homeTeamId || s.team.id === data.awayTeamId || s.team.name === homeName || s.team.name === awayName;
                      
                      return (
                        <tr key={s.team.id || i} className={`border-b border-gray-800/50 ${isHighlighted ? 'bg-blue-600/30 text-blue-100' : ''}`}>
                          <td className="py-2 pr-2 text-gray-400">
                            {showGap ? '...' : ''}
                            {s.rank}
                          </td>
                          <td className="py-2 font-medium truncate max-w-[120px]">{s.team.name}</td>
                          <td className="py-2 px-1 text-center">{s.all.played}</td>
                          <td className="py-2 px-1 text-center text-green-400">{s.all.win}</td>
                          <td className="py-2 px-1 text-center text-gray-400">{s.all.draw}</td>
                          <td className="py-2 px-1 text-center text-red-400">{s.all.lose}</td>
                          <td className="py-2 px-1 text-center font-bold text-white">{s.points}</td>
                        </tr>
                      );
                    });
                  })()}
                </tbody>
            </table>
          </div>
        </div>

          {/* Kafa Kafaya (H2H) */}
          <div className="bg-gray-900 border border-gray-700 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <RefreshCw size={18} className="text-purple-400" />
              <h3 className="font-bold text-white">Geçmiş Karşılaşmalar (H2H)</h3>
              {data.h2h && data.h2h.length > 0 && (
                <span className="ml-auto text-[10px] text-gray-500">Son {Math.min(data.h2h.length, 6)} maç (yeniden eskiye)</span>
              )}
            </div>
            <div className="space-y-2">
              {data.h2h?.slice(0, 6).map((f: any, i: number) => {
                  const matchSeason = f.league?.season;
                  const isCurrentSeason = currentSeason ? matchSeason === currentSeason : false;
                  const homeWon = f.goals.home > f.goals.away;
                  const awayWon = f.goals.away > f.goals.home;
                  return (
                    <div key={i} className={`flex items-center justify-between p-2 rounded border text-[11px] ${isCurrentSeason ? 'bg-purple-900/20 border-purple-700/50' : 'bg-gray-800/40 border-gray-800'}`}>
                      <div className="flex flex-col w-[72px] shrink-0 gap-0.5">
                        <span className="text-gray-300 font-medium">{formatDateShort(f.fixture.date)}</span>
                        <span className={`text-[9px] font-bold px-1 rounded w-fit ${isCurrentSeason ? 'bg-purple-800/60 text-purple-300' : 'bg-gray-700 text-gray-500'}`}>
                          {matchSeason ? `${matchSeason}/${String(matchSeason+1).slice(-2)}` : '?'}
                        </span>
                      </div>
                      <span className={`flex-1 text-right pr-2 truncate ${f.teams.home.name === homeName ? 'text-blue-300 font-bold' : f.teams.home.name === awayName ? 'text-red-300 font-bold' : 'text-gray-300'}`}>{f.teams.home.name}</span>
                      <span className={`px-2 py-0.5 rounded font-bold text-white border shrink-0 ${homeWon ? 'bg-blue-900/40 border-blue-700' : awayWon ? 'bg-red-900/40 border-red-700' : 'bg-gray-800 border-gray-700'}`}>{f.goals.home} - {f.goals.away}</span>
                      <span className={`flex-1 text-left pl-2 truncate ${f.teams.away.name === awayName ? 'text-red-300 font-bold' : f.teams.away.name === homeName ? 'text-blue-300 font-bold' : 'text-gray-300'}`}>{f.teams.away.name}</span>
                    </div>
                  );
                })}
              {(!data.h2h || data.h2h.length === 0) && (
                <div className="text-center py-8 text-gray-500 text-xs italic">H2H verisi bulunamadı</div>
              )}
            </div>
          </div>
      </div>

      {/* Recent Matches */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Ev Sahibi Son Maçlar */}
        <div className="bg-gray-900 border border-gray-700 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp size={18} className="text-blue-400" />
            <h3 className="font-bold text-white">{homeName} - Son Maçlar</h3>
          </div>
          <div className="space-y-2">
            {data.homeRecent?.slice(0, 5).map((f: any, i: number) => {
              const isWin = (f.teams.home.name === homeName && f.goals.home > f.goals.away) || (f.teams.away.name === homeName && f.goals.away > f.goals.home);
              const isDraw = f.goals.home === f.goals.away;
              return (
                <div key={i} className="flex items-center justify-between p-2 rounded bg-gray-800/40 border border-gray-800 text-[11px]">
                  <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold ${isWin ? 'bg-green-500 text-black' : isDraw ? 'bg-gray-500 text-white' : 'bg-red-500 text-white'}`}>
                    {isWin ? 'G' : isDraw ? 'B' : 'M'}
                  </span>
                  <span className="text-gray-500 w-10 ml-2">{formatDateShort(f.fixture.date)}</span>
                  <span className="flex-1 text-right pr-2 truncate">{f.teams.home.name}</span>
                  <span className="font-bold text-white px-1">{f.goals.home}-{f.goals.away}</span>
                  <span className="flex-1 text-left pl-2 truncate">{f.teams.away.name}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Deplasman Son Maçlar */}
        <div className="bg-gray-900 border border-gray-700 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <TrendingDown size={18} className="text-red-400" />
            <h3 className="font-bold text-white">{awayName} - Son Maçlar</h3>
          </div>
          <div className="space-y-2">
            {data.awayRecent?.slice(0, 5).map((f: any, i: number) => {
              const isWin = (f.teams.home.name === awayName && f.goals.home > f.goals.away) || (f.teams.away.name === awayName && f.goals.away > f.goals.home);
              const isDraw = f.goals.home === f.goals.away;
              return (
                <div key={i} className="flex items-center justify-between p-2 rounded bg-gray-800/40 border border-gray-800 text-[11px]">
                  <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold ${isWin ? 'bg-green-500 text-black' : isDraw ? 'bg-gray-500 text-white' : 'bg-red-500 text-white'}`}>
                    {isWin ? 'G' : isDraw ? 'B' : 'M'}
                  </span>
                  <span className="text-gray-500 w-10 ml-2">{formatDateShort(f.fixture.date)}</span>
                  <span className="flex-1 text-right pr-2 truncate">{f.teams.home.name}</span>
                  <span className="font-bold text-white px-1">{f.goals.home}-{f.goals.away}</span>
                  <span className="flex-1 text-left pl-2 truncate">{f.teams.away.name}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Injuries */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Ev Sahibi Sakatlar */}
        <div className="bg-gray-900 border border-gray-700 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle size={18} className="text-orange-400" />
            <h3 className="font-bold text-white">{homeName} - Sakat Listesi</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {data.homeInjuries?.map((inj: any, i: number) => (
              <div key={i} className="p-2 rounded bg-red-900/10 border border-red-900/30 text-[11px]">
                <div className="font-bold text-red-300">{inj.player.name}</div>
                <div className="text-gray-500 italic">{inj.player.type || 'Sakat'} - {inj.player.reason || 'Bilinmiyor'}</div>
              </div>
            ))}
            {(!data.homeInjuries || data.homeInjuries.length === 0) && (
              <div className="col-span-full text-center py-4 text-gray-500 text-xs italic">Sakat oyuncu kaydı yok</div>
            )}
          </div>
        </div>

        {/* Deplasman Sakatlar */}
        <div className="bg-gray-900 border border-gray-700 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle size={18} className="text-orange-400" />
            <h3 className="font-bold text-white">{awayName} - Sakat Listesi</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {data.awayInjuries?.map((inj: any, i: number) => (
              <div key={i} className="p-2 rounded bg-red-900/10 border border-red-900/30 text-[11px]">
                <div className="font-bold text-red-300">{inj.player.name}</div>
                <div className="text-gray-500 italic">{inj.player.type || 'Sakat'} - {inj.player.reason || 'Bilinmiyor'}</div>
              </div>
            ))}
            {(!data.awayInjuries || data.awayInjuries.length === 0) && (
              <div className="col-span-full text-center py-4 text-gray-500 text-xs italic">Sakat oyuncu kaydı yok</div>
            )}
          </div>
        </div>
      </div>

      {/* Referee, Venue & Weather */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Hakem Bilgisi */}
        <div className="lg:col-span-2 bg-gray-900 border border-gray-700 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <Shield size={18} className="text-yellow-400" />
            <h3 className="font-bold text-white">Hakem Analizi: {data.referee?.name || 'Bilinmiyor'}</h3>
          </div>
          <div className="space-y-2">
            <div className="text-[10px] text-gray-500 mb-2 uppercase tracking-wider font-bold">Hakemin Son 10 Maçı (Aynı Lig)</div>
            {data.referee?.lastMatches?.map((f: any, i: number) => (
                <div key={i} className="flex items-center justify-between p-2 rounded bg-gray-800/40 border border-gray-800 text-[11px]">
                    <span className="text-gray-500 w-10">{formatDateShort(f.fixture.date)}</span>
                    <span className="flex-1 text-right pr-2 truncate">{f.teams.home.name}</span>
                    <span className="bg-gray-800 px-2 py-0.5 rounded font-bold text-white border border-gray-700">{f.goals.home} - {f.goals.away}</span>
                    <span className="flex-1 text-left pl-2 truncate">{f.teams.away.name}</span>
                </div>
            ))}
            {(!data.referee?.lastMatches || data.referee.lastMatches.length === 0) && (
              <div className="text-center py-8 text-gray-500 text-xs italic">Hakem geçmişi bu lig için bulunamadı</div>
            )}
          </div>
        </div>

        {/* Saha & Hava Durumu */}
        <div className="space-y-6">
            {/* Stat Bilgisi */}
            <div className="bg-gray-900 border border-gray-700 rounded-xl p-5">
                <div className="flex items-center gap-2 mb-4">
                    <Star size={18} className="text-blue-400" />
                    <h3 className="font-bold text-white">Stadyum Bilgisi</h3>
                </div>
                <div className="space-y-3">
                    <div>
                        <div className="text-[10px] text-gray-500 uppercase">Stadyum</div>
                        <div className="text-sm font-bold text-white">{data.venue?.name || 'Bilinmiyor'}</div>
                    </div>
                    <div>
                        <div className="text-[10px] text-gray-500 uppercase">Şehir</div>
                        <div className="text-sm font-bold text-white">{data.venue?.city || 'Bilinmiyor'}</div>
                    </div>
                </div>
            </div>

            {/* Hava Durumu */}
            <div className="bg-gray-900 border border-gray-700 rounded-xl p-5">
                <div className="flex items-center gap-2 mb-4">
                    <Activity size={18} className="text-cyan-400" />
                    <h3 className="font-bold text-white">Hava Durumu</h3>
                </div>
                {data.weather ? (
                    <div className="flex items-center gap-4">
                        <div className="text-3xl font-black text-cyan-400">{data.weather.temp}°C</div>
                        <div className="flex-1">
                            <div className="text-sm font-bold text-white capitalize">{data.weather.desc}</div>
                            <div className="text-[10px] text-gray-500">Nem: %{data.weather.humidity} | Rüzgar: {data.weather.wind} km/h</div>
                        </div>
                    </div>
                ) : (
                    <div className="text-center py-4 text-gray-500 text-xs italic">Hava durumu bilgisi şu an sağlanamıyor</div>
                )}
            </div>
        </div>
      </div>
    </div>
  );
}

function AnalysisLogicDetail() {
  const logicPoints = [
    {
      title: 'Poisson Dağılımı ve xG (Beklenen Gol)',
      description: 'Temel tahmin, takımların sezonluk gol atma ve yeme ortalamalarına dayanır. Ev sahibi ve deplasman performansları ayrı ayrı hesaplanarak bir "xG" değeri oluşturulur.',
      icon: <Target className="text-blue-400" size={14} />,
    },
    {
      title: 'İstihbarat Katsayıları (Kritik Faktörler)',
      description: 'Mali sağlık (maaş ödemeleri), moral (seriler), teknik direktör istikrarı ve kadro derinliği analize dahil edilir. Örneğin, finansal kriz yaşayan takımların performansında %12\'ye varan düşüş uygulanır.',
      icon: <Brain className="text-purple-400" size={14} />,
    },
    {
      title: 'H2H (Kafa Kafaya) Psikolojik Üstünlük',
      description: 'İki takım arasındaki son 10 maçın sonuçları, "psikolojik katsayı" olarak xG değerine eklenir. Eğer H2H devre dışı bırakılırsa bu katsayı nötr kabul edilir.',
      icon: <RefreshCw className="text-green-400" size={14} />,
    },
    {
      title: 'Disiplin ve Saha Faktörü',
      description: 'Hakemin kart çıkarma eğilimi ve stadyumun atmosferi, özellikle deplasman takımının disiplin skoru ve oyun içi direncini %7-10 oranında etkiler.',
      icon: <Shield className="text-yellow-400" size={14} />,
    },
    {
      title: 'Olasılık Matrisi ve Skor Tahmini',
      description: 'Tüm katsayılar birleştirilerek 0-0\'dan 6-6\'ya kadar tüm skor ihtimalleri hesaplanır ve en yüksek olasılıklı sonuçlar sunulur.',
      icon: <Activity className="text-cyan-400" size={14} />,
    },
    {
      title: 'Değer Bahis (Value Bet) Tespiti',
      description: 'Sistemin hesapladığı olasılıklar, piyasadaki güncel oranlarla karşılaştırılır. Eğer sistemin olasılığı piyasa fiyatından %5 daha yüksekse, bu bir "Değer Fırsatı" olarak işaretlenir.',
      icon: <DollarSign className="text-green-500" size={14} />,
    },
  ];

  return (
    <div className="mt-8 bg-gray-900/50 border border-gray-800 rounded-xl p-6">
      <div className="flex items-center gap-2 mb-6">
        <Zap className="text-yellow-400" size={20} />
        <h2 className="text-lg font-bold text-white uppercase tracking-wider">Detaylı Analiz Metodolojisi & Logic</h2>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {logicPoints.map((point, i) => (
          <div key={i} className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="bg-gray-800 p-1.5 rounded-lg border border-gray-700">
                {point.icon}
              </div>
              <h4 className="text-xs font-black text-gray-200 uppercase tracking-tight">{point.title}</h4>
            </div>
            <p className="text-[11px] text-gray-500 leading-relaxed pl-1">
              {point.description}
            </p>
          </div>
        ))}
      </div>
      <div className="mt-8 p-4 bg-blue-900/10 border border-blue-900/30 rounded-lg">
        <div className="flex items-start gap-3">
          <AlertTriangle className="text-blue-400 shrink-0 mt-0.5" size={16} />
          <div className="text-[11px] text-blue-200/70 leading-relaxed italic">
            <strong className="text-blue-300 block mb-1">NOT: ScoutAI Motoru Hakkında</strong>
            Bu sistem, saf istatistiğin ötesine geçerek saha dışı faktörleri (mali durum, hoca etkisi, sakatlık derinliği) sayısal verilere döken bir hibrit algoritma kullanır. Her analiz, API Football ve gerçek zamanlı istihbarat kaynaklarından gelen yaklaşık 18 farklı veri noktasının çapraz sorgulanmasıyla oluşturulur.
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  const [selectedLeague, setSelectedLeague] = useState<number | null>(null);
  const [selectedSeason, setSelectedSeason] = useState<number>(2024);
  const [fixtures, setFixtures] = useState<Fixture[]>([]);
  const [selectedFixture, setSelectedFixture] = useState<Fixture | null>(null);
  const [prediction, setPrediction] = useState<PredictionResult | null>(null);
  const [apiStatuses, setApiStatuses] = useState<ApiStatus[]>([]);
  const [loading, setLoading] = useState(false);
  const [includeH2H, setIncludeH2H] = useState(true);

  const [loadingFixtures, setLoadingFixtures] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [fixtureMode, setFixtureMode] = useState<'league' | 'today'>('today');

  const seasons = [2025, 2024, 2023, 2022];

  useEffect(() => {
    if (fixtureMode === 'today') {
      fetchTodayFixtures();
    } else if (selectedLeague) {
      fetchFixtures();
    }
  }, [selectedLeague, selectedSeason, fixtureMode]);

  const fetchTodayFixtures = async () => {
    setLoadingFixtures(true);
    setFixtures([]);
    setSelectedFixture(null);
    setPrediction(null);
    setStep(2);
    try {
      const res = await fetch(`/api/fixtures?mode=today`);
      const data = await res.json();
      setFixtures(data.fixtures || []);
    } catch (e) {
      setError('Maçlar yüklenemedi');
    } finally {
      setLoadingFixtures(false);
    }
  };

  const fetchFixtures = async () => {
    if (!selectedLeague) return;
    setLoadingFixtures(true);
    setFixtures([]);
    setSelectedFixture(null);
    setPrediction(null);
    setStep(2);
    try {
      const res = await fetch(
        `/api/fixtures?league=${selectedLeague}&season=${selectedSeason}`
      );
      const data = await res.json();
      setFixtures(data.fixtures || []);
    } catch (e) {
      setError('Maçlar yüklenemedi');
    } finally {
      setLoadingFixtures(false);
    }
  };

  const fetchPrediction = async (fixture: Fixture, h2hOption = includeH2H) => {
    setSelectedFixture(fixture);
    setStep(3);
    setLoading(true);
    setPrediction(null);
    setError(null);
    // Use fixture's own league/season info when in today mode
    const leagueId = (fixture as any).league?.id ?? selectedLeague;
    const seasonYear = (fixture as any).league?.season ?? selectedSeason;
      try {
        const res = await fetch(
          `/api/predict?fixtureId=${fixture.fixture.id}&league=${leagueId}&season=${seasonYear}&includeH2H=${h2hOption}`
        );
        const data = await res.json();
        if (data.error) throw new Error(data.error);
        setPrediction(data.prediction);
        setApiStatuses(data.apiStatuses || []);
      } catch (e: any) {

      setError(e.message || 'Tahmin hesaplanamadı');
    } finally {
      setLoading(false);
    }
  };

  const filteredFixtures = fixtures.filter((f) => {
    const q = searchQuery.toLowerCase();
    return (
      f.teams.home.name.toLowerCase().includes(q) ||
      f.teams.away.name.toLowerCase().includes(q)
    );
  });

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-900/80 backdrop-blur sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Brain className="text-green-400" size={22} />
            <span className="font-black text-lg tracking-tight">
              <span className="text-green-400">SCOUT</span>
              <span className="text-white">AI</span>
            </span>
          </div>
          <span className="text-gray-500 text-xs hidden sm:block">
            Gelişmiş Futbol Tahmin & İstihbarat Motoru
          </span>
          <div className="ml-auto flex items-center gap-2">
            <span className="text-xs text-gray-500">Sezon:</span>
            <select
              value={selectedSeason}
              onChange={(e) => setSelectedSeason(parseInt(e.target.value))}
              className="bg-gray-800 border border-gray-700 rounded px-2 py-1 text-xs text-white"
            >
              {seasons.map((s) => (
                <option key={s} value={s}>{s}/{s + 1}</option>
              ))}
            </select>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-6">
        {/* Step indicators */}
        <div className="flex items-center gap-2 mb-6">
          {[
            { n: 1, label: 'Lig Seç' },
            { n: 2, label: 'Maç Seç' },
            { n: 3, label: 'Analiz' },
          ].map(({ n, label }) => (
            <div key={n} className="flex items-center gap-2">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                  step >= n
                    ? 'bg-green-500 text-black'
                    : 'bg-gray-700 text-gray-400'
                }`}
              >
                {n}
              </div>
              <span className={`text-xs ${step >= n ? 'text-white' : 'text-gray-500'}`}>
                {label}
              </span>
              {n < 3 && <div className="w-8 h-px bg-gray-700" />}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: League + Fixture selectors */}
          <div className="lg:col-span-1 space-y-4">
              {/* Mode Toggle */}
              <div className="bg-gray-900 border border-gray-700 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Activity size={16} className="text-green-400" />
                  <span className="font-semibold text-sm">Maç Modu</span>
                </div>
                <div className="flex rounded-lg overflow-hidden border border-gray-700 mb-0">
                  <button
                    onClick={() => setFixtureMode('today')}
                    className={`flex-1 py-2 text-xs font-semibold transition-all ${
                      fixtureMode === 'today'
                        ? 'bg-green-500 text-black'
                        : 'bg-gray-800 text-gray-400 hover:text-white'
                    }`}
                  >
                    Bugünkü Maçlar
                  </button>
                  <button
                    onClick={() => setFixtureMode('league')}
                    className={`flex-1 py-2 text-xs font-semibold transition-all ${
                      fixtureMode === 'league'
                        ? 'bg-green-500 text-black'
                        : 'bg-gray-800 text-gray-400 hover:text-white'
                    }`}
                  >
                    Lig Seç
                  </button>
                </div>
              </div>

              {/* League Selector — only when in league mode */}
              {fixtureMode === 'league' && (
              <div className="bg-gray-900 border border-gray-700 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-3">
                  <BarChart3 size={16} className="text-green-400" />
                  <span className="font-semibold text-sm">Lig Seçimi</span>
                </div>
                <div className="space-y-1.5">
                  {POPULAR_LEAGUES.map((league) => (
                    <button
                      key={league.id}
                      onClick={() => setSelectedLeague(league.id)}
                      className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs transition-all ${
                        selectedLeague === league.id
                          ? 'bg-green-500/20 border border-green-600 text-green-300'
                          : 'hover:bg-gray-800 text-gray-300 border border-transparent'
                      }`}
                    >
                      <span>{league.flag}</span>
                      <span className="flex-1 text-left">{league.name}</span>
                      {selectedLeague === league.id && (
                        <CheckCircle2 size={12} className="text-green-400" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
              )}
            </div>

          {/* Center: Fixtures */}
          <div className="lg:col-span-1">
            <div className="bg-gray-900 border border-gray-700 rounded-xl p-4 h-full">
              <div className="flex items-center gap-2 mb-3">
                <Activity size={16} className="text-blue-400" />
                <span className="font-semibold text-sm">
                  {fixtureMode === 'today' ? `Bugünkü Maçlar (${TODAY})` : 'Maçlar'}
                </span>
                {loadingFixtures && <RefreshCw size={12} className="animate-spin text-gray-400 ml-auto" />}
                {!loadingFixtures && fixtures.length > 0 && (
                  <span className="ml-auto text-xs text-gray-500">{fixtures.length} maç</span>
                )}
              </div>

              {fixtureMode === 'league' && !selectedLeague && (
                <div className="text-center py-12 text-gray-500 text-sm">
                  Başlamak için bir lig seçin
                </div>
              )}

              {!loadingFixtures && fixtures.length === 0 && (fixtureMode === 'today' || selectedLeague) && (
                <div className="text-center py-12 text-gray-500 text-sm">
                  {fixtureMode === 'today'
                    ? 'Bugün için planlanmış maç bulunamadı'
                    : 'Bu sezon için maç bulunamadı'}
                </div>
              )}

              {fixtures.length > 0 && (
                <>
                  <div className="relative mb-3">
                    <Search size={12} className="absolute left-2.5 top-2.5 text-gray-500" />
                    <input
                      type="text"
                      placeholder="Takım ara..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-gray-800 border border-gray-700 rounded-lg pl-7 pr-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-green-600"
                    />
                  </div>
                    <div className="space-y-1.5 max-h-[500px] overflow-y-auto pr-1">
                      {filteredFixtures.map((fixture) => (
                        <button
                          key={fixture.fixture.id}
                          onClick={() => fetchPrediction(fixture)}
                          className={`w-full rounded-lg px-3 py-2.5 text-left transition-all ${
                            selectedFixture?.fixture.id === fixture.fixture.id
                              ? 'bg-blue-900/30 border border-blue-700'
                              : 'hover:bg-gray-800 border border-transparent'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs text-gray-500">{formatDate(fixture.fixture.date)}</span>
                            <span className="text-xs text-gray-600 truncate max-w-[110px]">
                              {fixtureMode === 'today'
                                ? (fixture as any).league?.name ?? fixture.league.round
                                : fixture.league.round}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <img src={fixture.teams.home.logo} alt="" className="w-5 h-5 object-contain" />
                            <span className="text-xs font-semibold flex-1">{fixture.teams.home.name}</span>
                            <span className="text-xs text-gray-500">vs</span>
                            <span className="text-xs font-semibold flex-1 text-right">{fixture.teams.away.name}</span>
                            <img src={fixture.teams.away.logo} alt="" className="w-5 h-5 object-contain" />
                          </div>
                        </button>
                      ))}
                    </div>
                </>
              )}
            </div>
          </div>

          {/* Right: Prediction */}
          <div className="lg:col-span-1">
            {loading && (
              <div className="bg-gray-900 border border-gray-700 rounded-xl p-8 flex flex-col items-center justify-center gap-4">
                <div className="relative w-16 h-16">
                  <div className="absolute inset-0 border-4 border-gray-700 rounded-full" />
                  <div className="absolute inset-0 border-4 border-green-400 rounded-full border-t-transparent animate-spin" />
                </div>
                <div className="text-center">
                  <div className="text-white font-semibold mb-1">İstihbarat Analizi</div>
                  <div className="text-xs text-gray-400">
                    Mali sağlık, moral, teknik direktör,<br />
                    kadro derinliği, H2H hesaplanıyor...
                  </div>
                </div>
                <div className="flex gap-2 flex-wrap justify-center">
                  {['Finansal', 'Moral', 'Kadro', 'Koç', 'H2H', 'Poisson'].map((l) => (
                    <span key={l} className="text-xs bg-gray-800 text-gray-400 px-2 py-0.5 rounded-full animate-pulse">
                      {l}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {error && (
              <div className="bg-red-900/20 border border-red-700 rounded-xl p-4">
                <div className="flex items-center gap-2 text-red-400 mb-1">
                  <AlertTriangle size={16} />
                  <span className="font-semibold">Hata</span>
                </div>
                <p className="text-xs text-red-300">{error}</p>
              </div>
            )}

            {!loading && !prediction && !error && (
              <div className="bg-gray-900 border border-gray-700 rounded-xl p-8 flex flex-col items-center justify-center gap-3 min-h-[300px]">
                <Brain size={48} className="text-gray-700" />
                <div className="text-center">
                  <div className="text-gray-400 font-semibold mb-1">Tahmin Bekleniyor</div>
                  <div className="text-xs text-gray-500">
                    Bir maç seçin, motor tüm<br />istihbarat faktörlerini analiz etsin
                  </div>
                </div>
              </div>
            )}

            {prediction && selectedFixture && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
              >
                <PredictionDisplay
                  result={prediction}
                  homeName={selectedFixture.teams.home.name}
                  awayName={selectedFixture.teams.away.name}
                />
              </motion.div>
            )}
          </div>
        </div>

        {/* Intelligence Reports - Full Width */}
        {prediction && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mt-6"
          >
            <div className="flex items-center gap-2 mb-4">
              <Brain size={20} className="text-purple-400" />
              <h2 className="text-lg font-bold">Takım İstihbarat Raporları</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <IntelligenceCard report={prediction.homeIntelligence} isHome={true} />
                <IntelligenceCard report={prediction.awayIntelligence} isHome={false} />
              </div>
                
                <ApiCheckList 
                  statuses={apiStatuses} 
                  onRetry={() => selectedFixture && fetchPrediction(selectedFixture)}
                  isRetrying={loading}
                  includeH2H={includeH2H}
                  onToggleH2H={(val) => {
                    setIncludeH2H(val);
                    if (selectedFixture) {
                      fetchPrediction(selectedFixture, val);
                    }
                  }}
                />

                  <RawDataDisplay 
                    data={prediction.rawData} 
                    homeName={selectedFixture.teams.home.name} 
                    awayName={selectedFixture.teams.away.name}
                    currentSeason={selectedFixture.league?.season ?? selectedSeason}
                  />

                <AnalysisLogicDetail />
              </motion.div>
            )}
          </div>



      {/* Footer */}
      <footer className="border-t border-gray-800 py-4 mt-8">
        <div className="max-w-6xl mx-auto px-4 text-center text-xs text-gray-600">
          ScoutAI — API-Football verileri ile güçlendirilmiş tahmin & istihbarat motoru.
          Bahis tavsiyesi değildir.
        </div>
      </footer>
    </div>
  );
}
