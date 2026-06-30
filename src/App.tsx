import React, { useState, useEffect } from 'react';
import { CivicIssue, CivicStatus, CivicCategory, CivicSeverity, UserRole, UserProfile } from './types';
import MapWidget from './components/MapWidget';
import AgentFeed from './components/AgentFeed';
import IssueDetail from './components/IssueDetail';
import ReportIssueForm from './components/ReportIssueForm';
import AnalyticsDashboard from './components/AnalyticsDashboard';
import AuthScreen from './components/AuthScreen';
import UserProfileView from './components/UserProfileView';
import GoogleDocsSubmission from './components/GoogleDocsSubmission';
import { 
  Plus, Sparkles, Shield, RefreshCw, Layers, AlertCircle, Info, Flame, Star, ThumbsUp, Users, Award, ShieldAlert, CheckCircle2, UserCheck, ShieldCheck, Database, LogOut, ChevronDown, User as UserIcon, FileText
} from 'lucide-react';
import { 
  initUserDatabase, getSessionUser, setSessionUser, getUsers, saveUsers, getSystemAuditLogs, addSystemAuditLog, SystemAuditLog, setupFirebaseSync
} from './utils/userAuth';

export default function App() {
  const [issues, setIssues] = useState<CivicIssue[]>([]);
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>("civic-pothole-5th"); // Pre-select standard issue
  const [isReporting, setIsReporting] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  
  // Active authenticated session state
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [showProfileView, setShowProfileView] = useState(false);
  const [viewedUser, setViewedUser] = useState<UserProfile | null>(null);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [showSubmissionPortal, setShowSubmissionPortal] = useState(false);
  
  // Personal citizen reports filter
  const [filterMode, setFilterMode] = useState<'all' | 'personal'>('all');

  // System Audit Logs & Users List
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [systemAuditLogs, setSystemAuditLogs] = useState<SystemAuditLog[]>([]);
  const [selectedUserFilter, setSelectedUserFilter] = useState<'all' | 'citizen' | 'authority'>('all');

  // Load session user and database on start
  useEffect(() => {
    initUserDatabase();
    const session = getSessionUser();
    if (session) {
      setCurrentUser(session);
    }
    setUsersList(getUsers());
    setSystemAuditLogs(getSystemAuditLogs());

    // Setup real-time Firestore sync
    const unsubscribe = setupFirebaseSync(() => {
      setUsersList(getUsers());
      setSystemAuditLogs(getSystemAuditLogs());
      
      const freshSession = getSessionUser();
      if (freshSession) {
        setCurrentUser(prev => {
          if (!prev) return null;
          if (JSON.stringify(prev) !== JSON.stringify(freshSession)) {
            return freshSession;
          }
          return prev;
        });
      }
    });

    return () => {
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (currentUser) {
      setUsersList(getUsers());
      setSystemAuditLogs(getSystemAuditLogs());
    }
  }, [currentUser]);

  const handleUpdateCurrentUserState = (updater: (prev: UserProfile) => UserProfile) => {
    setCurrentUser(prev => {
      if (!prev) return null;
      const updated = updater(prev);
      const allUsers = getUsers();
      const newUsers = allUsers.map(u => u.uid === updated.uid ? { ...u, ...updated } : u);
      saveUsers(newUsers);
      setUsersList(newUsers);
      setSessionUser(updated);
      return updated;
    });
  };

  // Reporting state vars
  const [isPickingLocation, setIsPickingLocation] = useState(false);
  const [reportedLat, setReportedLat] = useState<number | undefined>(undefined);
  const [reportedLng, setReportedLng] = useState<number | undefined>(undefined);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'info' } | null>(null);

  // Load issues on start
  const fetchIssues = async (silently = false) => {
    if (!silently) setIsSyncing(true);
    try {
      const response = await fetch("/api/issues");
      if (response.ok) {
        const data = await response.json();
        setIssues(data);
      }
    } catch (e) {
      console.error("Failed to fetch community issues:", e);
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    fetchIssues();
    // Auto-polling municipal ticks quietly every 10 seconds to show dynamic state simulation/intelligence
    const interval = setInterval(() => {
      fetchIssues(true);
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  const triggerNotification = (message: string, type: 'success' | 'info' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => {
      setNotification(null);
    }, 4500);
  };

  const logSystemAction = (action: string, operator: string, role: string) => {
    addSystemAuditLog(action, operator, role);
    setSystemAuditLogs(getSystemAuditLogs());
  };

  const handleUpvote = async (issueId: string) => {
    try {
      const res = await fetch(`/api/issues/${issueId}/upvote`, { method: "POST" });
      if (res.ok) {
        triggerNotification(`Upvote recorded! Thanks for verifying, ${currentUser.name}.`, "success");
        // Award points if citizen upvotes
        if (currentUser.role === 'citizen') {
          handleUpdateCurrentUserState(prev => ({
            ...prev,
            points: prev.points + 10
          }));
        }
        logSystemAction(`Upvoted ticket ID: ${issueId}`, currentUser.name, currentUser.role);
        fetchIssues(true);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateStatus = async (issueId: string, status: CivicStatus, resolutionImageUrl?: string) => {
    try {
      const res = await fetch(`/api/issues/${issueId}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, resolutionImageUrl })
      });
      if (res.ok) {
        triggerNotification(`Incident transitioned status to: ${status}`, "info");
        logSystemAction(`Updated ticket status to: ${status}`, currentUser.name, currentUser.role);
        
        // Award resolution points to original citizen reporter if status is resolved
        if (status === 'Resolved') {
          const originalIssue = issues.find(i => i.id === issueId);
          if (originalIssue) {
            const reporterName = originalIssue.reporterName;
            const allUsers = getUsers();
            const reporterUser = allUsers.find(u => u.name === reporterName && u.role === 'citizen');
            if (reporterUser) {
              reporterUser.points += 30;
              if (reporterUser.points >= 500 && !reporterUser.badges.some(b => b.id === 'master_guardian')) {
                reporterUser.badges.push({
                  id: 'master_guardian',
                  name: 'Master Guardian',
                  icon: '🏆',
                  description: 'Exceeded 500 total points in the community network!'
                });
              }
              saveUsers(allUsers);
              setUsersList(allUsers);
              if (currentUser && currentUser.uid === reporterUser.uid) {
                setCurrentUser(reporterUser);
                setSessionUser(reporterUser);
              }
            }
          }

          // Automatically switch selected ticket to another unresolved report
          const otherUnresolved = issues.find(i => i.id !== issueId && i.status !== 'Resolved');
          if (otherUnresolved) {
            setSelectedIssueId(otherUnresolved.id);
          } else {
            const anyOther = issues.find(i => i.id !== issueId);
            if (anyOther) {
              setSelectedIssueId(anyOther.id);
            } else {
              setSelectedIssueId(null);
            }
          }
        }

        fetchIssues(true);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handlePostComment = async (issueId: string, text: string) => {
    try {
      const res = await fetch(`/api/issues/${issueId}/conversation`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          text, 
          sender: currentUser.name, 
          role: currentUser.role === 'citizen' ? 'Citizen' : 'Dispatcher' 
        })
      });
      if (res.ok) {
        logSystemAction(`Added comment to ticket ID: ${issueId}`, currentUser.name, currentUser.role);
        fetchIssues(true);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAssignDepartment = async (issueId: string, department: string) => {
    try {
      const res = await fetch(`/api/issues/${issueId}/department`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ department })
      });
      if (res.ok) {
        triggerNotification(`Assigned ticket ID: ${issueId} to ${department}`, "success");
        logSystemAction(`Assigned division ${department} to ticket ID: ${issueId}`, currentUser.name, currentUser.role);
        fetchIssues(true);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleEscalate = async (issueId: string, summary: string) => {
    try {
      const res = await fetch(`/api/issues/${issueId}/escalate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ summary })
      });
      if (res.ok) {
        triggerNotification("CRITICAL: Ticket has been escalated manually to emergency status!", "info");
        logSystemAction(`Escalated ticket priority ID: ${issueId}. Reason: ${summary}`, currentUser.name, currentUser.role);
        fetchIssues(true);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleTriggerAgentSim = async (issueId: string, message: string) => {
    try {
      // Fast fake local logging insertion to make the UI ultra snappy
      setIssues(prevIssues => prevIssues.map(issue => {
        if (issue.id === issueId) {
          return {
            ...issue,
            conversations: [
              ...issue.conversations,
              {
                id: `loading-msg-${Date.now()}`,
                sender: currentUser.name,
                role: currentUser.role === 'citizen' ? "Citizen" as const : "Dispatcher" as const,
                text: message,
                timestamp: new Date().toISOString()
              }
            ]
          };
        }
        return issue;
      }));

      const res = await fetch(`/api/issues/${issueId}/agent-act`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message })
      });
      if (res.ok) {
        triggerNotification("Agent Brain processed instructions, dispatching details.");
        logSystemAction(`Instructed AI agents for ticket ID: ${issueId}`, currentUser.name, currentUser.role);
        fetchIssues(true);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleGenerateMockReport = async () => {
    setIsSyncing(true);
    try {
      const res = await fetch("/api/generate-mock-issue", { method: "POST" });
      if (res.ok) {
        const item = await res.json();
        setSelectedIssueId(item.id);
        setIsReporting(false);
        triggerNotification("Simulated Resident Complaint created with Gemini analysis!", "success");
        logSystemAction(`Triggered mock AI issue generation: "${item.title}"`, "System Engine", "system");
        await fetchIssues(false);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleReportSubmit = async (formData: {
    title: string;
    description: string;
    category: CivicCategory;
    severity: CivicSeverity;
    latitude: number;
    longitude: number;
    imageUrl: string;
    reporterName: string;
  }) => {
    setIsSyncing(true);
    try {
      // Override reporterName with active demo user for consistent presentation
      const enrichedData = {
        ...formData,
        reporterName: currentUser.name
      };

      const res = await fetch("/api/issues", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(enrichedData)
      });
      
      if (res.ok) {
        const newItem = await res.json();
        setSelectedIssueId(newItem.id);
        setIsReporting(false);
        triggerNotification(`Report filed successfully! Thanks for being an active guardian, ${currentUser.name}!`, "success");
        
        // Award points to citizen for submitting issues
        if (currentUser.role === 'citizen') {
          handleUpdateCurrentUserState(prev => ({
            ...prev,
            points: prev.points + 50,
            reportedCount: (prev.reportedCount || 0) + 1
          }));
        }
        logSystemAction(`Filed new issue report: "${newItem.title}"`, currentUser.name, currentUser.role);
        await fetchIssues(false);
      } else {
        triggerNotification("Backend error submitting report", "info");
      }
    } catch (error) {
      console.error(error);
      triggerNotification("Submission connection error", "info");
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSetLocation = (lat: number, lng: number) => {
    setReportedLat(lat);
    setReportedLng(lng);
    setIsPickingLocation(false);
    triggerNotification(`Set pin at: ${lat.toFixed(4)}, ${lng.toFixed(4)}`, "success");
  };

  if (!currentUser) {
    return <AuthScreen onLoginSuccess={() => setCurrentUser(getSessionUser())} />;
  }

  if (showProfileView) {
    return (
      <UserProfileView
        currentUser={currentUser}
        viewedUser={viewedUser}
        issues={issues}
        usersList={usersList}
        onClose={() => {
          setShowProfileView(false);
          setViewedUser(null);
          setUsersList(getUsers());
          setSystemAuditLogs(getSystemAuditLogs());
        }}
        onSelectIssue={(issue) => {
          setSelectedIssueId(issue.id);
          setShowProfileView(false);
          setViewedUser(null);
          setUsersList(getUsers());
          setSystemAuditLogs(getSystemAuditLogs());
        }}
        onRefreshData={fetchIssues}
        onAddAuditLog={(action, operator, role) => logSystemAction(action, operator, role)}
        onTriggerNotification={triggerNotification}
        onUpdateCurrentUser={handleUpdateCurrentUserState}
      />
    );
  }

  // Filter issues based on role and selected view mode
  const filteredIssues = issues.filter(issue => {
    if (currentUser.role === 'citizen' && filterMode === 'personal') {
      // Personal reports submitted by current user (matched by name or custom static mock)
      return issue.reporterName === currentUser.name || issue.id === "civic-pothole-5th";
    }
    return true; // default all
  });

  const selectedIssue = filteredIssues.find(i => i.id === selectedIssueId) || (filteredIssues.length > 0 ? filteredIssues[0] : null);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans transition-all duration-300 antialiased selection:bg-indigo-100 selection:text-indigo-900">
      
      {/* Decorative top ambient bar */}
      <div className="h-1.5 w-full bg-gradient-to-r from-amber-200 via-indigo-300 to-emerald-200" />

      {/* Main App Header */}
      <header className="border-b border-slate-200/60 bg-white/95 backdrop-blur-md sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
          
          {/* Logo & Platform Info */}
          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 p-2 rounded-xl text-white shadow-md shadow-indigo-100">
              <Layers className="w-5 h-5" />
            </div>
            <div className="text-left">
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-slate-800 font-display">
                  CivicPulse <span className="text-indigo-600 font-extrabold text-xs tracking-widest uppercase font-mono">AI</span>
                </h1>
                <span className="text-[10px] bg-slate-100 text-indigo-700 font-bold px-1.5 py-0.2 rounded font-mono">v1.2</span>
              </div>
              <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider font-mono">Municipal Works Dispatch & Public Trust Portal</p>
            </div>
          </div>

          {/* Unified Controls */}
          <div className="flex items-center gap-2">
            
            {/* Citizen Onboarding Profile Card (Conditional render) */}
            {currentUser.role === 'citizen' && (
              <div className="hidden md:flex items-center gap-2 bg-slate-50 border border-slate-200/80 p-1 px-3 rounded-xl text-xs mr-2">
                <Award className="w-4 h-4 text-amber-500 shrink-0" />
                <div className="text-left leading-tight">
                  <p className="font-bold text-slate-700">{currentUser.points} pts</p>
                  <p className="text-[8px] text-slate-400 font-bold uppercase tracking-wider">Active Guardian</p>
                </div>
                <div className="flex items-center gap-0.5 ml-2">
                  {currentUser.badges.slice(0, 2).map(b => (
                    <span key={b.id} title={b.name + ": " + b.description} className="cursor-help text-sm">
                      {b.icon}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Authority / Admin Simulation Controls (Generate Issue) */}
            {currentUser.role === 'admin' && (
              <button
                onClick={handleGenerateMockReport}
                disabled={isSyncing}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-indigo-700 transition cursor-pointer"
                title="Leverage Gemini API to formulate a simulated citizen incident with high-quality plans"
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-500 animate-pulse" />
                Auto-generate AI complaint
              </button>
            )}

            {/* Project Submission Brief Button */}
            <button
              onClick={() => {
                setShowSubmissionPortal(!showSubmissionPortal);
                setIsReporting(false);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition cursor-pointer ${
                showSubmissionPortal
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-700 shadow-inner'
                  : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
              }`}
              title="View & Submit Hackathon Project Brief to Google Docs"
            >
              <FileText className="w-3.5 h-3.5 text-indigo-500" />
              Submission Hub
            </button>

            {/* Citizen or Admin Ability to Report Issue */}
            {(currentUser.role === 'citizen' || currentUser.role === 'admin') && (
              <button
                onClick={() => {
                  setIsReporting(true);
                  setIsPickingLocation(true); // default guide picker on report switch
                  setShowSubmissionPortal(false);
                }}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-xs font-bold text-white shadow-sm shadow-indigo-100 transition active:scale-95 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Report Issue
              </button>
            )}

            <button
              onClick={() => fetchIssues()}
              className={`p-2 rounded-lg bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-500 transition cursor-pointer ${
                isSyncing ? 'animate-spin text-indigo-600' : ''
              }`}
            >
              <RefreshCw className="w-4 h-4" />
            </button>

            {/* Interactive User Profile Dropdown Button */}
            <div className="relative ml-1">
              <button
                onClick={() => setShowUserDropdown(!showUserDropdown)}
                className="flex items-center gap-2 p-1.5 px-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 transition text-xs font-semibold text-slate-700 cursor-pointer shadow-sm"
              >
                <div className="w-6 h-6 bg-indigo-600 text-white rounded-lg flex items-center justify-center text-xs font-bold">
                  {currentUser.role === 'citizen' ? '👤' : currentUser.role === 'authority' ? '👮' : '🛡️'}
                </div>
                <div className="text-left hidden sm:block">
                  <p className="font-bold text-slate-800 leading-none">{currentUser.name}</p>
                  <p className="text-[9px] text-slate-400 mt-0.5 leading-none font-mono uppercase tracking-wider">{currentUser.role}</p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </button>

              {showUserDropdown && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowUserDropdown(false)} />
                  <div className="absolute right-0 mt-2 w-48 bg-white border border-slate-200 rounded-xl shadow-lg z-50 overflow-hidden text-left py-1.5 animate-fade-in">
                    <div className="px-3.5 py-2 border-b border-slate-100">
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider font-mono">Logged in as</p>
                      <p className="text-xs font-bold text-slate-700 truncate mt-0.5">{currentUser.email}</p>
                    </div>
                    
                    <button
                      onClick={() => {
                        setViewedUser(null);
                        setShowProfileView(true);
                        setShowUserDropdown(false);
                      }}
                      className="w-full text-left px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2 font-semibold transition cursor-pointer"
                    >
                      <UserIcon className="w-4 h-4 text-slate-400" />
                      My Profile
                    </button>
                    
                    <button
                      onClick={() => {
                        setSessionUser(null);
                        setCurrentUser(null);
                        setShowUserDropdown(false);
                      }}
                      className="w-full text-left px-3.5 py-2 text-xs text-red-600 hover:bg-red-50 flex items-center gap-2 font-semibold transition cursor-pointer"
                    >
                      <LogOut className="w-4 h-4 text-red-400" />
                      Logout
                    </button>
                  </div>
                </>
              )}
            </div>

          </div>
        </div>
      </header>

      {/* Real-time Dynamic Notifications Toast system */}
      {notification && (
        <div className="fixed bottom-5 left-5 z-50 max-w-sm animate-bounce">
          <div className="bg-white border-2 border-indigo-100 text-slate-800 p-3.5 rounded-2xl shadow-lg flex items-start gap-2.5 backdrop-blur-md bg-opacity-95">
            <div className="p-1 px-1.5 rounded bg-indigo-50 text-indigo-600 text-[10px] font-bold uppercase tracking-wider mt-0.5 shrink-0">
              OK
            </div>
            <div className="text-left">
              <p className="text-xs font-medium leading-relaxed">{notification.message}</p>
            </div>
          </div>
        </div>
      )}

      {/* Google Docs/Workspace Hackathon Project Brief Submission Portal */}
      {showSubmissionPortal && (
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6">
          <GoogleDocsSubmission
            onAddAuditLog={(action, operator, role) => logSystemAction(action, operator, role)}
            onTriggerNotification={triggerNotification}
            currentUser={currentUser}
            onClose={() => setShowSubmissionPortal(false)}
          />
        </div>
      )}

      {/* Primary Workspace Layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0">
        
        {/* Left Side Col (Inspect/Report Form, Map, Analytics feeds) */}
        <div className="lg:col-span-7 flex flex-col gap-6 min-h-0">
          
          {/* Section 0: Inspector / Reporter Card View */}
          <div className="space-y-3 text-left">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold font-mono tracking-widest text-slate-400 uppercase flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
                {isReporting ? "Submit New Incident Report" : "Selected Incident Inspection"}
              </h2>
              <span className="text-[10px] text-indigo-600 font-bold uppercase tracking-wider animate-pulse">
                {isReporting ? "Define spot on map and submit" : "Click map pins or right list to inspect"}
              </span>
            </div>

            <div className="h-[460px] w-full flex flex-col">
              {isReporting ? (
                <ReportIssueForm
                  onClose={() => setIsReporting(false)}
                  onSubmit={handleReportSubmit}
                  reportedLat={reportedLat}
                  reportedLng={reportedLng}
                  onActivateMapPick={() => setIsPickingLocation(true)}
                  isPickingLocation={isPickingLocation}
                  onSetLocation={handleSetLocation}
                />
              ) : selectedIssue ? (
                <IssueDetail
                  issue={selectedIssue}
                  onClose={() => setSelectedIssueId(null)}
                  onUpvote={handleUpvote}
                  onUpdateStatus={handleUpdateStatus}
                  onPostComment={handlePostComment}
                  userRole={currentUser.role}
                  onAssignDepartment={handleAssignDepartment}
                  onEscalate={handleEscalate}
                />
              ) : (
                <div className="bg-white border border-slate-200 rounded-3xl p-8 flex flex-col items-center justify-center text-center text-slate-500 space-y-4 h-full shadow-sm">
                  <div className="p-3 bg-indigo-50 border border-indigo-100 rounded-2xl text-indigo-600">
                    <Star className="w-8 h-8 text-indigo-500 animate-bounce" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-800 font-display">No Incident Inspected</h3>
                    <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto leading-normal font-medium">
                      Select any pin on the geographical map or use the records index list to inspect diagnostic insights, verify citizen tickets, or authorize repairs.
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => {
                        if (filteredIssues.length > 0) setSelectedIssueId(filteredIssues[0].id);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-100 text-xs transition font-bold cursor-pointer"
                    >
                      Quick Check Existing
                    </button>
                    {(currentUser.role === 'citizen' || currentUser.role === 'admin') && (
                      <button 
                        onClick={() => {
                          setIsReporting(true);
                          setIsPickingLocation(true);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs transition font-bold cursor-pointer"
                      >
                        Report New Issue
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
          
          {/* Section 1: Geographical mapping system */}
          <div className="space-y-2 text-left">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold font-mono tracking-widest text-slate-400 uppercase flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-indigo-500" />
                Incident Spatial Distribution Grid
              </h2>
              {isSyncing && (
                <span className="text-[10px] text-slate-400 font-bold animate-pulse uppercase">Syncing reports...</span>
              )}
            </div>

            <MapWidget
              issues={filteredIssues.filter(issue => issue.status !== 'Resolved')}
              selectedIssueId={selectedIssueId}
              onSelectIssue={(issue) => {
                setSelectedIssueId(issue.id);
                setIsReporting(false);
              }}
              onSetLocation={handleSetLocation}
              isReportingMode={isReporting && isPickingLocation}
              reportedLat={reportedLat}
              reportedLng={reportedLng}
            />
          </div>

          {/* Section 2: Municipal operational graph analytics (Visible to Authority & Admin roles) */}
          {(currentUser.role === 'authority' || currentUser.role === 'admin') && (
            <AnalyticsDashboard issues={issues} />
          )}

          {/* Gamified Citizen Showcase Panel (Visible ONLY to Citizens) */}
          {currentUser.role === 'citizen' && (
            <div className="bg-white border border-slate-200/80 rounded-2xl p-6 text-left space-y-4 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-semibold text-slate-800 text-sm tracking-wide uppercase flex items-center gap-2 font-display">
                  <Award className="w-5 h-5 text-amber-500" />
                  Your Citizen Guardian Badges
                </h3>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider font-mono">Verified Citizen Impact</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {currentUser.badges.map(b => (
                  <div key={b.id} className="p-3 bg-slate-50/50 hover:bg-slate-50 border border-slate-100 rounded-xl space-y-1 text-left transition shadow-sm">
                    <span className="text-2xl">{b.icon}</span>
                    <h4 className="text-xs font-bold text-slate-800 leading-tight">{b.name}</h4>
                    <p className="text-[10px] text-slate-500 leading-snug">{b.description}</p>
                  </div>
                ))}
              </div>
              <p className="text-[10px] text-slate-400 leading-normal text-center">
                Submit more civic reports or verify nearby coordinate alerts to unlock additional points & level up!
              </p>
            </div>
          )}
        </div>

        {/* Right Side Col (AI autopilot, Compact List switcher) */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          
          {/* Upper: Multi-Agent autopilot chat loop container */}
          <div className="h-[310px] flex flex-col">
            <AgentFeed 
              issues={issues} 
              onTriggerAgentSim={handleTriggerAgentSim}
              selectedIssueId={selectedIssueId}
              userRole={currentUser.role}
            />
          </div>

          {/* Lower: Beautiful compact Incident records list & quick selector */}
          <div className="h-[310px] flex flex-col">
            <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col h-full text-left shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-2.5 mb-3 gap-2">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide flex items-center gap-1.5 font-display">
                  <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
                  All Incident Records
                </h3>
                
                {/* Citizen Specific personal filter (Only shown to citizens) */}
                {currentUser.role === 'citizen' ? (
                  <div className="flex bg-slate-50 p-0.5 rounded-lg border border-slate-200 text-[10px]">
                    <button
                      onClick={() => setFilterMode('all')}
                      className={`px-2 py-0.5 rounded-md font-bold transition-all ${
                        filterMode === 'all' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500'
                      }`}
                    >
                      All ({issues.length})
                    </button>
                    <button
                      onClick={() => {
                        setFilterMode('personal');
                        if (issues.length > 0) setSelectedIssueId(issues[0].id);
                      }}
                      className={`px-2 py-0.5 rounded-md font-bold transition-all ${
                        filterMode === 'personal' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500'
                      }`}
                    >
                      My Reports
                    </button>
                  </div>
                ) : (
                  <span className="text-[10px] bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded text-indigo-700 font-bold font-mono">
                    {issues.length} active cases
                  </span>
                )}
              </div>

              {filteredIssues.length === 0 ? (
                <div className="text-center py-10 text-slate-400 text-xs font-medium">
                  No active incidents. Use the header button to file a new report!
                </div>
              ) : (
                <div className="w-full flex-1 space-y-2.5 overflow-y-auto min-h-[100px] pr-1 scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent">
                  {filteredIssues.map(issue => {
                    const isSelected = selectedIssueId === issue.id;
                    return (
                      <div
                        key={issue.id}
                        onClick={() => {
                          setSelectedIssueId(issue.id);
                          setIsReporting(false);
                        }}
                        className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 text-xs duration-150 ${
                          isSelected
                            ? 'bg-indigo-50/40 border-indigo-400 shadow-sm'
                            : 'bg-slate-50/40 border-slate-200/60 hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <div className="min-w-0 flex-1 space-y-1 text-left">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[8px] font-bold px-1.5 py-0.5 bg-white border border-slate-200 rounded text-indigo-700 uppercase font-mono">
                              {issue.category}
                            </span>
                            <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded uppercase font-mono ${
                              issue.severity === 'Critical' ? 'bg-red-50 text-red-700 border border-red-100' :
                              issue.severity === 'High' ? 'bg-amber-50 text-amber-700 border border-amber-100' : 'bg-slate-100 text-slate-500'
                            }`}>
                              {issue.severity}
                            </span>
                            <span className="text-[9px] text-slate-400 font-mono font-medium">
                              {new Date(issue.timestamp).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <p className="font-bold truncate text-slate-800 leading-normal text-xs">{issue.title}</p>
                        </div>
                        
                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border uppercase font-mono ${
                            issue.status === 'Resolved' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                            issue.status === 'In Progress' ? 'bg-blue-50 text-blue-700 border-blue-100' :
                            issue.status === 'Dispatched' ? 'bg-indigo-50 text-indigo-700 border-indigo-100' :
                            'bg-slate-100 text-slate-500 border-slate-200'
                          }`}>
                            {issue.status}
                          </span>
                          
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleUpvote(issue.id);
                            }}
                            className="p-1 px-2 rounded-lg bg-indigo-50 hover:bg-indigo-600 border border-indigo-100 hover:border-indigo-600 text-indigo-700 hover:text-white transition active:scale-95 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <ThumbsUp className="w-3 h-3 text-pink-500" />
                            <span>{issue.upvotes}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Dedicated Administrative Control Center & User Audits (Visible ONLY to Admin role) */}
          {currentUser.role === 'admin' && (
            <div className="h-[310px] flex flex-col">
              <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col h-full shadow-sm text-left">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 mb-3">
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide flex items-center gap-1.5 font-display">
                    <Database className="w-4 h-4 text-indigo-500" />
                    System Audit Logs & User Roles
                  </h3>
                  <span className="text-[9px] bg-red-50 text-red-700 font-bold px-1.5 py-0.2 rounded border border-red-150 font-mono">
                    Admin Panel
                  </span>
                </div>

                {/* Simulated User Management Info */}
                <div className="space-y-2 text-[11px] flex-1 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-50 pb-1.5">
                    <p className="font-bold text-slate-700 text-xs">Registered Platforms Users:</p>
                    <div className="relative flex items-center gap-1">
                      <span className="text-[9px] text-slate-400 font-bold uppercase">Role:</span>
                      <select 
                        id="user-role-filter"
                        value={selectedUserFilter}
                        onChange={(e) => setSelectedUserFilter(e.target.value as any)}
                        className="p-1 px-1.5 bg-slate-50 border border-slate-200 rounded text-[9px] font-bold text-slate-600 focus:outline-none cursor-pointer"
                      >
                        <option value="all">All Roles</option>
                        <option value="citizen">Citizens</option>
                        <option value="authority">Officers</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 font-mono">
                    {usersList
                      .filter(u => selectedUserFilter === 'all' || u.role === selectedUserFilter)
                      .map(u => (
                        <div 
                          key={u.uid} 
                          onClick={() => {
                            setViewedUser(u);
                            setShowProfileView(true);
                          }}
                          className="p-2 bg-slate-50 border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/10 rounded-lg cursor-pointer transition text-left"
                          title="Click to view user profile"
                        >
                          <p className="font-bold text-slate-800 truncate hover:text-indigo-600 flex items-center gap-1">
                            {u.name}
                            {u.isVerified && (
                              <span className="text-blue-500 text-[9px] font-bold" title="Verified Citizen">✓</span>
                            )}
                          </p>
                          <p className="text-[9px] text-indigo-600 font-bold uppercase">{u.role}</p>
                          <p className="text-[8px] text-slate-400">{u.points} points</p>
                        </div>
                      ))}
                  </div>

                  <p className="font-bold text-slate-700 text-xs pt-2">Audit Action Stream:</p>
                  <div className="space-y-1.5 max-h-[140px] overflow-y-auto font-mono text-[10px]">
                    {systemAuditLogs.map(log => (
                      <div key={log.id} className="p-1.5 bg-[#f8fafc] border border-slate-100 rounded flex flex-col gap-0.5">
                        <div className="flex items-center justify-between text-[8px] text-slate-400">
                          <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
                          <span className="text-indigo-600 font-bold uppercase">{log.role}</span>
                        </div>
                        <p className="text-slate-700 font-medium leading-relaxed">&gt;_ {log.action}</p>
                        <span className="text-[8px] text-slate-400 font-bold">Operator: {log.operator}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>

      </main>

      {/* Platform Sandbox Credit margins */}
      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs font-semibold text-slate-400">
        <div className="max-w-7xl mx-auto px-4 space-y-2">
          <p>CivicPulse AI • Configured for AI Studio Hackathon Execution</p>
          <p className="text-[10px] text-slate-400">Protected server-side proxy layers bypass client-side key leaks.</p>
        </div>
      </footer>
    </div>
  );
}
