import React, { useState } from 'react';
import { CivicIssue, CivicStatus, UserRole } from '../types';
import { 
  X, ThumbsUp, DollarSign, Calendar, User, CheckCircle, 
  Loader2, MessageSquare, ChevronRight, Play, CheckCircle2,
  Activity, ShieldAlert, AlertTriangle, ArrowRight, ClipboardCheck, ArrowUpRight
} from 'lucide-react';

interface IssueDetailProps {
  issue: CivicIssue | null;
  onClose: () => void;
  onUpvote: (issueId: string) => void;
  onUpdateStatus: (issueId: string, status: CivicStatus, resolutionImageUrl?: string) => void;
  onPostComment: (issueId: string, text: string) => void;
  userRole: UserRole;
  onAssignDepartment?: (issueId: string, department: string) => void;
  onEscalate?: (issueId: string, summary: string) => void;
}

export default function IssueDetail({ 
  issue, 
  onClose, 
  onUpvote, 
  onUpdateStatus, 
  onPostComment,
  userRole,
  onAssignDepartment,
  onEscalate
}: IssueDetailProps) {
  const [commentText, setCommentText] = useState("");
  const [completedSteps, setCompletedSteps] = useState<Record<string, boolean>>({});
  const [customDept, setCustomDept] = useState(issue?.assignedDepartment || "");
  const [showEscalateInput, setShowEscalateInput] = useState(false);
  const [escalateSummaryText, setEscalateSummaryText] = useState("");

  if (!issue) return null;

  const handlePostComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    onPostComment(issue.id, commentText);
    setCommentText("");
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Resolved':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'In Progress':
        return 'bg-indigo-100 text-indigo-800 border-indigo-200';
      case 'Dispatched':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'Validating':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      default:
        return 'bg-orange-100 text-orange-800 border-orange-200';
    }
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'Critical':
        return 'bg-red-100 text-red-800 border border-red-200';
      case 'High':
        return 'bg-amber-100 text-amber-800 border border-amber-200';
      case 'Medium':
        return 'bg-yellow-100 text-yellow-800 border border-yellow-200';
      default:
        return 'bg-emerald-100 text-emerald-800 border border-emerald-200';
    }
  };

  const toggleStep = (stepIndex: number) => {
    const key = `${issue.id}-${stepIndex}`;
    setCompletedSteps(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const handleDeptChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    setCustomDept(value);
    if (onAssignDepartment) {
      onAssignDepartment(issue.id, value);
    }
  };

  const triggerEscalationSubmit = () => {
    if (!escalateSummaryText.trim()) return;
    if (onEscalate) {
      onEscalate(issue.id, escalateSummaryText.trim());
    }
    setShowEscalateInput(false);
    setEscalateSummaryText("");
  };

  const hasAuthorityOrAdmin = userRole === 'authority' || userRole === 'admin';

  return (
    <div id="civic-issue-detail-drawer" className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col h-full shadow-md text-left font-sans">
      {/* Drawer Header */}
      <div className="p-4 bg-slate-50 border-b border-slate-200/60 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className={`text-[10px] font-bold font-mono px-2.5 py-0.5 rounded-full border uppercase ${getStatusColor(issue.status)}`}>
            {issue.status}
          </span>
          <span className={`text-[10px] font-bold font-mono px-2.5 py-0.5 rounded-full border uppercase ${getSeverityBadge(issue.severity)}`}>
            {issue.severity}
          </span>
        </div>
        <button 
          onClick={onClose}
          className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Detail Core Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">

        {issue.imageUrl && (
          <div className="relative h-72 w-full bg-slate-100 rounded-xl overflow-hidden border border-slate-200 shadow-sm shrink-0">
            <img 
              src={issue.imageUrl} 
              alt={issue.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-white via-transparent to-transparent" />
            
            <div className="absolute bottom-3 left-3 right-3 text-left">
              <h3 className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider font-mono">
                {issue.category}
              </h3>
              <h2 className="text-sm font-bold text-slate-900 leading-tight mt-0.5 font-display">
                {issue.title}
              </h2>
            </div>
          </div>
        )}

        {/* Vance Sterling's Escalation Override Warning */}
        {issue.isEscalated && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl space-y-1.5">
            <div className="flex items-center gap-2 text-red-700">
              <ShieldAlert className="w-4 h-4 text-red-500" />
              <span className="text-xs font-bold uppercase tracking-wide">
                Emergency Priority Escalation
              </span>
            </div>
            <p className="text-[11px] font-mono text-red-900 leading-relaxed whitespace-pre-line bg-white/80 p-2.5 rounded-lg border border-red-100">
              {issue.escalationSummary || "Regulatory SLA has expired. Dispatchers ordered to perform immediate roadwork override."}
            </p>
          </div>
        )}

        {/* Dynamic Collaborative AI Telemetry Grid */}
        <div className="p-3 bg-slate-50/50 rounded-xl border border-slate-200/80 space-y-3.5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-wide flex items-center gap-1.5 font-display">
              <Activity className="w-3.5 h-3.5 text-indigo-500" />
              AI Agent Telemetry Feed
            </h4>
            {issue.assignedDepartment && (
              <span className="text-[9px] font-bold px-2 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-md">
                💼 {issue.assignedDepartment}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 text-left">
            {/* Priority Index column (Kenji Tanaka) */}
            <div className="space-y-1">
              <div className="flex justify-between items-center text-[10px]">
                <span className="text-slate-500 font-semibold">Priority Score</span>
                <span className={`font-bold ${
                  (issue.priorityScore || 0) > 75 ? 'text-red-600' : (issue.priorityScore || 0) > 45 ? 'text-amber-600' : 'text-emerald-600'
                }`}>
                  {issue.priorityScore || 0}/100
                </span>
              </div>
              <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                <div 
                  className={`h-full rounded-full transition-all duration-500 ${
                    (issue.priorityScore || 0) > 75 ? 'bg-red-500' : (issue.priorityScore || 0) > 45 ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${issue.priorityScore || 0}%` }}
                />
              </div>
              <p className="text-[8px] text-slate-400 leading-tight">
                Calculated by Kenji Tanaka (Priority Agent)
              </p>
            </div>

            {/* Confidence Rating column (Chloe Chen) */}
            <div className="space-y-1">
              <div className="flex justify-between items-center text-[10px]">
                <span className="text-slate-500 font-semibold">Verification Trust</span>
                <span className="text-indigo-600 font-bold">
                  {issue.confidenceRating || 70}%
                </span>
              </div>
              <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-indigo-500 rounded-full transition-all duration-500"
                  style={{ width: `${issue.confidenceRating || 70}%` }}
                />
              </div>
              <p className="text-[8px] text-slate-400 leading-tight">
                Calibrated by Chloe Chen (Community Liaison)
              </p>
            </div>
          </div>

          {/* Sofia Rodriguez's Deduplication Row */}
          {issue.duplicatesMerged && issue.duplicatesMerged.length > 0 && (
            <div className="p-2 bg-indigo-50/50 border border-indigo-100/60 rounded-lg flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5 text-left">
                <span className="text-[12px]">🔍</span>
                <span className="text-[9px] font-bold text-indigo-700">
                  Duplicates Consolidated
                </span>
              </div>
              <span className="text-[9px] font-semibold text-slate-700 px-1.5 py-0.5 bg-white rounded border border-slate-200">
                {issue.duplicatesMerged.length} overlap{issue.duplicatesMerged.length > 1 ? 's' : ''} pruned
              </span>
            </div>
          )}
        </div>

        {/* Description & Metadata rows */}
        <div className="space-y-3.5 text-left">
          <p className="text-xs text-slate-700 leading-relaxed font-normal">
            {issue.description}
          </p>
          
          <div className="grid grid-cols-2 gap-2 text-[11px] border-t border-b border-slate-100 py-3 text-slate-500">
            <div className="flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-indigo-500" />
              <span>By: {issue.reporterName}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-indigo-500" />
              <span>{new Date(issue.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' })}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <DollarSign className="w-3.5 h-3.5 text-indigo-500" />
              <span>Budget: ${issue.costEstimate?.toLocaleString() || "TBA"}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <ThumbsUp className="w-3.5 h-3.5 text-indigo-500" />
              <span>Upvotes: {issue.upvotes}</span>
            </div>
          </div>
        </div>

        {/* Before & After Comparison Panel */}
        {issue.resolutionImageUrl && (
          <div className="p-3 bg-emerald-50/40 rounded-xl border border-emerald-100 space-y-2">
            <h4 className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider font-display">
              Visual Audit Resolution Verification
            </h4>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <span className="text-[8px] font-bold uppercase tracking-wider text-slate-400 block">
                  Original Issue
                </span>
                <div className="h-24 rounded-lg overflow-hidden border border-slate-200">
                  <img 
                    src={issue.imageUrl} 
                    alt="Original" 
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <span className="text-[8px] font-bold uppercase tracking-wider text-emerald-600 block">
                  Completed Patch
                </span>
                <div className="h-24 rounded-lg overflow-hidden border border-emerald-200">
                  <img 
                    src={issue.resolutionImageUrl} 
                    alt="Resolved" 
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
              </div>
            </div>
            <p className="text-[9px] text-emerald-700/80 text-center leading-normal font-semibold">
              Validated automatically by Marcus Vance (Resolution Agent)
            </p>
          </div>
        )}

        {/* Marcus Vance's Quality Check panel (Exposed to Authority or Admin roles) */}
        {hasAuthorityOrAdmin && (issue.status === "In Progress" || issue.status === "Dispatched") && (
          <div className="p-3 bg-emerald-50/40 border border-emerald-100 rounded-xl space-y-2.5">
            <div className="flex items-center gap-1.5">
              <ClipboardCheck className="w-4 h-4 text-emerald-600" />
              <h4 className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider font-display">
                Marcus Vance's Field Inspection
              </h4>
            </div>
            <p className="text-[11px] text-slate-600 leading-normal">
              To trigger the Resolution Validation Agent, submit a completed repair photo. Marcus Vance will analyze compaction, safety parameters, and alignments.
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => {
                  const perfectFix = "https://images.unsplash.com/photo-1590486803833-1c5dc8ddd4c8?auto=format&fit=crop&w=600&q=80";
                  onUpdateStatus(issue.id, "Resolved", perfectFix);
                }}
                className="text-[10px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white py-2 px-2.5 rounded-lg transition-colors flex items-center justify-center gap-1 cursor-pointer shadow-sm shadow-emerald-100"
              >
                <span>Submit Perfect Patch</span>
              </button>
              <button
                onClick={() => {
                  const badFix = "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=600&q=80";
                  onUpdateStatus(issue.id, "Resolved", badFix);
                }}
                className="text-[10px] font-bold bg-red-50 text-red-700 hover:bg-red-100 border border-red-200 py-2 px-2.5 rounded-lg transition-colors flex items-center justify-center gap-1 cursor-pointer"
              >
                <span>Submit Failing Photo</span>
              </button>
            </div>
          </div>
        )}

        {/* Role-Based Controls: Dropdown for Assigning Department (Exposed to Authority or Admin roles) */}
        {hasAuthorityOrAdmin && (
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-[10px] font-bold text-slate-700 uppercase tracking-wider font-display">
                Assign Department / Division
              </h4>
              <span className="text-[9px] bg-indigo-50 text-indigo-700 font-bold px-1.5 py-0.2 rounded border border-indigo-150 font-mono">
                RBAC
              </span>
            </div>
            <select
              value={customDept || ""}
              onChange={handleDeptChange}
              className="w-full text-xs px-2.5 py-2 bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500 transition"
            >
              <option value="">-- Choose Division --</option>
              <option value="Roads & Bridge Command">Roads & Bridge Command</option>
              <option value="Sanitation & Public Cleansing">Sanitation & Public Cleansing</option>
              <option value="Water Utilities Division">Water Utilities Division</option>
              <option value="Municipal Energy Board">Municipal Energy Board</option>
              <option value="Civil Safety Rangers">Civil Safety Rangers</option>
            </select>
          </div>
        )}

        {/* Role-Based Controls: Escalation Manager (Exposed to Authority or Admin roles) */}
        {hasAuthorityOrAdmin && (
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-[10px] font-bold text-slate-700 uppercase tracking-wider font-display">
                Emergency Priority Overrides
              </h4>
              <span className="text-[9px] bg-red-50 text-red-700 font-bold px-1.5 py-0.2 rounded border border-red-150 font-mono">
                SLA Flag
              </span>
            </div>
            
            {!issue.isEscalated ? (
              <div>
                {!showEscalateInput ? (
                  <button
                    onClick={() => setShowEscalateInput(true)}
                    className="w-full py-1.5 px-3 bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Escalate Priority Manually
                  </button>
                ) : (
                  <div className="space-y-2">
                    <input 
                      type="text"
                      value={escalateSummaryText}
                      onChange={(e) => setEscalateSummaryText(e.target.value)}
                      placeholder="e.g. Broken main leaks water directly onto electric boxes"
                      className="w-full text-xs px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 transition"
                    />
                    <div className="flex gap-1.5">
                      <button
                        onClick={triggerEscalationSubmit}
                        className="flex-1 py-1.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg text-[10px] cursor-pointer"
                      >
                        Confirm Escalation
                      </button>
                      <button
                        onClick={() => setShowEscalateInput(false)}
                        className="py-1.5 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-lg text-[10px] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-red-600 font-semibold flex items-center gap-1 justify-center bg-red-50 p-1.5 rounded-lg border border-red-100">
                <ShieldAlert className="w-4 h-4 text-red-500" />
                This ticket is flagged as high-priority critical.
              </p>
            )}
          </div>
        )}

        {/* Action Controls for Authority Resolution Simulation */}
        {hasAuthorityOrAdmin && (
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2 text-left">
            <h4 className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider font-display">
              Municipal Work-Order Operations
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: 'Verify Intake', val: 'Validating' as const },
                { label: 'Dispatch', val: 'Dispatched' as const },
                { label: 'Commence Repair', val: 'In Progress' as const },
                { label: 'Approve Resolution', val: 'Resolved' as const }
              ].map((btn) => (
                <button
                  key={btn.val}
                  onClick={() => onUpdateStatus(issue.id, btn.val)}
                  className={`flex-1 text-[10px] px-2.5 py-1.5 font-bold rounded-lg transition-all cursor-pointer ${
                    issue.status === btn.val
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-white text-slate-700 border border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* AI Forensic Analysis Panel */}
        {issue.aiAnalysis && (
          <div className="p-4 bg-indigo-50/30 border border-indigo-100/80 rounded-xl space-y-2 text-xs">
            <h4 className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider flex items-center gap-1.5 font-display">
              <CheckCircle className="w-3.5 h-3.5 text-indigo-500" />
              Gemini AI Forensic Diagnostics
            </h4>
            <div id={`issue-forensic-ai-container-${issue.id}`} className="text-slate-700 space-y-2 text-[11px] leading-relaxed prose max-w-none text-left">
              {issue.aiAnalysis.split("\n\n").map((chunk, index) => {
                if (chunk.startsWith("###")) {
                  return (
                    <h5 key={index} className="text-[12px] font-bold text-slate-800 mt-1 border-b border-indigo-100 pb-1 uppercase tracking-wide">
                      {chunk.replace("###", "").trim()}
                    </h5>
                  );
                }
                if (chunk.startsWith("**") && chunk.includes(":**")) {
                  const parts = chunk.split(":**");
                  return (
                    <p key={index} className="pl-1">
                      <strong className="text-indigo-700 font-semibold">{parts[0].replace(/\*\*/g, "").trim()}:</strong>
                      {parts[1]}
                    </p>
                  );
                }
                return <p key={index}>{chunk}</p>;
              })}
            </div>
          </div>
        )}

        {/* Checked Field Action Plan */}
        {issue.actionPlan && issue.actionPlan.length > 0 && (
          <div className="space-y-2.5 text-left">
            <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-wide font-display">
              Engineers Technical Action Plan
            </h4>
            <div className="space-y-1.5">
              {issue.actionPlan.map((step, idx) => {
                const key = `${issue.id}-${idx}`;
                const isDone = completedSteps[key] || issue.status === 'Resolved';
                
                return (
                  <button
                    key={idx}
                    onClick={() => toggleStep(idx)}
                    className="w-full p-2.5 bg-slate-50/50 hover:bg-slate-100/80 border border-slate-200/80 rounded-xl flex items-start gap-2.5 text-left transition text-xs font-sans group cursor-pointer"
                  >
                    <div className="mt-0.5 shrink-0">
                      {isDone ? (
                        <CheckCircle2 className="w-4.5 h-4.5 text-emerald-500 fill-emerald-50" />
                      ) : (
                        <div className="w-4.5 h-4.5 rounded-full border border-slate-300 group-hover:border-indigo-500 bg-white" />
                      )}
                    </div>
                    <span className={isDone ? "text-slate-400 line-through" : "text-slate-700 font-medium"}>
                      {step}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Citizen & Authority Live Conversation Feed */}
        <div id="civic-convo-container" className="space-y-3 pt-3 border-t border-slate-100 text-left">
          <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5 text-slate-400" />
            Citizen-Authority Communications ({issue.conversations.length})
          </h4>

          <div id="civic-convo-scroller" className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
            {issue.conversations.map((msg) => (
              <div 
                key={msg.id} 
                className={`p-2.5 rounded-xl text-xs max-w-[90%] text-left ${
                  msg.role === 'Citizen'
                    ? 'bg-slate-50 text-slate-700 ml-0 border border-slate-200/60'
                    : msg.role === 'Engineer'
                    ? 'bg-indigo-50/60 text-slate-800 border border-indigo-100 mr-0 ml-auto'
                    : 'bg-emerald-50/50 text-slate-800 border border-emerald-100 mr-0 ml-auto'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5 border-b border-slate-100 pb-1 mb-1 font-sans">
                  <span className="font-bold text-slate-800 text-[11px]">
                    {msg.sender} {msg.role !== 'Citizen' && `(${msg.role})`}
                  </span>
                  <span className="text-[9px] text-slate-400">
                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <p className="leading-relaxed text-slate-600 font-medium">{msg.text}</p>
              </div>
            ))}
          </div>

          <form onSubmit={handlePostComment} className="flex gap-2 pt-1">
            <input 
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Post civic feedback or ask engineers..."
              className="flex-1 text-xs px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 transition"
            />
            <button 
              type="submit"
              className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition shadow-sm cursor-pointer"
            >
              Post
            </button>
          </form>
        </div>

      </div>

      {/* Bottom upvote and validation panels */}
      <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3">
        <button
          onClick={() => onUpvote(issue.id)}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 px-4 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700 transition active:scale-95 shadow-sm cursor-pointer"
        >
          <ThumbsUp className="w-4 h-4 text-pink-500" />
          Verify and Upvote (+{issue.upvotes})
        </button>
      </div>
    </div>
  );
}
