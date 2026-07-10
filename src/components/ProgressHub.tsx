import React from "react";
import { 
  Award, Calendar, CheckSquare, TrendingUp, PieChart, Star, 
  Sparkles, CheckCircle2, Circle, Flame, ArrowUpRight
} from "lucide-react";
import { Habit } from "../types";
import { categoryConfig } from "./Dashboard";

interface ProgressHubProps {
  habits: Habit[];
}

export default function ProgressHub({ habits }: ProgressHubProps) {
  // Generate past 7 days dates
  const getPast7Days = () => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days.push(d);
    }
    return days;
  };

  const past7Days = getPast7Days();

  // 1. Total completions historically
  let totalCompletions = 0;
  habits.forEach(h => {
    if (h.history) {
      Object.keys(h.history).forEach(date => {
        if (h.history[date] === true) {
          totalCompletions++;
        }
      });
    }
  });

  // 2. Average completion rate over past 7 days
  let totalOpportunities = habits.length * 7;
  let completionsIn7Days = 0;

  past7Days.forEach(day => {
    const dateStr = day.toLocaleDateString("en-CA");
    habits.forEach(h => {
      if (h.history?.[dateStr] === true) {
        completionsIn7Days++;
      }
    });
  });

  const completionRate7Days = totalOpportunities > 0 
    ? Math.round((completionsIn7Days / totalOpportunities) * 100) 
    : 0;

  // 3. Category distribution
  const categoryCounts: Record<string, { total: number; completed: number }> = {
    health: { total: 0, completed: 0 },
    mind: { total: 0, completed: 0 },
    work: { total: 0, completed: 0 },
    social: { total: 0, completed: 0 },
    custom: { total: 0, completed: 0 }
  };

  habits.forEach(h => {
    if (categoryCounts[h.category]) {
      categoryCounts[h.category].total++;
      // Count completions in history
      if (h.history) {
        Object.keys(h.history).forEach(date => {
          if (h.history[date] === true) {
            categoryCounts[h.category].completed++;
          }
        });
      }
    }
  });

  // 4. Best single streak
  const bestSingleStreak = habits.reduce((max, h) => Math.max(max, h.bestStreak || 0), 0);

  // 5. Completion trend for SVG line graph (last 7 days)
  const dailyPercentages = past7Days.map(day => {
    const dateStr = day.toLocaleDateString("en-CA");
    const completedCount = habits.filter(h => h.history?.[dateStr] === true).length;
    const rate = habits.length > 0 ? (completedCount / habits.length) * 100 : 0;
    return {
      dayLabel: day.toLocaleDateString("en-US", { weekday: "short" }).substring(0, 3),
      dateStr,
      rate,
      completedCount,
      totalCount: habits.length
    };
  });

  // SVG dimensions for the trend line chart
  const width = 340;
  const height = 110;
  const padding = 20;
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;

  // Generate SVG points path
  const points = dailyPercentages.map((p, i) => {
    const x = padding + (i * chartWidth) / 6;
    const y = height - padding - (p.rate * chartHeight) / 100;
    return `${x},${y}`;
  }).join(" ");

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-transparent">
      {/* Top Header */}
      <div className="px-5 py-3 border-b border-white/10 bg-white/5 backdrop-blur-md flex items-center gap-3 shrink-0">
        <div className="p-2 bg-cyan-500/15 border border-cyan-500/30 rounded-xl text-cyan-300">
          <TrendingUp size={18} />
        </div>
        <div>
          <h1 className="text-sm font-display font-semibold text-white">Progress Analytics</h1>
          <p className="text-[10px] text-white/50 font-mono">Visualize your compounding consistency</p>
        </div>
      </div>

      {/* Main Hub Area */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 no-scrollbar bg-transparent">
        
        {/* Compounding Metric Cards */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white/5 border border-white/10 backdrop-blur-lg rounded-2xl p-3.5 flex items-start gap-3 relative overflow-hidden group">
            <div className="p-2 rounded-xl bg-cyan-500/15 border border-cyan-500/25 text-cyan-300">
              <Star size={16} className="fill-cyan-300/10" />
            </div>
            <div>
              <span className="block text-[10px] font-mono text-white/50 uppercase tracking-widest">Total Done</span>
              <span className="block text-xl font-display font-bold text-white mt-0.5">{totalCompletions}</span>
              <span className="block text-[9px] text-white/40 mt-1 font-mono font-medium">Completed check-ins</span>
            </div>
            <ArrowUpRight size={14} className="absolute top-3 right-3 text-white/20 group-hover:text-cyan-300 transition-colors" />
          </div>

          <div className="bg-white/5 border border-white/10 backdrop-blur-lg rounded-2xl p-3.5 flex items-start gap-3 relative overflow-hidden group">
            <div className="p-2 rounded-xl bg-purple-500/15 border border-purple-500/25 text-purple-300">
              <Flame size={16} className="fill-purple-300/10" />
            </div>
            <div>
              <span className="block text-[10px] font-mono text-white/50 uppercase tracking-widest">Peak Streak</span>
              <span className="block text-xl font-display font-bold text-white mt-0.5">{bestSingleStreak}d</span>
              <span className="block text-[9px] text-white/40 mt-1 font-mono font-medium">Record single habit</span>
            </div>
            <ArrowUpRight size={14} className="absolute top-3 right-3 text-white/20 group-hover:text-purple-300 transition-colors" />
          </div>
        </div>

        {/* Consistency Trend (SVG Line Graph) */}
        <div className="bg-white/5 border border-white/10 rounded-3xl p-4 backdrop-blur-lg">
          <div className="flex items-center justify-between mb-2">
            <div>
              <span className="text-[10px] font-mono text-white/50 uppercase tracking-widest">7-Day Efficiency</span>
              <h2 className="text-sm font-display font-semibold text-white mt-0.5">Consistency Trend</h2>
            </div>
            <div className="text-right">
              <span className="text-lg font-display font-bold text-cyan-300">{completionRate7Days}%</span>
              <span className="block text-[9px] text-white/40 font-mono">Average completion</span>
            </div>
          </div>

          {/* SVG Sparkline Graph */}
          {habits.length === 0 ? (
            <div className="h-28 flex items-center justify-center text-xs text-white/40 font-mono">
              Add habits to visualize progress trends.
            </div>
          ) : (
            <div className="relative mt-2">
              <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className="overflow-visible">
                {/* Horizontal grid lines */}
                <line x1={padding} y1={padding} x2={width - padding} y2={padding} stroke="rgba(255,255,255,0.08)" strokeDasharray="3,3" />
                <line x1={padding} y1={height/2} x2={width - padding} y2={height/2} stroke="rgba(255,255,255,0.08)" strokeDasharray="3,3" />
                <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="rgba(255,255,255,0.08)" strokeDasharray="3,3" />

                {/* Shaded Area under path */}
                <path
                  d={`M ${padding},${height - padding} L ${points} L ${width - padding},${height - padding} Z`}
                  fill="url(#grad)"
                  opacity="0.15"
                />

                {/* Line path */}
                <polyline
                  fill="none"
                  stroke="#22d3ee"
                  strokeWidth="2.5"
                  points={points}
                />

                {/* Interactive Points circles */}
                {dailyPercentages.map((p, i) => {
                  const x = padding + (i * chartWidth) / 6;
                  const y = height - padding - (p.rate * chartHeight) / 100;
                  return (
                    <circle
                      key={i}
                      cx={x}
                      cy={y}
                      r="4"
                      className="fill-cyan-300 stroke-slate-950"
                      strokeWidth="1.5"
                    />
                  );
                })}

                {/* Definitions for gradient */}
                <defs>
                  <linearGradient id="grad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#22d3ee" />
                    <stop offset="100%" stopColor="#d946ef" stopOpacity="0" />
                  </linearGradient>
                </defs>
              </svg>

              {/* Bottom labels */}
              <div className="flex justify-between px-3 mt-1 text-[9px] font-mono text-white/45">
                {dailyPercentages.map((p, i) => (
                  <span key={i} className="w-10 text-center uppercase">{p.dayLabel}</span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 7-Day Completion Matrix Grid */}
        <div className="bg-white/5 border border-white/10 rounded-3xl p-4 backdrop-blur-lg">
          <span className="text-[10px] font-mono text-white/50 uppercase tracking-widest">History Matrix</span>
          <h2 className="text-sm font-display font-semibold text-white mt-0.5 mb-3.5">7-Day Completion Log</h2>

          {habits.length === 0 ? (
            <div className="py-6 text-center text-xs text-white/40 font-mono">
              No habit histories registered.
            </div>
          ) : (
            <div className="space-y-3.5">
              {habits.map((h) => (
                <div key={h.id} className="flex items-center justify-between border-b border-white/5 pb-2 last:border-0 last:pb-0">
                  <div className="flex items-center gap-2 max-w-[40%] shrink-0">
                    <span className={`w-2 h-2 rounded-full ${categoryConfig[h.category]?.solidColor || "bg-slate-500"}`}></span>
                    <span className="text-xs font-semibold text-white/90 truncate">{h.name}</span>
                  </div>

                  <div className="flex gap-2">
                    {past7Days.map((day, idx) => {
                      const dateStr = day.toLocaleDateString("en-CA");
                      const done = h.history?.[dateStr] === true;
                      
                      return (
                        <div 
                          key={idx}
                          className="flex flex-col items-center gap-1"
                        >
                          <span className="text-[8px] font-mono text-white/30 scale-90 uppercase">
                            {day.toLocaleDateString("en-US", { weekday: "short" }).substring(0, 1)}
                          </span>
                          <div 
                            className={`w-6 h-6 rounded-lg flex items-center justify-center transition-all ${
                              done 
                                ? `bg-cyan-400 text-slate-950 scale-100 shadow-sm shadow-cyan-400/20` 
                                : "bg-white/5 border border-white/10 text-white/10"
                            }`}
                            title={`${h.name} on ${dateStr}: ${done ? 'Completed' : 'Missed'}`}
                          >
                            {done ? <CheckCircle2 size={13} strokeWidth={3} className="text-slate-950" /> : <Circle size={10} className="opacity-10" />}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Category Strength Breakdown */}
        <div className="bg-white/5 border border-white/10 rounded-3xl p-4 pb-5 backdrop-blur-lg">
          <span className="text-[10px] font-mono text-white/50 uppercase tracking-widest">Category Breakdown</span>
          <h2 className="text-sm font-display font-semibold text-white mt-0.5 mb-4">Habit Dimensions</h2>

          <div className="space-y-3.5">
            {Object.keys(categoryConfig).map((cat) => {
              const count = categoryCounts[cat] || { total: 0, completed: 0 };
              if (count.total === 0) return null; // Only show active categories

              const config = categoryConfig[cat as keyof typeof categoryConfig];
              const CatIcon = config.icon;

              return (
                <div key={cat} className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs">
                    <div className="flex items-center gap-2">
                      <div className={`p-1 rounded-lg ${config.color} backdrop-blur-sm`}>
                        <CatIcon size={12} />
                      </div>
                      <span className="font-semibold text-white/95 capitalize">{cat}</span>
                      <span className="text-[10px] font-mono text-white/40">({count.total} active)</span>
                    </div>
                    <span className="font-mono text-white/60 text-[10px]">
                      {count.completed} completed entries
                    </span>
                  </div>

                  {/* Visual Progress Bar */}
                  <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden border border-white/5">
                    <div 
                      className={`h-full rounded-full bg-gradient-to-r from-cyan-400 to-purple-400 shadow-[0_0_6px_rgba(34,211,238,0.3)]`}
                      style={{ 
                        width: `${Math.min(100, count.completed > 0 ? (count.completed / (count.total * 7)) * 100 : 0)}%` 
                      }}
                    ></div>
                  </div>
                </div>
              );
            })}

            {habits.length === 0 && (
              <div className="py-6 text-center text-xs text-white/40 font-mono">
                Add habits in different categories to track balance.
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
