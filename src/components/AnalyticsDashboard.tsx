import React from 'react';
import { CivicIssue } from '../types';
import { 
  BarChart3, Activity, CheckCircle, Flame, PieChart, TrendingUp, DollarSign, Vote 
} from 'lucide-react';

interface AnalyticsDashboardProps {
  issues: CivicIssue[];
}

export default function AnalyticsDashboard({ issues }: AnalyticsDashboardProps) {
  // Aggregate Metrics Calculations safely
  const totalTickets = issues.length;
  
  const resolvedCount = issues.filter(i => i.status === 'Resolved').length;
  const dispatchCount = issues.filter(i => i.status === 'Dispatched' || i.status === 'In Progress').length;
  const validationCount = issues.filter(i => i.status === 'Validating').length;
  const reportedCount = issues.filter(i => i.status === 'Reported').length;

  const resolutionRate = totalTickets > 0 ? Math.round((resolvedCount / totalTickets) * 100) : 0;
  
  const totalCost = issues.reduce((acc, curr) => acc + (curr.costEstimate || 0), 0);
  const totalUpvotes = issues.reduce((acc, curr) => acc + curr.upvotes, 0);

  // Group metrics by categories
  const categories: string[] = ['Infrastructure', 'Roads & Pavement', 'Water & Sanitation', 'Power & Light', 'Environment', 'Other'];
  const categoryCounts = categories.reduce<Record<string, number>>((acc, cat) => {
    acc[cat] = issues.filter(i => i.category === cat).length;
    return acc;
  }, {});

  // Find max count for bar chart scaling
  const maxCatCount = Math.max(...Object.values(categoryCounts), 1);

  return (
    <div id="civic-analytics-dashboard-panel" className="bg-white border border-slate-200/80 rounded-2xl p-6 text-left space-y-6 shadow-md font-sans">
      
      {/* Title block */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h3 className="font-semibold text-slate-800 text-sm tracking-wide uppercase flex items-center gap-2 font-display">
            <BarChart3 className="w-5 h-5 text-indigo-500" />
            Civicville Municipal Operations Intel
          </h3>
          <p className="text-[11px] text-slate-400 font-medium">Real-time live municipal diagnostic metrics and AI telemetry</p>
        </div>
        <span className="flex items-center gap-1.5 text-[9px] text-emerald-700 bg-emerald-50 p-1 px-2 border border-emerald-200/60 rounded font-mono font-bold uppercase tracking-wider">
          <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping" />
          Synchronized
        </span>
      </div>

      {/* Numerical Bento Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1 */}
        <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-200/60 flex items-center gap-3 shadow-sm min-w-0">
          <div className="p-2.5 bg-amber-50 text-amber-700 border border-amber-100 rounded-lg shrink-0">
            <Activity className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block truncate">Active Tickets</span>
            <span className="text-sm sm:text-base xl:text-xl font-bold text-slate-800 block mt-0.5 truncate">{totalTickets}</span>
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-200/60 flex items-center gap-3 shadow-sm min-w-0">
          <div className="p-2.5 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-lg shrink-0">
            <CheckCircle className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block truncate">Resolved Status</span>
            <span className="text-sm sm:text-base xl:text-xl font-bold text-slate-800 block mt-0.5 truncate">{resolutionRate}% <span className="text-[10px] text-slate-400">rate</span></span>
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-200/60 flex items-center gap-3 shadow-sm min-w-0">
          <div className="p-2.5 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-lg shrink-0">
            <DollarSign className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block truncate">Budget Allocated</span>
            <span className="text-sm sm:text-base xl:text-xl font-bold text-slate-800 block mt-0.5 truncate" title={`$${totalCost.toLocaleString()}`}>${totalCost.toLocaleString()}</span>
          </div>
        </div>

        {/* Metric 4 */}
        <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-200/60 flex items-center gap-3 shadow-sm min-w-0">
          <div className="p-2.5 bg-pink-50 text-pink-700 border border-pink-100 rounded-lg shrink-0">
            <Vote className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block truncate">Citizen Upvotes</span>
            <span className="text-sm sm:text-base xl:text-xl font-bold text-slate-800 block mt-0.5 truncate" title={`${totalUpvotes} logs`}>{totalUpvotes} logs</span>
          </div>
        </div>
      </div>

      {/* Charts Layout (Bespoke SVGs for robust performance) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Category breakdown bar chart */}
        <div className="p-4 bg-slate-50/50 border border-slate-200/60 rounded-xl space-y-4">
          <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-wide flex items-center gap-1.5 font-display">
            <PieChart className="w-3.5 h-3.5 text-indigo-500" />
            Category Incident Frequency
          </h4>

          <div className="space-y-3 text-xs">
            {categories.map((cat) => {
              const count = categoryCounts[cat] || 0;
              const percent = maxCatCount > 0 ? (count / maxCatCount) * 100 : 0;
              return (
                <div key={cat} className="space-y-1 text-left">
                  <div className="flex justify-between items-center text-[10px] font-medium">
                    <span className="text-slate-700 font-semibold">{cat}</span>
                    <span className="text-indigo-600 font-bold">{count} tickets</span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div 
                      style={{ width: `${Math.max(4, percent)}%` }} 
                      className={`h-full rounded-full transition-all duration-500 ${
                        cat === 'Roads & Pavement' ? 'bg-amber-400' :
                        cat === 'Water & Sanitation' ? 'bg-blue-400' :
                        cat === 'Power & Light' ? 'bg-yellow-400' :
                        cat === 'Environment' ? 'bg-emerald-400' : 'bg-slate-400'
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Progress funnels breakdown */}
        <div className="p-4 bg-slate-50/50 border border-slate-200/60 rounded-xl space-y-4">
          <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-wide flex items-center gap-1.5 font-display">
            <TrendingUp className="w-3.5 h-3.5 text-indigo-500" />
            Operational Queue Status
          </h4>

          <div className="space-y-4 text-xs">
            {[
              { label: "Reported Intake", count: reportedCount, desc: "Awaiting field router sorting", color: "bg-orange-400" },
              { label: "Validating Citizen Sign-Off", count: validationCount, desc: "Awaiting resident validation upvotes", color: "bg-amber-400" },
              { label: "Dispatched Crews & Engineers", count: dispatchCount, desc: "Active transit to incident locus", color: "bg-indigo-400" },
              { label: "Resolution Archives", count: resolvedCount, desc: "Successfully patched and verified", color: "bg-emerald-400" }
            ].map((st, i) => (
              <div key={i} className="flex items-center justify-between gap-4">
                <div className="text-left space-y-0.5">
                  <p className="font-semibold text-slate-800 text-[11px] leading-tight">{st.label}</p>
                  <p className="text-[9px] text-slate-400 font-medium">{st.desc}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-bold text-slate-800">{st.count}</span>
                  <span className={`w-2.5 h-2.5 rounded-full ${st.color}`} />
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
}
