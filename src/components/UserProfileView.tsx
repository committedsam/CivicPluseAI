import React, { useState, useEffect } from 'react';
import { UserProfile, CivicIssue } from '../types';
import { 
  getUsers, 
  getOfficerRequests, 
  approveOfficerRequest, 
  declineOfficerRequest, 
  AuthUser 
} from '../utils/userAuth';
import { 
  Award, Shield, Calendar, Mail, CheckCircle2, AlertCircle, Clock, Send, 
  Users, UserCheck, ShieldAlert, Check, X, ArrowLeft, BarChart3, TrendingUp, Sparkles, Building2
} from 'lucide-react';

interface UserProfileViewProps {
  currentUser: AuthUser;
  viewedUser?: AuthUser | null;
  issues: CivicIssue[];
  usersList?: UserProfile[];
  onClose: () => void;
  onSelectIssue?: (issue: CivicIssue) => void;
  onRefreshData?: () => void;
  onAddAuditLog?: (action: string, operator: string, role: string) => void;
  onTriggerNotification?: (message: string, type: 'success' | 'info') => void;
  onUpdateCurrentUser?: (updater: (prev: UserProfile) => UserProfile) => void;
}

export default function UserProfileView({ 
  currentUser, 
  viewedUser,
  issues, 
  usersList,
  onClose,
  onSelectIssue,
  onRefreshData,
  onAddAuditLog,
  onTriggerNotification,
  onUpdateCurrentUser
}: UserProfileViewProps) {
  const [civilians, setCivilians] = useState<AuthUser[]>([]);
  const [officerRequests, setOfficerRequests] = useState<any[]>([]);

  // Resolve targetUser to viewedUser if passed, otherwise currentUser
  const targetUser = viewedUser || currentUser;
  const isOwnProfile = !viewedUser || viewedUser.uid === currentUser.uid;

  // Editable fields for profile verification details
  const [dob, setDob] = useState(targetUser.dob || '');
  const [address, setAddress] = useState(targetUser.address || '');
  const [phoneNumber, setPhoneNumber] = useState(targetUser.phoneNumber || '');
  const [isEditingProfile, setIsEditingProfile] = useState(false);

  // Sync edits when targetUser changes
  useEffect(() => {
    setDob(targetUser.dob || '');
    setAddress(targetUser.address || '');
    setPhoneNumber(targetUser.phoneNumber || '');
    setIsEditingProfile(false);
  }, [targetUser]);

  // Load registered users & requests on start
  useEffect(() => {
    loadUserData();
  }, [currentUser, viewedUser, usersList]);

  const loadUserData = () => {
    const allUsers = usersList && usersList.length > 0 ? usersList : getUsers();
    // Leaderboard contains citizens only
    const citizenUsers = allUsers.filter(u => u.role === 'citizen');
    // Sort descending by points
    citizenUsers.sort((a, b) => b.points - a.points);
    setCivilians(citizenUsers as AuthUser[]);

    if (currentUser.role === 'admin') {
      setOfficerRequests(getOfficerRequests());
    }
  };

  // Profile completion calculation (for civilians)
  const calculateProfileCompletion = () => {
    let score = 0;
    if (targetUser.name) score += 20;
    if (targetUser.email) score += 20;
    if (targetUser.points > 100) score += 20;
    if (targetUser.badges && targetUser.badges.length > 0) score += 20;
    
    // Check if they have filed any reports in current issues list
    const filedCount = issues.filter(i => i.reporterName === targetUser.name).length;
    if (filedCount > 0) score += 20;

    return Math.max(40, score); // Base score of 40%
  };

  // Profile details completion calculation (dob, address, phoneNumber)
  const calculateDetailsCompletion = () => {
    let filled = 0;
    const currentDob = isOwnProfile ? dob : (targetUser.dob || '');
    const currentAddress = isOwnProfile ? address : (targetUser.address || '');
    const currentPhone = isOwnProfile ? phoneNumber : (targetUser.phoneNumber || '');

    if (currentDob) filled++;
    if (currentAddress) filled++;
    if (currentPhone) filled++;
    return Math.round((filled / 3) * 100);
  };

  const handleSaveProfileDetails = () => {
    if (!onUpdateCurrentUser) return;

    onUpdateCurrentUser(prev => {
      // Calculate if they completed to 100% now
      const wasVerified = !!(prev.dob && prev.address && prev.phoneNumber);
      const isNowVerified = !!(dob && address && phoneNumber);
      
      let pointsBonus = 0;
      let earnedBonusFlag = prev.earnedProfileCompletionPoints;

      if (isNowVerified && !wasVerified && !earnedBonusFlag) {
        pointsBonus = 100; // Award 100 points on 100% completion
        earnedBonusFlag = true;
        if (onTriggerNotification) {
          onTriggerNotification("🎉 Profile 100% Complete! You are now a VERIFIED CITIZEN and earned +100 points!", "success");
        }
        if (onAddAuditLog) {
          onAddAuditLog(`Earned +100 Profile Completion & Verification points`, prev.name, prev.role);
        }
      }

      const updated = {
        ...prev,
        dob,
        address,
        phoneNumber,
        points: prev.points + pointsBonus,
        earnedProfileCompletionPoints: earnedBonusFlag,
        isVerified: isNowVerified
      };

      return updated;
    });

    setIsEditingProfile(false);
    if (onTriggerNotification) {
      onTriggerNotification("Profile details saved successfully!", "success");
    }
  };

  // Calculate Citizen issue statistics
  const citizenIssues = issues.filter(i => i.reporterName === targetUser.name);
  const citizenSolved = citizenIssues.filter(i => i.status === 'Resolved').length;
  const citizenPending = citizenIssues.filter(i => i.status !== 'Resolved').length;

  // Calculate Officer case statistics
  const officerDept = targetUser.department || "";
  const deptIssues = issues.filter(i => i.assignedDepartment === officerDept);
  const officerSolved = deptIssues.filter(i => i.status === 'Resolved').length;
  const officerDispatched = deptIssues.filter(i => i.status === 'Dispatched').length;
  const officerInProgress = deptIssues.filter(i => i.status === 'In Progress').length;
  const officerReported = deptIssues.filter(i => i.status === 'Reported' || i.status === 'Validating').length;
  const officerPending = officerReported + officerInProgress;

  // Handles approving officer signup requests
  const handleApproveOfficer = (reqId: string, officerName: string) => {
    try {
      const approvedOfficer = approveOfficerRequest(reqId);
      if (approvedOfficer) {
        if (onTriggerNotification) {
          onTriggerNotification(`Successfully approved and commissioned Officer ${officerName}!`, 'success');
        }
        if (onAddAuditLog) {
          onAddAuditLog(`Approved Officer Commission for: ${officerName} (${approvedOfficer.department})`, currentUser.name, currentUser.role);
        }
        // Reload data
        loadUserData();
        if (onRefreshData) onRefreshData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Handles declining officer signup requests
  const handleDeclineOfficer = (reqId: string, officerName: string) => {
    try {
      const success = declineOfficerRequest(reqId);
      if (success) {
        if (onTriggerNotification) {
          onTriggerNotification(`Declined and removed signup request from ${officerName}.`, 'info');
        }
        if (onAddAuditLog) {
          onAddAuditLog(`Declined Officer signup request from: ${officerName}`, currentUser.name, currentUser.role);
        }
        loadUserData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Custom SVG Pie Chart Generator (Resolved vs Pending)
  const renderPieChart = (solved: number, pending: number) => {
    const total = solved + pending;
    if (total === 0) {
      return (
        <div className="h-36 flex flex-col items-center justify-center text-slate-400 text-xs font-semibold p-4 bg-slate-50 border border-slate-100 rounded-xl">
          <Calendar className="w-6 h-6 text-slate-300 mb-1" />
          No reports registered yet
        </div>
      );
    }

    const solvedPct = (solved / total) * 100;
    const pendingPct = (pending / total) * 100;

    // Calculate Pie circle path coordinates
    const radius = 50;
    const cx = 60;
    const cy = 60;
    
    // Polar to Cartesian conversion for SVG arcs
    const getCoordinatesForPercent = (percent: number) => {
      const x = cx + radius * Math.cos(2 * Math.PI * percent);
      const y = cy + radius * Math.sin(2 * Math.PI * percent);
      return [x, y];
    };

    // Solved sector coordinates
    const [startX, startY] = getCoordinatesForPercent(0);
    const [endX, endY] = getCoordinatesForPercent(solvedPct / 100);
    const largeArcFlag = solvedPct > 50 ? 1 : 0;
    
    const solvedPath = `
      M ${cx} ${cy}
      L ${startX} ${startY}
      A ${radius} ${radius} 0 ${largeArcFlag} 1 ${endX} ${endY}
      Z
    `;

    // Pending sector coordinates
    const [startX2, startY2] = getCoordinatesForPercent(solvedPct / 100);
    const [endX2, endY2] = getCoordinatesForPercent(1);
    const largeArcFlag2 = pendingPct > 50 ? 1 : 0;

    const pendingPath = `
      M ${cx} ${cy}
      L ${startX2} ${startY2}
      A ${radius} ${radius} 0 ${largeArcFlag2} 1 ${endX2} ${endY2}
      Z
    `;

    return (
      <div className="flex items-center gap-6 bg-slate-50 border border-slate-100 p-4 rounded-xl">
        <svg className="w-32 h-32 transform -rotate-90 filter drop-shadow-md shrink-0" viewBox="0 0 120 120">
          <circle cx={cx} cy={cy} r={radius} fill="#cbd5e1" opacity="0.2" />
          {solved > 0 && <path d={solvedPath} fill="#10b981" className="transition-all duration-300 hover:opacity-90" />}
          {pending > 0 && <path d={pendingPath} fill="#ef4444" className="transition-all duration-300 hover:opacity-90" />}
          {/* Central hole to make it a donut chart */}
          <circle cx={cx} cy={cy} r={28} fill="#f8fafc" />
        </svg>
        <div className="space-y-2 text-left text-xs text-slate-600 font-semibold w-full">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              Resolved
            </span>
            <span className="font-mono text-slate-800 font-bold">{solved} ({solvedPct.toFixed(0)}%)</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
              Pending Case
            </span>
            <span className="font-mono text-slate-800 font-bold">{pending} ({pendingPct.toFixed(0)}%)</span>
          </div>
          <div className="border-t border-slate-200/80 pt-2 flex items-center justify-between font-bold text-slate-700 text-[10px] uppercase tracking-wide">
            <span>Total Tickets</span>
            <span className="font-mono text-slate-900 text-xs">{total} filed</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="absolute inset-0 bg-slate-50 z-50 overflow-y-auto p-4 sm:p-6 lg:p-8 flex flex-col animate-fade-in">
      <div className="max-w-5xl w-full mx-auto space-y-6 flex-1 flex flex-col">
        
        {/* Profile Navigation Header */}
        <div className="flex items-center justify-between bg-white border border-slate-200 p-4 rounded-2xl shadow-sm">
          <button
            onClick={onClose}
            className="flex items-center gap-2 px-3 py-1.5 text-xs font-bold text-slate-600 hover:text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-indigo-500" />
            {isOwnProfile ? "Back to Dashboard" : "Close User Inspection"}
          </button>
          
          <div className="text-right flex items-center gap-2">
            {!isOwnProfile && (
              <span className="text-[10px] bg-amber-50 border border-amber-200 text-amber-700 font-mono font-bold px-2.5 py-0.5 rounded-full uppercase">
                Inspecting User Profile
              </span>
            )}
            <span className="text-[10px] bg-indigo-50 border border-indigo-100 text-indigo-700 font-mono font-bold px-2.5 py-0.5 rounded-full uppercase">
              {currentUser.role} portal
            </span>
          </div>
        </div>

        {/* Primary Page Content Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* LEFT PANEL: User details, completion, stats (Col span 7) */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* User Main Card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 text-left shadow-sm relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50 rounded-full blur-2xl opacity-40 -z-10" />
              
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-indigo-600 rounded-2xl flex items-center justify-center text-white text-2xl font-black shadow-md shadow-indigo-100 shrink-0">
                    {targetUser.role === 'citizen' ? '👤' : targetUser.role === 'authority' ? '👮' : '🛡️'}
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-slate-800 tracking-tight font-display flex items-center gap-1.5">
                      {targetUser.name}
                      {targetUser.isVerified && (
                        <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-600 border border-blue-200 text-[10px] font-black px-2 py-0.5 rounded-full shrink-0" title="Verified Citizen">
                          <Check className="w-2.5 h-2.5 stroke-[3]" /> Verified
                        </span>
                      )}
                    </h2>
                    <p className="text-xs text-slate-400 font-medium flex items-center gap-1.5 mt-0.5">
                      <Mail className="w-3.5 h-3.5" />
                      {targetUser.email}
                    </p>
                  </div>
                </div>

                {targetUser.role === 'citizen' && (
                  <div className="bg-amber-50 border border-amber-100 rounded-xl p-2.5 px-4 leading-tight text-right shadow-sm shrink-0">
                    <p className="text-[10px] text-amber-600 font-bold uppercase tracking-wider font-mono">Civic Score</p>
                    <p className="text-lg font-black text-slate-800 font-mono">{targetUser.points} pts</p>
                  </div>
                )}
              </div>

              {/* Department assignment (For Authority/Officer) */}
              {targetUser.role === 'authority' && targetUser.department && (
                <div className="mt-4 p-3 bg-indigo-50/50 border border-indigo-100 rounded-xl flex items-center gap-2.5 text-xs text-indigo-800 font-semibold">
                  <Building2 className="w-4 h-4 text-indigo-500" />
                  <span>Assigned Division: <span className="font-bold underline">{targetUser.department}</span></span>
                </div>
              )}

              {/* Citizen completion progress bar */}
              {targetUser.role === 'citizen' && (
                <div className="mt-6 pt-5 border-t border-slate-100 space-y-4">
                  
                  {/* Progress Bar 1: Citizen Profile Strength */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-500">Citizen Profile Strength</span>
                      <span className="text-indigo-600">{calculateProfileCompletion()}%</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      <div 
                        className="bg-gradient-to-r from-indigo-500 to-indigo-700 h-full rounded-full transition-all duration-1000"
                        style={{ width: `${calculateProfileCompletion()}%` }}
                      />
                    </div>
                    <p className="text-[10px] text-slate-400 font-medium">
                      Earn more points by upvoting neighboring reports, adding pictures, and tracking active municipal repairs.
                    </p>
                  </div>

                  {/* Progress Bar 2: Profile Details Completion */}
                  <div className="space-y-2 pt-2 border-t border-slate-100/50">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-500 flex items-center gap-1.5">
                        Profile Details Completion
                        {targetUser.isVerified && <span className="text-blue-500 text-[10px]">✓</span>}
                      </span>
                      <span className="text-emerald-600">{calculateDetailsCompletion()}%</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      <div 
                        className="bg-gradient-to-r from-emerald-500 to-teal-600 h-full rounded-full transition-all duration-1000"
                        style={{ width: `${calculateDetailsCompletion()}%` }}
                      />
                    </div>
                    {targetUser.isVerified ? (
                      <p className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                        ✨ Congratulations! Profile details are 100% complete and verified. Earned +100 bonus points!
                      </p>
                    ) : (
                      <p className="text-[10px] text-slate-400 font-medium">
                        Complete DOB, Address, and Phone Number to verify identity and earn +100 points!
                      </p>
                    )}
                  </div>

                </div>
              )}
            </div>

            {/* Profile Verification Details Card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 text-left space-y-4 shadow-sm relative overflow-hidden">
              <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-slate-800 text-sm tracking-wide uppercase flex items-center gap-2 font-display">
                    <UserCheck className="w-5 h-5 text-indigo-500" />
                    Verification & General Details
                  </h3>
                  <p className="text-[10px] text-slate-400 mt-0.5">Required municipal identification fields for verification status.</p>
                </div>
                {targetUser.isVerified && (
                  <span className="text-[9px] bg-emerald-50 border border-emerald-200 text-emerald-700 font-black px-2 py-0.5 rounded-full uppercase flex items-center gap-0.5 font-mono">
                    ✓ Verified Account
                  </span>
                )}
              </div>

              {isOwnProfile && isEditingProfile ? (
                // EDIT MODE
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Date of Birth</label>
                      <input 
                        type="date"
                        value={dob}
                        onChange={(e) => setDob(e.target.value)}
                        className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 focus:outline-none transition"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Phone Number</label>
                      <input 
                        type="tel"
                        placeholder="(555) 000-0000"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 focus:outline-none transition"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-400">Residential Address</label>
                    <input 
                      type="text"
                      placeholder="Street name, City, State, ZIP"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 focus:outline-none transition"
                    />
                  </div>

                  <div className="flex items-center gap-2 pt-2">
                    <button
                      onClick={handleSaveProfileDetails}
                      className="p-2 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1 transition cursor-pointer"
                    >
                      Save Verification Details
                    </button>
                    <button
                      onClick={() => {
                        setDob(targetUser.dob || '');
                        setAddress(targetUser.address || '');
                        setPhoneNumber(targetUser.phoneNumber || '');
                        setIsEditingProfile(false);
                      }}
                      className="p-2 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 font-bold text-xs transition cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                // VIEW MODE (Read-only or own-view)
                <div className="space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl">
                      <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Date of Birth</p>
                      <p className="font-bold text-slate-800 mt-1">{targetUser.dob ? new Date(targetUser.dob).toLocaleDateString([], { year: 'numeric', month: 'long', day: 'numeric' }) : "Not completed"}</p>
                    </div>
                    <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl">
                      <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Phone Number</p>
                      <p className="font-bold text-slate-800 mt-1">{targetUser.phoneNumber || "Not completed"}</p>
                    </div>
                  </div>
                  <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl text-xs">
                    <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Address</p>
                    <p className="font-bold text-slate-800 mt-1">{targetUser.address || "Not completed"}</p>
                  </div>

                  {isOwnProfile ? (
                    <button
                      onClick={() => setIsEditingProfile(true)}
                      className="p-2 px-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 font-bold text-xs transition cursor-pointer"
                    >
                      Edit Profile Details
                    </button>
                  ) : (
                    <div className="text-[10px] text-indigo-600 font-medium bg-indigo-50/50 p-2.5 rounded-xl border border-indigo-100/50">
                      🔒 You are viewing this user's non-sensitive identity verification details as an Administrative Officer.
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Gamified Badges Showcase */}
            {targetUser.badges && targetUser.badges.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 text-left space-y-4 shadow-sm">
                <h3 className="font-bold text-slate-800 text-sm tracking-wide uppercase flex items-center gap-2 font-display">
                  <Award className="w-5 h-5 text-indigo-500" />
                  Earned Credentials ({targetUser.badges.length})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {targetUser.badges.map(b => (
                    <div key={b.id} className="p-3 bg-slate-50 hover:bg-indigo-50/20 border border-slate-100 hover:border-indigo-100 rounded-xl space-y-1.5 text-left transition shadow-sm">
                      <div className="flex items-center gap-2">
                        <span className="text-2xl">{b.icon}</span>
                        <h4 className="text-xs font-bold text-slate-800 leading-tight">{b.name}</h4>
                      </div>
                      <p className="text-[10px] text-slate-500 leading-normal leading-relaxed font-medium">{b.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Dynamic Status Charts */}
            {targetUser.role === 'citizen' && (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 text-left space-y-4 shadow-sm">
                <h3 className="font-bold text-slate-800 text-sm tracking-wide uppercase flex items-center gap-2 font-display">
                  <BarChart3 className="w-5 h-5 text-indigo-500" />
                  Your Filed Reports Analysis
                </h3>
                {renderPieChart(citizenSolved, citizenPending)}
              </div>
            )}

            {/* Officer Case Statistics */}
            {targetUser.role === 'authority' && (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 text-left space-y-5 shadow-sm">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="font-bold text-slate-800 text-sm tracking-wide uppercase flex items-center gap-2 font-display">
                    <BarChart3 className="w-5 h-5 text-indigo-500" />
                    Department Caseload Statistics
                  </h3>
                  <p className="text-[10px] text-slate-400 mt-0.5">Municipal tickets assigned to your division: {officerDept}</p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl text-center">
                    <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider font-mono">Assigned</p>
                    <p className="text-xl font-black text-slate-800 mt-1">{deptIssues.length}</p>
                  </div>
                  <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-center">
                    <p className="text-[9px] text-emerald-600 font-bold uppercase tracking-wider font-mono">Resolved</p>
                    <p className="text-xl font-black text-emerald-700 mt-1">{officerSolved}</p>
                  </div>
                  <div className="p-3 bg-indigo-50 border border-indigo-100 rounded-xl text-center">
                    <p className="text-[9px] text-indigo-600 font-bold uppercase tracking-wider font-mono">Active Work</p>
                    <p className="text-xl font-black text-indigo-700 mt-1">{officerInProgress}</p>
                  </div>
                  <div className="p-3 bg-amber-50 border border-amber-100 rounded-xl text-center">
                    <p className="text-[9px] text-amber-600 font-bold uppercase tracking-wider font-mono">Dispatched</p>
                    <p className="text-xl font-black text-amber-700 mt-1">{officerDispatched}</p>
                  </div>
                </div>

                {/* Caseload Progress bar */}
                <div className="space-y-2 pt-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-500">Division SLA Completion Rate</span>
                    <span className="text-emerald-600">
                      {deptIssues.length > 0 ? ((officerSolved / deptIssues.length) * 100).toFixed(0) : '0'}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                    <div 
                      className="bg-emerald-500 h-full rounded-full transition-all duration-1000"
                      style={{ 
                        width: `${deptIssues.length > 0 ? (officerSolved / deptIssues.length) * 100 : 0}%` 
                      }}
                    />
                  </div>
                </div>

                {/* Assigned issues scrollview */}
                {deptIssues.length > 0 ? (
                  <div className="space-y-2 pt-3 border-t border-slate-100">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">Active Department Tickets</p>
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {deptIssues.map(issue => (
                        <div 
                          key={issue.id}
                          onClick={() => {
                            if (onSelectIssue) onSelectIssue(issue);
                            onClose();
                          }}
                          className="p-3 bg-slate-50 hover:bg-indigo-50/30 border border-slate-200 rounded-xl flex items-center justify-between text-xs cursor-pointer transition"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="font-bold text-slate-800 truncate">{issue.title}</p>
                            <p className="text-[9px] text-slate-400 mt-0.5 font-mono">ID: {issue.id} • Priority: {issue.priorityScore}/100</p>
                          </div>
                          <span className={`px-2 py-0.5 rounded text-[9px] font-bold font-mono ${
                            issue.status === 'Resolved' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {issue.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-6 text-slate-400 text-xs font-medium bg-slate-50 rounded-xl">
                    No incident tickets currently dispatched to your department.
                  </div>
                )}
              </div>
            )}

            {/* CHIEF ADMIN: Officer Approvals Management */}
            {currentUser.role === 'admin' && (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 text-left space-y-4 shadow-sm">
                <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm tracking-wide uppercase flex items-center gap-2 font-display">
                      <Shield className="w-5 h-5 text-indigo-500 animate-pulse" />
                      Officer Commission Panel
                    </h3>
                    <p className="text-[10px] text-slate-400 mt-0.5">Approve and commission municipal officers to access Works Departments.</p>
                  </div>
                  <span className="text-[9px] bg-indigo-50 border border-indigo-100 text-indigo-700 font-bold px-2 py-0.5 rounded-full font-mono">
                    {officerRequests.length} Pending
                  </span>
                </div>

                {officerRequests.length === 0 ? (
                  <div className="text-center py-10 text-slate-400 text-xs font-semibold bg-slate-50 rounded-xl border border-dashed border-slate-200/80 p-4">
                    <UserCheck className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    No pending officer requests found
                    <p className="text-[10px] text-slate-400 font-normal mt-1 max-w-xs mx-auto">
                      New officer registrations will arrive here for approval before they can authenticate into the system.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto pr-1">
                    {officerRequests.map((req) => (
                      <div key={req.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                        <div className="space-y-1 text-left min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-800">{req.name}</span>
                            <span className="text-[9px] bg-amber-50 text-amber-700 font-mono font-bold px-1.5 py-0.2 rounded border border-amber-100">
                              PENDING APPROVAL
                            </span>
                          </div>
                          <p className="text-slate-500 text-[11px] truncate">{req.email}</p>
                          <p className="text-slate-400 text-[10px] font-mono">Department: <span className="font-bold text-slate-600">{req.department}</span></p>
                        </div>
                        
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => handleApproveOfficer(req.id, req.name)}
                            className="p-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] flex items-center gap-1 transition cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Approve
                          </button>
                          <button
                            onClick={() => handleDeclineOfficer(req.id, req.name)}
                            className="p-1.5 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 font-bold text-[10px] flex items-center gap-1 transition cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                            Decline
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* CHIEF ADMIN: Report Cleanup Panel */}
            {currentUser.role === 'admin' && (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 text-left space-y-4 shadow-sm">
                <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm tracking-wide uppercase flex items-center gap-2 font-display">
                      <ShieldAlert className="w-5 h-5 text-red-500" />
                      Report Database & Cleanup Center
                    </h3>
                    <p className="text-[10px] text-slate-400 mt-0.5">Admin-only console to permanently delete reported incidents.</p>
                  </div>
                  <span className="text-[9px] bg-red-50 border border-red-100 text-red-700 font-bold px-2 py-0.5 rounded-full font-mono">
                    {issues.length} Total Reports
                  </span>
                </div>

                {issues.length === 0 ? (
                  <div className="text-center py-6 text-slate-400 text-xs font-semibold bg-slate-50 rounded-xl">
                    No reports in database to manage.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-150 max-h-80 overflow-y-auto pr-1 space-y-2">
                    {issues.map((issue) => (
                      <div key={issue.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                        <div className="space-y-0.5 text-left min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-800 truncate block max-w-[200px]">{issue.title}</span>
                            <span className={`text-[8px] font-bold px-1.5 py-0.2 rounded font-mono ${
                              issue.severity === 'Critical' ? 'bg-red-50 text-red-700 border border-red-105' :
                              issue.severity === 'High' ? 'bg-amber-50 text-amber-700 border border-amber-105' :
                              'bg-slate-50 text-slate-600 border border-slate-105'
                            }`}>
                              {issue.severity}
                            </span>
                          </div>
                          <p className="text-slate-500 text-[10px] truncate max-w-[320px]">{issue.description}</p>
                          <p className="text-slate-400 text-[9px]">ID: {issue.id} | Category: {issue.category}</p>
                        </div>
                        
                        <button
                          onClick={async () => {
                            if (window.confirm(`Are you absolutely sure you want to permanently delete report "${issue.title}"? This cannot be undone.`)) {
                              try {
                                const response = await fetch(`/api/issues/${issue.id}`, {
                                  method: 'DELETE',
                                });
                                if (response.ok) {
                                  if (onTriggerNotification) {
                                    onTriggerNotification(`Successfully deleted report: ${issue.title}`, 'success');
                                  }
                                  if (onAddAuditLog) {
                                    onAddAuditLog(`Permanently deleted report: ${issue.title} (ID: ${issue.id})`, currentUser.name, 'admin');
                                  }
                                  if (onRefreshData) {
                                    onRefreshData();
                                  }
                                } else {
                                  alert("Failed to delete report.");
                                }
                              } catch (err: any) {
                                console.error("Error deleting report:", err);
                              }
                            }
                          }}
                          className="p-1.5 px-3 rounded-lg bg-red-50 hover:bg-red-600 text-red-600 hover:text-white border border-red-150 font-bold text-[10px] transition cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

          </div>

          {/* RIGHT PANEL: Leaderboard (Civilians arranged by points) (Col span 5) */}
          <div className="lg:col-span-5 space-y-6 text-left">
            
            {/* Leaders Container */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-6 text-left space-y-4 shadow-md relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-amber-50 rounded-full blur-2xl opacity-30 -z-10" />
              
              <div className="border-b border-stone-100 pb-4 mb-2 flex items-start gap-3">
                <div className="p-2.5 bg-[#fdfaf2] border border-[#f5ebcf]/50 rounded-xl text-amber-500 shrink-0">
                  <Users className="w-5 h-5 stroke-[2.5]" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-800 text-sm tracking-wider uppercase font-display leading-tight">
                    Citizen Leaderboard
                  </h3>
                  <p className="text-[10px] text-stone-400 font-medium mt-0.5">Civilian guardians ranked by verification & reporting points</p>
                </div>
              </div>

              {/* Podium Section for top 3 */}
              {(() => {
                // Ensure we have a beautiful top 3, fallback to seeds if empty
                const podiumList: AuthUser[] = [...civilians];
                const fallbacks = [
                  { uid: "user-sarah", name: "Sarah Jenkins", points: 400, reportedCount: 4 },
                  { uid: "user-john", name: "John Doe", points: 280, reportedCount: 3 },
                  { uid: "user-jane", name: "Jane Miller", points: 190, reportedCount: 2 }
                ];

                while (podiumList.length < 3) {
                  const nextFb = fallbacks.find(fb => !podiumList.some(p => p.name.split(' ')[0] === fb.name.split(' ')[0]));
                  if (nextFb) {
                    podiumList.push({
                      uid: nextFb.uid,
                      name: nextFb.name,
                      points: nextFb.points,
                      reportedCount: nextFb.reportedCount,
                      role: 'citizen',
                      badges: [],
                      createdAt: new Date().toISOString()
                    } as any);
                  } else {
                    podiumList.push({
                      uid: `fallback-${podiumList.length}`,
                      name: podiumList.length === 0 ? "Sarah" : podiumList.length === 1 ? "John" : "Jane",
                      points: podiumList.length === 0 ? 400 : podiumList.length === 1 ? 280 : 190,
                      reportedCount: 0,
                      role: 'citizen',
                      badges: [],
                      createdAt: new Date().toISOString()
                    } as any);
                  }
                }

                // Sort podium list by points to be sure
                podiumList.sort((a, b) => b.points - a.points);

                // Index 0: 1st place (Sarah), Index 1: 2nd place (John), Index 2: 3rd place (Jane)
                const first = podiumList[0];
                const second = podiumList[1];
                const third = podiumList[2];

                return (
                  <div className="flex flex-col items-center pt-2 pb-2">
                    {/* Podium Grid */}
                    <div className="grid grid-cols-3 gap-3 items-end w-full relative z-10">
                      
                      {/* 2nd Place (Left) */}
                      <div className="flex flex-col items-center w-full">
                        {/* Card */}
                        <div className="w-full bg-[#f8fafc] border border-[#e2e8f0] rounded-2xl p-3 flex flex-col items-center relative shadow-[0_4px_12px_rgba(148,163,184,0.06)] h-[115px] justify-between">
                          {/* Silver Medal Badge */}
                          <div className="relative flex flex-col items-center justify-center -mt-1">
                            <svg className="w-8 h-8 text-blue-500 drop-shadow-sm absolute -top-1" viewBox="0 0 24 24" fill="currentColor">
                              <path d="M6 2h12v12l-6-3-6 3V2z" />
                            </svg>
                            <div className="relative w-8 h-8 rounded-full bg-gradient-to-b from-[#f1f5f9] via-[#cbd5e1] to-[#94a3b8] border-2 border-slate-100 flex items-center justify-center shadow-md font-extrabold text-slate-800 text-xs z-10 ring-2 ring-slate-200/30">
                              2
                            </div>
                          </div>
                          {/* Name */}
                          <p className="text-slate-700 text-[11px] font-black tracking-tight leading-none mt-1 text-center truncate w-full flex items-center justify-center gap-0.5">
                            {second.name.split(' ')[0]}
                            {second.uid === currentUser.uid && " (You)"}
                            {second.isVerified && <span className="text-blue-500 font-bold" title="Verified Citizen">✓</span>}
                          </p>
                          {/* Points */}
                          <p className="text-[10px] font-black text-slate-500 font-mono mt-0.5 leading-none">
                            {second.points} pts
                          </p>
                        </div>
                        {/* 3D block base */}
                        <div className="w-full relative -mt-1 flex flex-col items-center">
                          <div className="w-[94%] h-2.5 bg-[#e2e8f0] rounded-t-md border-x border-t border-[#cbd5e1] shadow-[inset_0_1px_2px_rgba(255,255,255,0.6)] z-10" />
                          <div className="w-full h-11 bg-gradient-to-b from-[#e2e8f0] to-[#cbd5e1] border-x border-b border-[#cbd5e1] rounded-b-xl shadow-sm flex items-center justify-center text-slate-600 font-black text-[9px] uppercase tracking-wider">
                            2ND PLACE
                          </div>
                        </div>
                      </div>

                      {/* 1st Place (Center - Taller) */}
                      <div className="flex flex-col items-center w-full z-20">
                        {/* Card */}
                        <div className="w-full bg-[#fffbeb] border border-[#fef08a] rounded-2xl p-3.5 flex flex-col items-center relative shadow-[0_8px_24px_rgba(251,191,36,0.08)] h-[140px] justify-between">
                          {/* Gold Medal Badge */}
                          <div className="relative flex flex-col items-center justify-center -mt-1">
                            <svg className="w-9 h-9 text-blue-500 drop-shadow-sm absolute -top-1" viewBox="0 0 24 24" fill="currentColor">
                              <path d="M6 2h12v12l-6-3-6 3V2z" />
                            </svg>
                            <div className="relative w-9 h-9 rounded-full bg-gradient-to-b from-[#fef08a] via-[#facc15] to-[#ca8a04] border-2 border-amber-100 flex items-center justify-center shadow-md font-extrabold text-amber-950 text-xs z-10 ring-2 ring-amber-300/40">
                              1
                            </div>
                          </div>
                          
                          {/* Laurels Frame & Name */}
                          <div className="relative flex items-center justify-center w-full my-0.5 px-3">
                            <div className="absolute left-0 shrink-0">
                              <svg className="w-4 h-9 text-amber-500/80" viewBox="0 0 24 48" fill="currentColor">
                                <path d="M20,44 C12,40 8,30 8,12" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" />
                                <path d="M12,14 C10,12 6,12 6,14 C6,16 10,16 12,14" />
                                <path d="M10,22 C8,20 4,21 4,23 C4,25 8,24 10,22" />
                                <path d="M11,30 C9,28 5,30 5,32 C5,34 9,32 11,30" />
                              </svg>
                            </div>
                            
                            <div className="text-center z-10 max-w-[65px] mx-1">
                              <p className="text-slate-800 text-xs font-black tracking-tight leading-tight truncate flex items-center justify-center gap-0.5">
                                {first.name.split(' ')[0]}
                                {first.uid === currentUser.uid && " (You)"}
                                {first.isVerified && <span className="text-blue-500 font-bold" title="Verified Citizen">✓</span>}
                              </p>
                              <p className="text-[10px] font-bold text-amber-600 font-mono mt-0.5">
                                {first.points} pts
                              </p>
                            </div>

                            <div className="absolute right-0 shrink-0">
                              <svg className="w-4 h-9 text-amber-500/80 transform scale-x-[-1]" viewBox="0 0 24 48" fill="currentColor">
                                <path d="M20,44 C12,40 8,30 8,12" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" />
                                <path d="M12,14 C10,12 6,12 6,14 C6,16 10,16 12,14" />
                                <path d="M10,22 C8,20 4,21 4,23 C4,25 8,24 10,22" />
                                <path d="M11,30 C9,28 5,30 5,32 C5,34 9,32 11,30" />
                              </svg>
                            </div>
                          </div>
                        </div>
                        {/* 3D block base */}
                        <div className="w-full relative -mt-1 flex flex-col items-center">
                          <div className="w-[94%] h-3 bg-[#fef08a] rounded-t-md border-x border-t border-amber-300 shadow-[inset_0_1px_2px_rgba(255,255,255,0.7)] z-10" />
                          <div className="w-full h-12 bg-gradient-to-b from-[#fde047] to-[#f59e0b] border-x border-b border-amber-400 rounded-b-xl shadow-md flex items-center justify-center gap-1 text-amber-950 font-black text-[9px] uppercase tracking-wider">
                            <span>👑</span>
                            <span>CHAMPION</span>
                          </div>
                        </div>
                      </div>

                      {/* 3rd Place (Right) */}
                      <div className="flex flex-col items-center w-full">
                        {/* Card */}
                        <div className="w-full bg-[#fff7ed] border border-[#fed7aa] rounded-2xl p-3 flex flex-col items-center relative shadow-[0_4px_12px_rgba(249,115,22,0.06)] h-[110px] justify-between">
                          {/* Bronze Medal Badge */}
                          <div className="relative flex flex-col items-center justify-center -mt-1">
                            <svg className="w-8 h-8 text-blue-500 drop-shadow-sm absolute -top-1" viewBox="0 0 24 24" fill="currentColor">
                              <path d="M6 2h12v12l-6-3-6 3V2z" />
                            </svg>
                            <div className="relative w-8 h-8 rounded-full bg-gradient-to-b from-[#ffedd5] via-[#fdba74] to-[#f97316] border-2 border-orange-150 flex items-center justify-center shadow-md font-extrabold text-orange-950 text-xs z-10 ring-2 ring-orange-200/30">
                              3
                            </div>
                          </div>
                          {/* Name */}
                          <p className="text-slate-700 text-[11px] font-black tracking-tight leading-none mt-1 text-center truncate w-full flex items-center justify-center gap-0.5">
                            {third.name.split(' ')[0]}
                            {third.uid === currentUser.uid && " (You)"}
                            {third.isVerified && <span className="text-blue-500 font-bold" title="Verified Citizen">✓</span>}
                          </p>
                          {/* Points */}
                          <p className="text-[10px] font-black text-orange-600 font-mono mt-0.5 leading-none">
                            {third.points} pts
                          </p>
                        </div>
                        {/* 3D block base */}
                        <div className="w-full relative -mt-1 flex flex-col items-center">
                          <div className="w-[94%] h-2.5 bg-[#ffedd5] rounded-t-md border-x border-t border-[#fdba74]/50 shadow-[inset_0_1px_2px_rgba(255,255,255,0.6)] z-10" />
                          <div className="w-full h-11 bg-gradient-to-b from-[#ffedd5] to-[#fdbf74] border-x border-b border-[#fed7aa] rounded-b-xl shadow-sm flex items-center justify-center text-orange-850 font-black text-[9px] uppercase tracking-wider">
                            3RD PLACE
                          </div>
                        </div>
                      </div>

                    </div>
                    {/* Elevated shelf base */}
                    <div className="w-[104%] h-3 bg-stone-100 border border-stone-200/40 rounded-full shadow-[0_6px_12px_rgba(139,92,26,0.04)] relative z-0 -mt-1 mb-6" />
                  </div>
                );
              })()}

              {/* Ranks 4 to 10 below podium */}
              <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
                {civilians.slice(3, 10).map((civ, index) => {
                  const isCurrent = civ.uid === currentUser.uid;
                  const rank = index + 4;
                  
                  return (
                    <div 
                      key={civ.uid}
                      className={`p-3 rounded-2xl border transition-all flex items-center justify-between gap-3 text-xs ${
                        isCurrent 
                          ? 'bg-[#fffbeb]/50 border-amber-300 ring-2 ring-amber-100/50 shadow-sm' 
                          : 'bg-[#fafaf9]/40 border-stone-200/60 hover:bg-stone-50/50'
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        {/* Rank tag */}
                        <div className="w-8 h-8 rounded-xl bg-stone-100 border border-stone-200/20 text-stone-600 font-mono font-bold text-xs flex items-center justify-center shrink-0">
                          {rank}
                        </div>

                        <div className="min-w-0">
                          <p className="font-bold text-slate-800 truncate flex items-center gap-1.5 leading-normal">
                            {civ.name}
                            {civ.isVerified && (
                              <span className="text-blue-500 font-bold" title="Verified Citizen">✓</span>
                            )}
                            {isCurrent && (
                              <span className="text-[8px] bg-amber-400 text-amber-900 px-1 py-0.5 font-extrabold rounded font-mono uppercase shrink-0">
                                You
                              </span>
                            )}
                          </p>
                          <p className="text-[10px] text-stone-400 truncate leading-snug font-medium">Verified {civ.reportedCount || 0} reports</p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="font-mono font-black text-slate-700 text-xs">{civ.points} pts</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Current User Placement spotlight */}
              {(() => {
                const currentUserRank = civilians.findIndex(c => c.uid === currentUser.uid) + 1;
                if (currentUser.role === 'citizen' && currentUserRank > 0) {
                  return (
                    <div className="p-3 bg-gradient-to-r from-amber-50/60 to-indigo-50/30 border border-amber-200/70 rounded-2xl flex items-center justify-between gap-3 shadow-sm mt-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex flex-col items-center justify-center shadow-md shrink-0">
                          <span className="text-[7px] font-bold uppercase tracking-wider leading-none">Rank</span>
                          <span className="text-xs font-black font-mono leading-none mt-0.5">#{currentUserRank}</span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] font-black text-slate-800 leading-tight">Your Standings</p>
                          <p className="text-[9px] text-slate-500 truncate">
                            {currentUserRank <= 3 
                              ? "Amazing! You're on the podium!" 
                              : currentUserRank <= 10 
                                ? "Great job! You're in the top 10!" 
                                : "Submit & verify reports to climb!"}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs font-mono font-black text-slate-800">{currentUser.points} pts</p>
                        <p className="text-[8px] text-slate-400 font-bold uppercase">#{currentUserRank} OF {civilians.length}</p>
                      </div>
                    </div>
                  );
                }
                return null;
              })()}

              <div className="bg-[#faf7f0]/60 border border-[#e8dfca]/50 p-4 rounded-2xl text-[11px] text-stone-500 leading-relaxed font-medium">
                💡 <span className="font-bold text-stone-700">Points Guideline:</span> Citizen Guardians receive <span className="font-extrabold text-stone-700">+50 points</span> on sign-up, <span className="font-extrabold text-stone-700">+10 points</span> for upvoting verified civic reports, and <span className="font-extrabold text-stone-700">+30 points</span> for resolving a neighborhood ticket.
              </div>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
