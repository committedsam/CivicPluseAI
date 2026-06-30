import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  Sparkles, 
  CheckCircle, 
  ExternalLink, 
  FileEdit, 
  ChevronDown, 
  ChevronUp, 
  AlertCircle,
  HelpCircle,
  ShieldCheck,
  User,
  LogOut,
  FolderOpen
} from 'lucide-react';
import { 
  signInWithGoogleDocs, 
  initGoogleDocsAuth, 
  createGoogleDocBrief, 
  getCachedToken, 
  googleDocsSignOut,
  ProjectBriefDetails 
} from '../utils/googleDocs';
import { User as FirebaseUser } from 'firebase/auth';

interface GoogleDocsSubmissionProps {
  onAddAuditLog: (action: string, operator: string, role: string) => void;
  onTriggerNotification: (message: string, type: 'success' | 'info' | 'error') => void;
  currentUser: { name: string; email: string; role: string };
  onClose?: () => void;
}

export default function GoogleDocsSubmission({
  onAddAuditLog,
  onTriggerNotification,
  currentUser,
  onClose
}: GoogleDocsSubmissionProps) {
  const [googleUser, setGoogleUser] = useState<FirebaseUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [createdDocUrl, setCreatedDocUrl] = useState<string | null>(null);
  const [createdDocId, setCreatedDocId] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  // Form details states pre-filled with high-quality default content
  const [problemStatement, setProblemStatement] = useState(
    "Traditional municipal reporting channels (phone calls, emails, paper forms) are slow, non-transparent, and lack verification. Citizens are left in the dark about their tickets, and local authorities are overwhelmed by manual triage bottlenecks, poor data quality, and incorrect department routing."
  );
  const [solutionOverview, setSolutionOverview] = useState(
    "CivicPulse AI is an AI-powered real-time civic engagement and resolution routing platform. It bridges the public and city agencies by transforming user-submitted photos of issues (such as potholes, leaks, or power outages) into actionable tickets using Gemini's multimodal analysis. The AI automatically classifies the issue, determines severity, and generates an actionable work plan. The system places reports onto an interactive Leaflet map and routes them to appropriate departments. Dispatchers can manage tasks, and citizens can engage in a live chat with division officers to stay updated."
  );
  
  // Custom list states
  const [keyFeatures, setKeyFeatures] = useState<string[]>([
    "Multimodal AI Analysis: Automated classification, severity grading, and resolution workflow generation using Gemini-3.5-flash.",
    "Real-Time Geospatial Map: Interactive Leaflet spatial distribution map showing active tickets with category-colored markers.",
    "Two-Way Communication Hub: Integrated message center allowing citizens to chat directly with active municipal officers on active issues.",
    "Multi-Role Interface: Customized dashboards for Citizens (reporting & feedback), Division Officers (status management), and Admins (database cleanup).",
    "Gamification & Leaderboard: Encourages citizen participation with verified points and community impact badges."
  ]);

  const [technologiesUsed, setTechnologiesUsed] = useState<string[]>([
    "React 18 & Vite (Client)",
    "Tailwind CSS (Visual Design)",
    "Node.js & Express.js (API Server)",
    "Framer Motion (Transitions)",
    "Leaflet Map Widget (Geospatial Pins)"
  ]);

  const [googleTechUtilized, setGoogleTechUtilized] = useState<string[]>([
    "Gemini API (Gemini 3.5 Flash) - Multimodal diagnostic analysis & auto-triage routing",
    "Google Workspace APIs (Docs & Drive) - Programmatic project export & storage",
    "Google Cloud Run - Server-side deployment of the compiled build",
    "Google Firestore Database - Secure real-time persistence layer"
  ]);

  // Handle addition of item
  const handleAddItem = (type: 'feature' | 'tech' | 'gtech', value: string) => {
    if (!value.trim()) return;
    if (type === 'feature') {
      setKeyFeatures([...keyFeatures, value]);
    } else if (type === 'tech') {
      setTechnologiesUsed([...technologiesUsed, value]);
    } else {
      setGoogleTechUtilized([...googleTechUtilized, value]);
    }
  };

  // Handle deletion of item
  const handleRemoveItem = (type: 'feature' | 'tech' | 'gtech', index: number) => {
    if (type === 'feature') {
      setKeyFeatures(keyFeatures.filter((_, i) => i !== index));
    } else if (type === 'tech') {
      setTechnologiesUsed(technologiesUsed.filter((_, i) => i !== index));
    } else {
      setGoogleTechUtilized(googleTechUtilized.filter((_, i) => i !== index));
    }
  };

  // Auth state listener
  useEffect(() => {
    const unsubscribe = initGoogleDocsAuth(
      (user, token) => {
        setGoogleUser(user);
        setAccessToken(token);
      },
      () => {
        setGoogleUser(null);
        setAccessToken(null);
      }
    );
    return () => unsubscribe();
  }, []);

  const handleGoogleSignIn = async () => {
    setIsAuthenticating(true);
    try {
      const res = await signInWithGoogleDocs();
      if (res) {
        setGoogleUser(res.user);
        setAccessToken(res.accessToken);
        onTriggerNotification("Google Workspace connection successful!", "success");
        onAddAuditLog("Connected Google Workspace account for document export", currentUser.name, currentUser.role);
      }
    } catch (err: any) {
      console.error(err);
      onTriggerNotification(err.message || "Failed to sign in with Google.", "error");
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleGoogleSignOut = async () => {
    try {
      await googleDocsSignOut();
      setGoogleUser(null);
      setAccessToken(null);
      onTriggerNotification("Disconnected Google Workspace.", "info");
    } catch (err) {
      console.error(err);
    }
  };

  const handleExportDoc = async () => {
    if (!accessToken) {
      onTriggerNotification("Please connect your Google account first.", "error");
      return;
    }

    setIsExporting(true);
    setCreatedDocUrl(null);
    setCreatedDocId(null);

    const details: ProjectBriefDetails = {
      problemStatement,
      solutionOverview,
      keyFeatures,
      technologiesUsed,
      googleTechUtilized
    };

    try {
      const result = await createGoogleDocBrief(accessToken, details);
      setCreatedDocId(result.documentId);
      setCreatedDocUrl(result.url);
      
      onTriggerNotification("Successfully submitted project details to Google Docs!", "success");
      onAddAuditLog(
        `Created and submitted project brief document (ID: ${result.documentId})`, 
        currentUser.name, 
        currentUser.role
      );
    } catch (err: any) {
      console.error(err);
      onTriggerNotification(err.message || "Error exporting project details.", "error");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="bg-gradient-to-br from-indigo-50/40 via-white to-slate-50 border border-slate-200 rounded-3xl p-6 sm:p-8 text-left space-y-6 shadow-md shadow-slate-100 relative overflow-hidden">
      {/* Absolute floating ambient graphics */}
      <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-100/30 rounded-full filter blur-3xl pointer-events-none -z-10" />
      <div className="absolute bottom-0 left-0 w-40 h-40 bg-purple-100/20 rounded-full filter blur-3xl pointer-events-none -z-10" />

      {/* Header Banner */}
      <div className="border-b border-slate-200/60 pb-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-indigo-100 text-indigo-700 rounded-lg text-xs font-bold uppercase tracking-wider font-mono">
              Workspace Submission Portal
            </span>
          </div>
          <h2 className="text-xl font-extrabold text-slate-800 tracking-tight font-display flex items-center gap-2.5">
            <FileText className="w-6 h-6 text-indigo-600" />
            Hackathon Project Brief Submission
          </h2>
          <p className="text-xs text-slate-500 font-medium max-w-2xl">
            Submit your finalized project brief directly to Google Docs and Google Drive. This programmatically generates a beautifully formatted, stylized document in your Google Workspace using live project data.
          </p>
        </div>
        
        {onClose && (
          <button 
            onClick={onClose}
            className="self-start md:self-center px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold transition cursor-pointer"
          >
            Back to Dashboard
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: Google Auth & Actions Console (Col span 4) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-sm">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">
              Google Workspace Account
            </h3>

            {!googleUser ? (
              <div className="space-y-3">
                <div className="p-3 bg-slate-50 border border-slate-150 rounded-xl space-y-1">
                  <p className="text-xs font-bold text-slate-700">Account Authorization Required</p>
                  <p className="text-[10px] text-slate-400 leading-normal">
                    Securely connect your Google Drive and Docs account with this application to enable live file creations.
                  </p>
                </div>
                
                <button
                  onClick={handleGoogleSignIn}
                  disabled={isAuthenticating}
                  className="w-full flex items-center justify-center gap-3 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-bold text-xs rounded-xl shadow-md transition active:scale-[0.98] cursor-pointer"
                >
                  {isAuthenticating ? (
                    <span className="animate-pulse">Connecting...</span>
                  ) : (
                    <>
                      <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                        <path d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.114-5.136 4.114-3.555 0-6.437-2.882-6.437-6.437 0-3.555 2.882-6.437 6.437-6.437 1.483 0 2.843.511 3.935 1.353l3.056-3.056C19.034 2.127 15.86 1 12.24 1 6.033 1 1 6.033 1 12.24s5.033 11.24 11.24 11.24c5.783 0 10.603-4.114 10.603-10.603 0-.648-.068-1.216-.182-1.592H12.24z"/>
                      </svg>
                      Connect Google Workspace
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-3 bg-emerald-50/50 border border-emerald-100 rounded-xl flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center text-xs font-bold">
                      {googleUser.displayName ? googleUser.displayName[0] : 'G'}
                    </div>
                    <div className="min-w-0 text-left leading-tight">
                      <p className="text-xs font-bold text-slate-800 truncate">
                        {googleUser.displayName || 'Authorized Account'}
                      </p>
                      <p className="text-[10px] text-slate-400 truncate">
                        {googleUser.email}
                      </p>
                    </div>
                  </div>
                  <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0" />
                </div>

                <div className="space-y-2">
                  <button
                    onClick={handleExportDoc}
                    disabled={isExporting}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-bold text-xs rounded-xl shadow-md transition active:scale-[0.98] cursor-pointer"
                  >
                    {isExporting ? (
                      <span className="animate-pulse">Building Document...</span>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 text-amber-300 animate-bounce" />
                        Submit & Create Google Doc
                      </>
                    )}
                  </button>

                  <button
                    onClick={handleGoogleSignOut}
                    className="w-full text-center py-2 text-[10px] font-bold text-slate-400 hover:text-red-500 flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Disconnect Google Account
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Dynamic Export Result Section */}
          {createdDocUrl && (
            <div className="bg-indigo-600 text-white border border-indigo-700 rounded-2xl p-5 space-y-4 shadow-lg animate-fade-in text-left">
              <div className="flex items-start gap-3">
                <div className="bg-white/15 p-2 rounded-xl">
                  <FolderOpen className="w-5 h-5 text-indigo-100" />
                </div>
                <div>
                  <h4 className="font-bold text-xs uppercase tracking-wider text-indigo-200">Google Doc Created</h4>
                  <p className="font-bold text-sm mt-0.5 leading-tight text-white">CivicPulse Brief Submitted</p>
                  <p className="text-[10px] text-indigo-100 mt-1 leading-normal font-medium">
                    The structured, styled document has been initialized in your Google Drive.
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <a
                  href={createdDocUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full bg-white text-indigo-700 hover:bg-indigo-50 font-bold text-xs py-2.5 rounded-xl shadow flex items-center justify-center gap-2 transition"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Open Document
                </a>
                <p className="text-[9px] text-indigo-200 text-center font-mono">
                  ID: {createdDocId?.substring(0, 16)}...
                </p>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Interactive Brief Editing Suite (Col span 8) */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wide flex items-center gap-2">
              <FileEdit className="w-4 h-4 text-indigo-500" />
              Document Compilation Details
            </h3>
            
            <button
              onClick={() => setIsEditing(!isEditing)}
              className={`px-3 py-1 rounded-lg border text-[10px] font-bold transition cursor-pointer ${
                isEditing 
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-700' 
                  : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-600'
              }`}
            >
              {isEditing ? 'Finish Adjustments' : 'Modify content details'}
            </button>
          </div>

          <div className="space-y-4 max-h-[480px] overflow-y-auto pr-2">
            
            {/* Section 1: Problem Statement */}
            <div className="space-y-1.5 text-left">
              <label className="text-[11px] font-bold text-indigo-600 tracking-wider uppercase font-mono">
                1. Selected Problem Statement
              </label>
              {isEditing ? (
                <textarea
                  value={problemStatement}
                  onChange={(e) => setProblemStatement(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl p-3 text-xs text-slate-700 leading-relaxed focus:ring-2 focus:ring-indigo-100 focus:outline-none min-h-[80px]"
                />
              ) : (
                <p className="text-xs text-slate-600 leading-relaxed bg-slate-50/50 border border-slate-100 p-3 rounded-xl font-medium">
                  {problemStatement}
                </p>
              )}
            </div>

            {/* Section 2: Solution Overview */}
            <div className="space-y-1.5 text-left">
              <label className="text-[11px] font-bold text-indigo-600 tracking-wider uppercase font-mono">
                2. Solution Overview
              </label>
              {isEditing ? (
                <textarea
                  value={solutionOverview}
                  onChange={(e) => setSolutionOverview(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl p-3 text-xs text-slate-700 leading-relaxed focus:ring-2 focus:ring-indigo-100 focus:outline-none min-h-[110px]"
                />
              ) : (
                <p className="text-xs text-slate-600 leading-relaxed bg-slate-50/50 border border-slate-100 p-3 rounded-xl font-medium">
                  {solutionOverview}
                </p>
              )}
            </div>

            {/* Section 3: Key Features */}
            <div className="space-y-2 text-left">
              <label className="text-[11px] font-bold text-indigo-600 tracking-wider uppercase font-mono">
                3. Key Features
              </label>
              
              <div className="space-y-1.5">
                {keyFeatures.map((feat, index) => (
                  <div key={index} className="flex items-start justify-between gap-3 p-2.5 bg-slate-50/50 border border-slate-100 rounded-xl">
                    <p className="text-xs text-slate-600 leading-relaxed font-medium">
                      • {feat}
                    </p>
                    {isEditing && (
                      <button
                        onClick={() => handleRemoveItem('feature', index)}
                        className="text-[10px] text-red-500 font-bold hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {isEditing && (
                <form 
                  onSubmit={(e) => {
                    e.preventDefault();
                    const input = (e.target as any).elements.newFeature;
                    handleAddItem('feature', input.value);
                    input.value = '';
                  }}
                  className="flex gap-2"
                >
                  <input
                    name="newFeature"
                    placeholder="Describe a key feature..."
                    className="flex-1 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                  <button 
                    type="submit"
                    className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Add
                  </button>
                </form>
              )}
            </div>

            {/* Section 4: Technologies Used */}
            <div className="space-y-2 text-left">
              <label className="text-[11px] font-bold text-indigo-600 tracking-wider uppercase font-mono">
                4. Technologies Used
              </label>

              <div className="space-y-1.5">
                {technologiesUsed.map((tech, index) => (
                  <div key={index} className="flex items-start justify-between gap-3 p-2.5 bg-slate-50/50 border border-slate-100 rounded-xl">
                    <p className="text-xs text-slate-600 leading-relaxed font-medium">
                      • {tech}
                    </p>
                    {isEditing && (
                      <button
                        onClick={() => handleRemoveItem('tech', index)}
                        className="text-[10px] text-red-500 font-bold hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {isEditing && (
                <form 
                  onSubmit={(e) => {
                    e.preventDefault();
                    const input = (e.target as any).elements.newTech;
                    handleAddItem('tech', input.value);
                    input.value = '';
                  }}
                  className="flex gap-2"
                >
                  <input
                    name="newTech"
                    placeholder="Add a technology..."
                    className="flex-1 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                  <button 
                    type="submit"
                    className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Add
                  </button>
                </form>
              )}
            </div>

            {/* Section 5: Google Technologies */}
            <div className="space-y-2 text-left">
              <label className="text-[11px] font-bold text-indigo-600 tracking-wider uppercase font-mono">
                5. Google Technologies Utilized
              </label>

              <div className="space-y-1.5">
                {googleTechUtilized.map((gtech, index) => (
                  <div key={index} className="flex items-start justify-between gap-3 p-2.5 bg-slate-50/50 border border-slate-100 rounded-xl">
                    <p className="text-xs text-slate-600 leading-relaxed font-medium">
                      • {gtech}
                    </p>
                    {isEditing && (
                      <button
                        onClick={() => handleRemoveItem('gtech', index)}
                        className="text-[10px] text-red-500 font-bold hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {isEditing && (
                <form 
                  onSubmit={(e) => {
                    e.preventDefault();
                    const input = (e.target as any).elements.newGTech;
                    handleAddItem('gtech', input.value);
                    input.value = '';
                  }}
                  className="flex gap-2"
                >
                  <input
                    name="newGTech"
                    placeholder="Add a Google technology..."
                    className="flex-1 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                  <button 
                    type="submit"
                    className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Add
                  </button>
                </form>
              )}
            </div>

          </div>
        </div>

      </div>

    </div>
  );
}
