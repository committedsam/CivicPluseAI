import React, { useState, useRef, useEffect } from 'react';
import { CivicIssue, AgentLogItem, Agent, UserRole } from '../types';
import { Terminal, Shield, Users, RefreshCw, AlertCircle, Sparkles } from 'lucide-react';

interface AgentFeedProps {
  issues: CivicIssue[];
  onTriggerAgentSim: (issueId: string, message: string) => void;
  selectedIssueId: string | null;
  userRole: UserRole;
}

export const AGENTS: Agent[] = [
  {
    id: "agent-router",
    name: "Amira Al-Jamil",
    role: "Municipal Router (AI Agent)",
    avatar: "🤖",
    description: "Analyzes citizen complaints, performs categorizations, estimates public impact, and assigns tickets to divisions."
  },
  {
    id: "agent-duplicates",
    name: "Sofia Rodriguez",
    role: "Duplicate Detection Agent",
    avatar: "🔍",
    description: "Monitors spatial overlapping coordinates to deduplicate, automatically merges identical issues, and boosts community upvotes."
  },
  {
    id: "agent-priority",
    name: "Kenji Tanaka",
    role: "Priority Agent",
    avatar: "📈",
    description: "Recalculates incident priority indexes dynamically using community confirms, severity levels, aging, and cost constraints."
  },
  {
    id: "agent-liaison",
    name: "Chloe Chen",
    role: "Community Liaison Agent",
    avatar: "🎒",
    description: "Notifies nearby residents, triggers crowd feedback requests when confidence scores are low, and raises community trust metrics."
  },
  {
    id: "agent-escalation",
    name: "Vance Sterling",
    role: "Escalation Auditor Agent",
    avatar: "🚨",
    description: "Audits high severity pending reports, raises critical alert states automatically, and builds structured reports for town hall review."
  },
  {
    id: "agent-validator",
    name: "Marcus Vance",
    role: "Resolution Validation Agent",
    avatar: "👷",
    description: "Runs engineering checks on completed fixes, compares before/after photos using vision inspection, and reopens incomplete repairs."
  }
];

export default function AgentFeed({ issues, onTriggerAgentSim, selectedIssueId, userRole }: AgentFeedProps) {
  const [activeTab, setActiveTab] = useState<'stream' | 'profiles'>('stream');
  const scrollRef = useRef<HTMLDivElement>(null);

  // Pool all logs together across all issues to make a coherent "General Municipal Dispatch Feed"
  const allLogsWithRef = issues.flatMap(issue => 
    issue.agentLogs.map(log => ({
      ...log,
      issueTitle: issue.title,
      issueId: issue.id
    }))
  ).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const selectedIssue = issues.find(i => i.id === selectedIssueId);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0; // standard newest first scroll or top tracking
    }
  }, [allLogsWithRef.length]);

  return (
    <div id="civic-agent-feed-panel" className="flex flex-col bg-white border border-slate-200 rounded-2xl overflow-hidden h-full shadow-md font-sans">
      {/* Header Container */}
      <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-indigo-50 border border-indigo-100 rounded-lg text-indigo-600">
            <Terminal className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-800 text-sm tracking-wide font-display">AI Autopilot Agent Loop</h3>
            <p className="text-[11px] text-slate-500 font-medium">
              {userRole === 'citizen' ? 'Citizen Interactive Assistant Active' : '6 Collaborative Agents Online'}
            </p>
          </div>
        </div>

        {/* Tab Controllers */}
        <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200">
          <button
            onClick={() => setActiveTab('stream')}
            className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-all ${
              activeTab === 'stream' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            System Logs
          </button>
          <button
            onClick={() => setActiveTab('profiles')}
            className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-all ${
              activeTab === 'profiles' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Agent Bios
          </button>
        </div>
      </div>

      {activeTab === 'profiles' ? (
        /* Agent Bios Grid Layout */
        <div className="p-4 flex-1 overflow-y-auto space-y-4">
          {AGENTS.map(agent => (
            <div key={agent.id} className="p-3.5 bg-slate-50/50 rounded-xl border border-slate-200/80 flex gap-3 hover:border-slate-300 transition">
              <span className="text-3xl bg-white w-12 h-12 rounded-lg flex items-center justify-center border border-slate-200 shrink-0">
                {agent.avatar}
              </span>
              <div className="text-left">
                <h4 className="text-xs font-bold text-slate-800">{agent.name}</h4>
                <p className="text-[10px] text-indigo-600 uppercase font-bold tracking-wider mt-0.5">{agent.role}</p>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{agent.description}</p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Agent stream */
        <div className="flex-1 flex flex-col min-h-0">
          <div 
            ref={scrollRef}
            className="p-4 overflow-y-auto space-y-3.5 flex-1 min-h-[100px]"
          >
            {allLogsWithRef.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center py-12 text-slate-400">
                <AlertCircle className="w-8 h-8 text-slate-300 mb-2" />
                <p className="text-xs">No active engine operations logged.</p>
              </div>
            ) : (
              allLogsWithRef.map((log) => {
                const isSelectedIssueLog = selectedIssueId === log.issueId;
                
                return (
                  <div 
                    key={log.id} 
                    className={`p-3 rounded-xl border transition duration-200 text-left ${
                      isSelectedIssueLog 
                        ? 'bg-indigo-50/40 border-indigo-200 shadow-sm' 
                        : 'bg-slate-50/30 border-slate-100 opacity-85'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">
                          {log.agentName.includes("Amira") ? "🤖" : 
                           log.agentName.includes("Sofia") ? "🔍" :
                           log.agentName.includes("Kenji") ? "📈" :
                           log.agentName.includes("Chloe") ? "🎒" :
                           log.agentName.includes("Vance") ? "🚨" :
                           log.agentName.includes("Marcus") ? "👷" : "💼"}
                        </span>
                        <div>
                          <span className="text-xs font-bold text-slate-800 block">
                            {log.agentName}
                          </span>
                          <span className="text-[9px] text-indigo-600 uppercase font-bold tracking-wider">
                            {log.agentRole}
                          </span>
                        </div>
                      </div>
                      <span className="text-[10px] text-slate-400">
                        {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    <p className="text-xs text-slate-700 mt-2 font-mono leading-relaxed bg-[#f8fafc] p-2 rounded border border-slate-100">
                      &gt;_ {log.message}
                    </p>

                    <div className="flex items-center justify-between gap-1.5 mt-2.5 text-[10px] font-mono">
                      <span className="text-slate-400 truncate max-w-[200px]">
                        Ref: {log.issueTitle}
                      </span>
                      {isSelectedIssueLog && (
                        <span className="text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider text-[8px]">
                          Selected Issue
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
