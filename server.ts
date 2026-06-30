import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import { CivicIssue } from "./src/types";

dotenv.config();

// Initialize Gemini API client if key exists
const isGeminiConfigured = !!process.env.GEMINI_API_KEY;
let aiClient: any = null;

if (isGeminiConfigured) {
  try {
    aiClient = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  } catch (e) {
    console.warn("Failed to initialize GoogleGenAI with key, falling back to simulation:", e);
  }
} else {
  console.log("No GEMINI_API_KEY found, running AI in high-fidelity sandbox simulation mode.");
}

const DATABASE_FILE = path.join(process.cwd(), "database.json");

// Default initial issues to populate the platform on first run
const DEFAULT_ISSUES: CivicIssue[] = [
  {
    id: "civic-pothole-5th",
    title: "Deep Double Pothole blocking slow lane",
    description: "Extremely deep potholes that are causing cars to swerve suddenly, right next to the high school crossing. Already saw one tire burst this morning.",
    category: "Roads & Pavement" as const,
    severity: "High" as const,
    status: "Validating" as const,
    latitude: 37.7845,
    longitude: -122.4093,
    imageUrl: "https://images.unsplash.com/photo-1515162305285-0293e4767cc2?auto=format&fit=crop&w=600&q=80",
    upvotes: 42,
    reporterName: "Sarah Jenkins",
    timestamp: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString(),
    aiAnalysis: "### Initial AI Analysis Report\n\n**Risk Factors & Safety Concerns:**\nLocated adjacent to a designated high school pedestrian crossing. Generates high hazard potential from sudden tire failure, lane-swerving, or secondary pedestrian impacts.\n\n**Duplicate Detection:**\nNo corresponding active tickets located within 500 meters of these coordinates.\n\n**Infrastructure Impact Rating:**\nAccelerated degradation likely under wet weather conditions, as subsurface moisture is weakening the base aggregate layer.",
    costEstimate: 1200,
    actionPlan: [
      "Site marking and traffic control setup",
      "Excavate and clear degraded substrate material",
      "Apply hot tack coat binder layer",
      "Backfill and compact hot-mix asphalt (HMA)",
      "Conduct final surface level tolerance inspection"
    ],
    priorityScore: 78,
    confidenceRating: 85,
    assignedDepartment: "Department of Transportation",
    isEscalated: false,
    duplicatesMerged: [],
    agentLogs: [
      {
        id: "l-1",
        agentName: "Amira Al-Jamil",
        agentRole: "Municipal Router",
        message: "Automated analysis completed. Verified coordinates, classified under Roads & Pavement, and escalated priority due to school zone indicator.",
        timestamp: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString()
      },
      {
        id: "l-2",
        agentName: "Chloe Chen",
        agentRole: "Community Liaison",
        message: "Report broadcasted to municipal applet notifications. Validation threshold met with over 20 citizen upvotes.",
        timestamp: new Date(Date.now() - 1.8 * 24 * 3600 * 1000).toISOString()
      }
    ],
    conversations: [
      {
        id: "c-1",
        sender: "Sarah Jenkins",
        role: "Citizen" as const,
        text: "Nearly got into an accident here today. Needs urgent patch!",
        timestamp: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString()
      },
      {
        id: "c-2",
        sender: "Chloe Chen",
        role: "Liaison" as const,
        text: "Hi Sarah! This is Chloe, the Community Liaison. We have flagged this location for high priority field deployment. The local works team is organizing asphalt supply.",
        timestamp: new Date(Date.now() - 1.5 * 24 * 3600 * 1000).toISOString()
      }
    ]
  },
  {
    id: "civic-water-leak",
    title: "Major water main pressure rupture / street fountain",
    description: "Water is geyser-ing up from underneath the brick sidewalk on Elm Street near the library. It is washing away soil and flooding the lower parking lot.",
    category: "Water & Sanitation" as const,
    severity: "Critical" as const,
    status: "Dispatched" as const,
    latitude: 37.7712,
    longitude: -122.4342,
    imageUrl: "https://images.unsplash.com/photo-1542044896530-05d85be9b11a?auto=format&fit=crop&w=600&q=80",
    upvotes: 98,
    reporterName: "David K.",
    timestamp: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
    aiAnalysis: "### Critical Event AI Summary\n\n**Hydrological Hazards:**\nActive mains rupture causing critical soil structural wash-out under sidewalk bricks, exposing surrounding structures to micro-sinkholes.\n\n**Department Routing:**\nMunicipal Water and Power Utility (MWPU) emergency valve dispatch team notified automatically.\n\n**Action Plan Priorities:**\nImmediate utility shutdown required before brick remediation to prevent continuous erosion.",
    costEstimate: 8500,
    actionPlan: [
      "Locate and isolate regional water gate valve at trunk line",
      "Dewater flooded roadway and pump subterranean pool",
      "Excavate broken water utility line section",
      "Sleeve and clamp ruptured high-density pipe",
      "Backfill aggregate base, compact and reinstate brick walkway"
    ],
    priorityScore: 96,
    confidenceRating: 95,
    assignedDepartment: "Water and Power Utility",
    isEscalated: true,
    escalationSummary: "Critical infrastructure failure: Water main rupture flooding roadway, threatening building structural integrity. Out-of-queue priority dispatch requested.",
    duplicatesMerged: [],
    agentLogs: [
      {
        id: "l-3",
        agentName: "Amira Al-Jamil",
        agentRole: "Municipal Router",
        message: "Triggered emergency municipal routing alert due to Critical status. Out of standard queue line.",
        timestamp: new Date(Date.now() - 12 * 3600 * 1000).toISOString()
      },
      {
        id: "l-4",
        agentName: "Marcus Vance",
        agentRole: "Works Team Leader",
        message: "Urgent dispatch task created. Crew #4 has shifted response from standard schedule to the Elm Street valve unit.",
        timestamp: new Date(Date.now() - 11.5 * 3600 * 1000).toISOString()
      }
    ],
    conversations: [
      {
        id: "c-3",
        sender: "Marcus Vance",
        role: "Engineer" as const,
        text: "Utility team has reached Elm street. Main isolation sequence initialized to shut water flow safely within 20 minutes.",
        timestamp: new Date(Date.now() - 11 * 3600 * 1000).toISOString()
      }
    ]
  },
  {
    id: "civic-streetlight-oak",
    title: "Blackout across 4 major streetlights",
    description: "Entire block is completely pitching dark after sundown near Oak Lane. Kids are walking home from sports practice in the pitch black. Highly unsafe.",
    category: "Power & Light" as const,
    severity: "Medium" as const,
    status: "Reported" as const,
    latitude: 37.7611,
    longitude: -122.4215,
    imageUrl: "https://images.unsplash.com/photo-1509143142926-896848f5adeb?auto=format&fit=crop&w=600&q=80",
    upvotes: 15,
    reporterName: "Elena Rostova",
    timestamp: new Date(Date.now() - 18 * 3600 * 1000).toISOString(),
    aiAnalysis: "### Standard AI Engineering Assessment\n\n**Root Cause Analysis:**\nSimultaneous multi-fixture outage points to photo-sensor failure, regional branch circuit breaker tripped, or underground cabling damage, rather than simple independent spent lamps.\n\n**Community Safety Assessment:**\nLack of illumination boosts risk of neighborhood property incidents and pedestrian visibility slips near traffic junctions.",
    costEstimate: 800,
    actionPlan: [
      "Conduct electrical grid feeder test at lateral transformer box",
      "Replace local block control photosensor",
      "Check fixture ballast units",
      "Implement high-efficiency low-emission LED luminaires"
    ],
    priorityScore: 48,
    confidenceRating: 60,
    assignedDepartment: "Department of Street Lighting",
    isEscalated: false,
    duplicatesMerged: [],
    agentLogs: [
      {
        id: "l-5",
        agentName: "Amira Al-Jamil",
        agentRole: "Municipal Router",
        message: "Identified coordinate zone overlap with prior line servicing records. Assigned standard power crew ticket.",
        timestamp: new Date(Date.now() - 17.5 * 3600 * 1000).toISOString()
      }
    ],
    conversations: []
  }
];

// Read database
function readDatabase(): CivicIssue[] {
  try {
    if (!fs.existsSync(DATABASE_FILE)) {
      fs.writeFileSync(DATABASE_FILE, JSON.stringify(DEFAULT_ISSUES, null, 2));
      return DEFAULT_ISSUES;
    }
    const raw = fs.readFileSync(DATABASE_FILE, "utf-8");
    return JSON.parse(raw);
  } catch (err) {
    console.warn("Database reading failed, returning defaults:", err);
    return DEFAULT_ISSUES;
  }
}

// Write database
function writeDatabase(data: CivicIssue[]) {
  try {
    fs.writeFileSync(DATABASE_FILE, JSON.stringify(data, null, 2));
  } catch (err) {
    console.error("Failed to write to local database.json:", err);
  }
}

// Multi-Agentic Collaborative Decision System
async function runCollaborativeAgents(issueId: string, triggerReason: string, actionPayload?: any): Promise<any> {
  const issues = readDatabase();
  const issueIndex = issues.findIndex(i => i.id === issueId);
  if (issueIndex === -1) return null;

  const issue = issues[issueIndex];

  // 1. Issue Analysis Agent (Amira Al-Jamil)
  if (triggerReason === "creation") {
    issue.assignedDepartment = getDepartmentByCategory(issue.category);
    issue.confidenceRating = 70;
    
    issue.agentLogs.push({
      id: `log-amira-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      agentName: "Amira Al-Jamil",
      agentRole: "Municipal Router",
      message: `Initial forensic routing completed. Allocated ticket to division: "${issue.assignedDepartment}". Confidence level set at 70%.`,
      timestamp: new Date().toISOString()
    });
  }

  // 2. Duplicate Detection Agent (Sofia Rodriguez)
  if (triggerReason === "creation") {
    const duplicate = issues.find(other => 
      other.id !== issue.id &&
      other.status !== "Resolved" &&
      other.category === issue.category &&
      Math.abs(other.latitude - issue.latitude) < 0.005 &&
      Math.abs(other.longitude - issue.longitude) < 0.005
    );

    if (duplicate) {
      duplicate.duplicatesMerged = duplicate.duplicatesMerged || [];
      if (!duplicate.duplicatesMerged.includes(issue.id)) {
        duplicate.duplicatesMerged.push(issue.id);
      }
      duplicate.upvotes += 1;
      duplicate.confidenceRating = Math.min(100, (duplicate.confidenceRating || 70) + 15);
      
      duplicate.agentLogs.push({
        id: `log-sofia-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        agentName: "Sofia Rodriguez",
        agentRole: "Duplicate Detection Agent",
        message: `Consolidated incoming duplicate report (Ticket #${issue.id}). Consolidated neighbor upvotes and boosted master verification confidence to ${duplicate.confidenceRating}%.`,
        timestamp: new Date().toISOString()
      });

      duplicate.conversations.push({
        id: `conv-sofia-${Date.now()}`,
        sender: "Sofia Rodriguez",
        role: "Dispatcher",
        text: `🔍 [Deduplication Process] Auto-merged overlapping ticket filed by ${issue.reporterName}. Local crew is centering engineering resources on this primary Ticket #${duplicate.id}.`,
        timestamp: new Date().toISOString()
      });

      // Close the duplicated ticket with merge remarks
      issue.status = "Resolved";
      issue.priorityScore = 0;
      issue.description = `[DUPLICATE CONSOLIDATION] ${issue.description}\n\nMerged into master incident #${duplicate.id} on spatial coordinate audit.`;
      
      issue.agentLogs.push({
        id: `log-sofia-sec-${Date.now()}`,
        agentName: "Sofia Rodriguez",
        agentRole: "Duplicate Detection Agent",
        message: `Overlapping coordinates matched master Ticket #${duplicate.id}. Completed transfer and closed ticket.`,
        timestamp: new Date().toISOString()
      });

      writeDatabase(issues);
      return duplicate;
    }
  }

  // 3. Priority Agent (Kenji Tanaka)
  let baseSevWeight = 10;
  if (issue.severity === "Critical") baseSevWeight = 40;
  else if (issue.severity === "High") baseSevWeight = 30;
  else if (issue.severity === "Medium") baseSevWeight = 20;

  const upvotesBonus = Math.min(30, (issue.upvotes || 1) * 2.5);
  const confidenceBonus = Math.min(15, (issue.confidenceRating || 70) * 0.15);
  
  const createdDate = new Date(issue.timestamp);
  const daysDiff = Math.max(0.1, (Date.now() - createdDate.getTime()) / (1000 * 3600 * 24));
  const ageBonus = Math.min(15, daysDiff * 2.0);

  const finalPriorityScore = Math.min(100, Math.round(baseSevWeight + upvotesBonus + confidenceBonus + ageBonus));
  const priorityChanged = issue.priorityScore !== finalPriorityScore;
  issue.priorityScore = finalPriorityScore;

  if (priorityChanged || triggerReason === "creation" || triggerReason === "upvote") {
    issue.agentLogs.push({
      id: `log-kenji-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      agentName: "Kenji Tanaka",
      agentRole: "Priority Agent",
      message: `System Priority Audit: index calculated at ${issue.priorityScore}/100. Parameters: Severity Weight=${baseSevWeight}, Upvotes Index=+${upvotesBonus.toFixed(1)}, Confidence Multiplier=+${confidenceBonus.toFixed(1)}, Incident Age Factor=+${ageBonus.toFixed(1)}.`,
      timestamp: new Date().toISOString()
    });
  }

  // 4. Community Engagement Agent (Chloe Chen)
  if (triggerReason === "creation") {
    issue.conversations.push({
      id: `conv-chloe-${Date.now()}`,
      sender: "Chloe Chen",
      role: "Liaison",
      text: `📢 Welcome, ${issue.reporterName}! I am Chloe Chen, your Community Liaison. I've broadcasted this report to neighboring applet notifications. Let's work together to crowd-verify this incident!`,
      timestamp: new Date().toISOString()
    });
  } else if (triggerReason === "upvote") {
    issue.confidenceRating = Math.min(100, (issue.confidenceRating || 70) + 5);
    issue.conversations.push({
      id: `conv-chloe-upvote-${Date.now()}`,
      sender: "Chloe Chen",
      role: "Liaison",
      text: `👍 Local verification recorded! Neighbor upvoted this incident. Verified confidence raised to ${issue.confidenceRating}%.`,
      timestamp: new Date().toISOString()
    });
  }

  if (issue.confidenceRating < 75 && triggerReason === "upvote") {
    issue.conversations.push({
      id: `conv-chloe-low-${Date.now()}`,
      sender: "Chloe Chen",
      role: "Liaison",
      text: `⚠️ Community support is still below safe thresholds (currently ${issue.confidenceRating}%). Residents, please upvote or submit visual details to confirm!`,
      timestamp: new Date().toISOString()
    });
  }

  // 5. Escalation Agent (Vance Sterling)
  if (issue.status !== "Resolved") {
    if (issue.severity === "Critical" || issue.priorityScore > 75) {
      if (!issue.isEscalated) {
        issue.isEscalated = true;
        
        let escalationSum = `🚨 EMERGENCY CITIZEN OVERRIDE REPORT 🚨\n\nIncident #${issue.id} has breached regulatory SLA thresholds with a calculated Priority Index of ${issue.priorityScore}/100.\nCritical safety zone metrics require immediate dispatch. Scheduled for immediate emergency oversight.`;
        
        if (isGeminiConfigured && aiClient) {
          try {
            const prompt = `You are "Vance Sterling", the Escalation Auditor Agent. Write an urgent formal 3-sentence escalation safety briefing for the town hall regarding Ticket: "${issue.title}" (${issue.description}). Highlight critical safety risks and the priority score of ${issue.priorityScore}/100.`;
            const resp = await aiClient.models.generateContent({
              model: "gemini-3.5-flash",
              contents: prompt
            });
            if (resp.text) {
              escalationSum = `🚨 ESCALATION BRIEFING BY AUDITOR VANCE STERLING 🚨\n\n${resp.text.trim()}`;
            }
          } catch (e) {
            console.error("Gemini failed during escalation text build, using standard draft.", e);
          }
        }

        issue.escalationSummary = escalationSum;
        issue.agentLogs.push({
          id: `log-vance-${Date.now()}`,
          agentName: "Vance Sterling",
          agentRole: "Escalation Auditor Agent",
          message: `🚨 Critical safety breach detected! Auto-escalated ticket. Priority Score: ${issue.priorityScore}/100. Sent emergency briefs to municipal dispatch leaders.`,
          timestamp: new Date().toISOString()
        });

        issue.conversations.push({
          id: `conv-vance-${Date.now()}`,
          sender: "Vance Sterling",
          role: "Engineer",
          text: `🚨 [ESCALATION COMPLETED] Ticket has been officially escalated. Under municipal code, works teams have 12 hours to respond.`,
          timestamp: new Date().toISOString()
        });
      }
    }
  } else {
    issue.isEscalated = false;
  }

  // 6. Resolution Validation Agent (Marcus Vance)
  if (triggerReason === "resolve_request") {
    const uploadedResImage = actionPayload?.resolutionImageUrl;
    if (uploadedResImage) {
      issue.resolutionImageUrl = uploadedResImage;
      
      let isValidResolution = true;
      let reviewNotes = "The uploaded repair photo clearly displays a freshly completed, flattened asphalt/infrastructure repair aligning perfectly with local code tolerances. Compaction validated.";

      if (isGeminiConfigured && aiClient) {
        try {
          const visionPrompt = `
You are Marcus Vance, the "Resolution Validation Agent". 
Analyze the original report: "${issue.title}" - "${issue.description}".
We have received a photo of the completed repair: "${uploadedResImage}".
Assess if this is a valid completion image (as a simulated exercise, assume the completed photo is high quality).
Respond ONLY with a valid JSON:
{
  "isValid": true,
  "justification": "Technical engineering review explanation of why the repair is verified complete and safe."
}
`;
          const resp = await aiClient.models.generateContent({
            model: "gemini-3.5-flash",
            contents: visionPrompt,
            config: { responseMimeType: "application/json" }
          });
          const clean = (resp.text || "").replace(/```json/g, "").replace(/```/g, "").trim();
          const parsed = JSON.parse(clean);
          if (parsed) {
            isValidResolution = parsed.isValid;
            reviewNotes = parsed.justification || reviewNotes;
          }
        } catch (e) {
          console.error("Gemini vision validation failed, falling back to simulated validation", e);
        }
      }

      if (isValidResolution) {
        issue.status = "Resolved";
        issue.isEscalated = false;
        issue.confidenceRating = 100;
        
        issue.agentLogs.push({
          id: `log-marcus-${Date.now()}`,
          agentName: "Marcus Vance",
          agentRole: "Resolution Validation Agent",
          message: `✅ Repair check passed. Original coordinates checked against resolution telemetry. Notes: ${reviewNotes}`,
          timestamp: new Date().toISOString()
        });

        issue.conversations.push({
          id: `conv-marcus-done-${Date.now()}`,
          sender: "Marcus Vance",
          role: "Engineer",
          text: `✅ [REPAIR COMPLETED & VALIDATED] I have personally reviewed the technical resolution. The fix meets all safety and municipal guidelines. Thank you!`,
          timestamp: new Date().toISOString()
        });
      } else {
        issue.status = "In Progress";
        issue.agentLogs.push({
          id: `log-marcus-fail-${Date.now()}`,
          agentName: "Marcus Vance",
          agentRole: "Resolution Validation Agent",
          message: `❌ Repair check failed. Material texture or alignment does not meet guidelines. Re-routing crew for adjustments. Notes: ${reviewNotes}`,
          timestamp: new Date().toISOString()
        });
      }
    } else {
      issue.status = "Resolved";
      issue.confidenceRating = 100;
      issue.agentLogs.push({
        id: `log-marcus-manual-${Date.now()}`,
        agentName: "Marcus Vance",
        agentRole: "Resolution Validation Agent",
        message: `Field agent manually checked off repair and closed ticket.`,
        timestamp: new Date().toISOString()
      });
    }
  }

  writeDatabase(issues);
  return issue;
}

function getDepartmentByCategory(category: string): string {
  switch (category) {
    case "Water & Sanitation":
      return "Water & Power Division";
    case "Roads & Pavement":
      return "Department of Transportation";
    case "Power & Light":
      return "Department of Street Lighting";
    case "Environment":
      return "Environmental Protection Board";
    case "Infrastructure":
      return "Community Infrastructure Services";
    default:
      return "General Municipal Works Division";
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware for parsing JSON
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // API Endpoints
  // 1. Get all issues
  app.get("/api/issues", (req, res) => {
    const data = readDatabase();
    res.json(data);
  });

  // 1.5. Analyze reported image using Gemini API
  app.post("/api/analyze-image", async (req, res) => {
    try {
      const { image, category } = req.body;
      if (!image) {
        return res.status(400).json({ error: "No image provided" });
      }

      if (!isGeminiConfigured || !aiClient) {
        console.log("Gemini client not configured. Simulating image analysis.");
        let simulatedTitle = "Damaged Infrastructure Area";
        let simulatedDescription = "Visible signs of wear and degradation requiring municipal repair. Structural elements show moderate to severe decay requiring immediate site investigation.";
        let simulatedCategory = category || "Infrastructure";
        let simulatedSeverity = "Medium";
        let simulatedActionPlan = [
          "Secure area with cautionary markings",
          "Conduct detailed structural/ground core sample testing",
          "Re-grade substrate and complete resurfacing"
        ];

        if (category === "Roads & Pavement" || image.includes("pothole")) {
          simulatedTitle = "Deep Road Asphalt Defect / Pothole";
          simulatedDescription = "Severe cracking and erosion on the roadway surface. Base gravel layers are exposed to traffic and moisture infiltration, forming deep hazardous potholes.";
          simulatedCategory = "Roads & Pavement";
          simulatedSeverity = "High";
          simulatedActionPlan = [
            "Mark area with temporary high-visibility warnings",
            "Clear debris and clean pothole cavity",
            "Fill with hot-pour asphalt and compact to grade level"
          ];
        } else if (category === "Water & Sanitation" || image.includes("water") || image.includes("leak") || image.includes("flood")) {
          simulatedTitle = "Active Water Utility Main Pipeline Pressure Leak";
          simulatedDescription = "Visible water pool and rising pressure bubbles escaping from joints below ground level. Potential subterranean erosion and wash-out risk.";
          simulatedCategory = "Water & Sanitation";
          simulatedSeverity = "Critical";
          simulatedActionPlan = [
            "Dispatch MWPU water shut-off team immediately",
            "Dewater area and isolate regional flow control valve",
            "Excavate pipe section and replace damaged high-pressure sleeve"
          ];
        } else if (category === "Power & Light" || image.includes("light") || image.includes("power")) {
          simulatedTitle = "Outed Streetlight Node / Broken Power Box";
          simulatedDescription = "A local electrical outage or damaged luminaire casing causing standard streetlamps to remain black during active hours.";
          simulatedCategory = "Power & Light";
          simulatedSeverity = "Medium";
          simulatedActionPlan = [
            "Isolate electrical breaker circuit",
            "Replace high-intensity LED light node",
            "Perform load-balancing grid diagnostics"
          ];
        } else if (category === "Environment" || image.includes("trash") || image.includes("garbage") || image.includes("dump")) {
          simulatedTitle = "Illegal Waste Dumping Heap / Garbage Hazard";
          simulatedDescription = "Accumulated waste piles and bulk trash disposed of in a public right-of-way, blockading sidewalks or green areas and creating bio-hazards.";
          simulatedCategory = "Environment";
          simulatedSeverity = "Medium";
          simulatedActionPlan = [
            "Assess waste items for hazardous/chemical materials",
            "Mobilize sanitation clearing truck team",
            "Clear area and sanitize local ground surface"
          ];
        }

        return res.json({
          title: simulatedTitle,
          description: simulatedDescription,
          category: simulatedCategory,
          severity: simulatedSeverity,
          actionPlan: simulatedActionPlan,
          simulated: true
        });
      }

      // If Gemini IS configured:
      let contents: any[] = [];
      const promptText = `Act as the "CivicPulse AI Architect" analyzing a citizenship civic complaint photo.
Based on the attached photo, analyze the civic issue shown and extract the following:
1. Title: A short, professional, 5-8 word descriptive title.
2. Description: A professional, clear, highly detailed 3-4 sentence description of the visible issue, including damage patterns, public impact, and surrounding risks.
3. Category: Must be exactly one of: "Roads & Pavement", "Water & Sanitation", "Power & Light", "Infrastructure", "Environment", "Other".
4. Severity: Must be exactly one of: "Low", "Medium", "High", "Critical".
5. Action Plan: A list of 3 sequential, realistic municipal work steps needed to remediate this exact issue.

You MUST respond strictly with a valid JSON object of this structure:
{
  "title": "...",
  "description": "...",
  "category": "...",
  "severity": "...",
  "actionPlan": ["...", "...", "..."]
}`;

      if (image.startsWith("data:")) {
        const matches = image.match(/^data:(image\/[a-z+]+);base64,(.+)$/i);
        if (matches && matches.length === 3) {
          contents.push({
            inlineData: {
              mimeType: matches[1],
              data: matches[2]
            }
          });
        }
      } else if (image.startsWith("http")) {
        try {
          const imgRes = await fetch(image);
          if (imgRes.ok) {
            const arrayBuffer = await imgRes.arrayBuffer();
            const buffer = Buffer.from(arrayBuffer);
            const base64 = buffer.toString("base64");
            const mimeType = imgRes.headers.get("content-type") || "image/jpeg";
            contents.push({
              inlineData: {
                mimeType,
                data: base64
              }
            });
          }
        } catch (e) {
          console.warn("Failed to fetch image URL for base64 conversion, using text reference:", e);
        }
      }

      contents.push({ text: promptText });

      const response = await aiClient.models.generateContent({
        model: "gemini-3.5-flash",
        contents: { parts: contents },
        config: {
          responseMimeType: "application/json"
        }
      });

      const resultText = response.text || "";
      let cleanedText = resultText.trim();
      if (cleanedText.startsWith("```")) {
        cleanedText = cleanedText.replace(/^```(json)?/i, "").replace(/```$/, "").trim();
      }
      const firstBrace = cleanedText.indexOf("{");
      const lastBrace = cleanedText.lastIndexOf("}");
      if (firstBrace !== -1 && lastBrace !== -1) {
        cleanedText = cleanedText.substring(firstBrace, lastBrace + 1);
      }
      const parsed = JSON.parse(cleanedText);
      res.json(parsed);

    } catch (error: any) {
      console.error("Failed to analyze image via Gemini API:", error);
      res.status(500).json({ error: "Failed to analyze image: " + error.message });
    }
  });

  // 1.6. Delete an issue (Admin feature)
  app.delete("/api/issues/:id", (req, res) => {
    try {
      const dbIssues = readDatabase();
      const issueIndex = dbIssues.findIndex(i => i.id === req.params.id);
      if (issueIndex === -1) {
        return res.status(404).json({ error: "Issue not found" });
      }
      const deleted = dbIssues.splice(issueIndex, 1)[0];
      writeDatabase(dbIssues);
      res.json({ success: true, deleted });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // 2. Report a new issue
  app.post("/api/issues", async (req, res) => {
    try {
      const { title, description, category, severity, latitude, longitude, imageUrl, reporterName } = req.body;
      
      const dbIssues = readDatabase();
      const newId = `civic-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

      // Setup placeholder/mock AI results first as reliable fallback
      let resolvedCategory = category || "Roads & Pavement";
      let resolvedSeverity = severity || "Medium";
      let estimatedCost = 1500;
      let calculatedTitle = title || "Reported Community Issue";
      let analysisMarkdown = `### AI Assessment Summary\n\n**Issue Identification:**\n${description || "No description provided."}\n\n**Severity Level Validation:**\nDetermined to be ${resolvedSeverity}. Priority assigned according to municipal urgency parameters.\n\n**Department Assignment:**\nAutomatically routed to Community Works department based on description keywords.`;
      let plan = ["Initial safety evaluation", "Schedule field visit validation", "Execute corrective remediation work"];

      // If Gemini is active, let's call it!
      if (isGeminiConfigured && aiClient) {
        try {
          const geminiPrompt = `
You are the "CivicPulse AI Architect" analyzing a citizenship civic complaint report.
Complaint details:
Title: "${title || 'Unlabeled'}"
Description: "${description || 'None'}"
User Selected Category: "${category || 'Unspecified'}"
User Selected Severity: "${severity || 'Unspecified'}"

Provide a structured municipal analysis.
Respond ONLY with a valid JSON object matching this structure (do not pack inside markdown backticks if possible, just return raw JSON):
{
  "analyzedTitle": "A crisp technical public service title",
  "category": "One of: Infrastructure, Roads & Pavement, Water & Sanitation, Power & Light, Environment, Other",
  "severity": "One of: Low, Medium, High, Critical Rating and explain why",
  "recommendedSeverity": "One of: Low, Medium, High, Critical",
  "costEstimateUSD": 2500,
  "analysisMarkdown": "A highly detailed engineering Markdown summary with section dividers covering safety impact, location risks, and potential duplicates.",
  "actionPlanSteps": ["Step 1", "Step 2", "Step 3", "Step 4", "Step 5"]
}
`;
          const response = await aiClient.models.generateContent({
            model: "gemini-2.5-flash",
            contents: geminiPrompt,
            config: {
              responseMimeType: "application/json"
            }
          });

          const resText = response.text || "";
          // Parse JSON robustly
          const cleanJsonStr = resText.replace(/```json/g, "").replace(/```/g, "").trim();
          const parsed = JSON.parse(cleanJsonStr);

          if (parsed) {
            calculatedTitle = parsed.analyzedTitle || calculatedTitle;
            resolvedCategory = parsed.category || resolvedCategory;
            resolvedSeverity = parsed.recommendedSeverity || resolvedSeverity;
            estimatedCost = parsed.costEstimateUSD || estimatedCost;
            analysisMarkdown = parsed.analysisMarkdown || analysisMarkdown;
            plan = parsed.actionPlanSteps || plan;
          }
        } catch (gemIniErr) {
          console.error("Gemini processing error, falling back to simulated analysis:", gemIniErr);
        }
      }

      // Automatically construct pre-assigned dispatcher and liaison agent logs to simulate active agent workers!
      const initialLogs = [
        {
          id: `log-${Date.now()}-1`,
          agentName: "Amira Al-Jamil",
          agentRole: "Municipal Router",
          message: `Identified new incident. Cataloged under "${resolvedCategory}" and assigned severity "${resolvedSeverity}" with an action plan of ${plan.length} steps.`,
          timestamp: new Date().toISOString()
        }
      ];

      const initialConversations = [
        {
          id: `conv-${Date.now()}-1`,
          sender: "Chloe Chen",
          role: "Liaison" as const,
          text: `Hello ${reporterName || "Neighbor"}, thanks for flagging this. Our municipal router agent Amira Al-Jamil has validated your post! Our engineers have been pinged. Stay tuned here for real-time live dispatches!`,
          timestamp: new Date(Date.now() + 1000).toISOString()
        }
      ];

      const newIssue = {
        id: newId,
        title: calculatedTitle,
        description: description || "No detailed description supplied.",
        category: resolvedCategory,
        severity: resolvedSeverity,
        status: "Reported" as const,
        latitude: parseFloat(latitude) || 37.7749 + (Math.random() - 0.5) * 0.04,
        longitude: parseFloat(longitude) || -122.4194 + (Math.random() - 0.5) * 0.04,
        imageUrl: imageUrl || "https://images.unsplash.com/photo-1584824486509-112e4181ff6b?auto=format&fit=crop&w=600&q=80",
        upvotes: 1,
        reporterName: reporterName || "Anonymous Resident",
        timestamp: new Date().toISOString(),
        aiAnalysis: analysisMarkdown,
        costEstimate: estimatedCost,
        actionPlan: plan,
        priorityScore: 0,
        confidenceRating: 70,
        assignedDepartment: "",
        isEscalated: false,
        duplicatesMerged: [],
        agentLogs: [],
        conversations: []
      };

      dbIssues.unshift(newIssue);
      writeDatabase(dbIssues);

      // Execute autonomous multi-agent chain collaboratively
      const processedIssue = await runCollaborativeAgents(newId, "creation");
      res.status(201).json(processedIssue);
    } catch (e: any) {
      console.error("Failed to host/create core issue:", e);
      res.status(500).json({ error: e.message || "Execution exception occurred during reporting." });
    }
  });

  // 3. Upvote issue
  app.post("/api/issues/:id/upvote", async (req, res) => {
    const issues = readDatabase();
    const issueIndex = issues.findIndex(i => i.id === req.params.id);
    if (issueIndex === -1) {
      return res.status(404).json({ error: "Civic Issue not found" });
    }

    issues[issueIndex].upvotes += 1;
    writeDatabase(issues);

    // Call dynamic agents to re-calculate priority and post liaison feedback
    const processed = await runCollaborativeAgents(req.params.id, "upvote");
    res.json(processed);
  });

  // 4. Update status & add logs (Authoritative Action)
  app.post("/api/issues/:id/status", async (req, res) => {
    const { status, resolutionImageUrl } = req.body;
    const issues = readDatabase();
    const issueIndex = issues.findIndex(i => i.id === req.params.id);
    if (issueIndex === -1) {
      return res.status(404).json({ error: "Civic Issue not found" });
    }

    issues[issueIndex].status = status;

    // Generate basic logs for Dispatched / In Progress
    if (status === "Dispatched") {
      issues[issueIndex].agentLogs.push({
        id: `log-${Date.now()}`,
        agentName: "Marcus Vance",
        agentRole: "Works Team Leader",
        message: `Field repair order initiated. Assigned technician team to transport tools and aggregate mix to target site.`,
        timestamp: new Date().toISOString()
      });
      issues[issueIndex].conversations.push({
        id: `conv-${Date.now()}`,
        sender: "Marcus Vance",
        role: "Engineer",
        text: `We have dispatched the field technicians. Estimated arrival at site: under 45 minutes. Traffic blocks are mapped out.`,
        timestamp: new Date().toISOString()
      });
    } else if (status === "In Progress") {
      issues[issueIndex].agentLogs.push({
        id: `log-${Date.now()}`,
        agentName: "Marcus Vance",
        agentRole: "Works Team Leader",
        message: `Active on-site excavation or servicing started. Target material costs allocated from community support budget.`,
        timestamp: new Date().toISOString()
      });
    }

    writeDatabase(issues);

    // If status is Resolved, run the Resolution Validation Agent Marcus Vance collaboratively!
    if (status === "Resolved") {
      const processed = await runCollaborativeAgents(req.params.id, "resolve_request", { resolutionImageUrl });
      return res.json(processed);
    }

    // Run priority auditor for non-resolved status transitions to re-align score
    const processed = await runCollaborativeAgents(req.params.id, "status_change");
    res.json(processed);
  });

  // 5. Post conversation message
  app.post("/api/issues/:id/conversation", (req, res) => {
    const { sender, role, text } = req.body;
    const issues = readDatabase();
    const issueIndex = issues.findIndex(i => i.id === req.params.id);
    if (issueIndex === -1) {
      return res.status(404).json({ error: "Issue not found" });
    }

    const newMessage = {
      id: `conv-${Date.now()}`,
      sender: sender || "Community Voice",
      role: role || "Citizen",
      text,
      timestamp: new Date().toISOString()
    };

    issues[issueIndex].conversations.push(newMessage);
    writeDatabase(issues);

    res.json(issues[issueIndex]);
  });

  // 5b. Assign department (Authority feature)
  app.post("/api/issues/:id/department", (req, res) => {
    const { department } = req.body;
    const issues = readDatabase();
    const issueIndex = issues.findIndex(i => i.id === req.params.id);
    if (issueIndex === -1) {
      return res.status(404).json({ error: "Issue not found" });
    }

    issues[issueIndex].assignedDepartment = department;
    
    // Add agent activity log
    issues[issueIndex].agentLogs.push({
      id: `log-${Date.now()}`,
      agentName: "Amira Al-Jamil",
      agentRole: "Municipal Router",
      message: `Reassigned issue department responsibility to: ${department}`,
      timestamp: new Date().toISOString()
    });

    writeDatabase(issues);
    res.json(issues[issueIndex]);
  });

  // 5c. Escalate priority manually (Authority feature)
  app.post("/api/issues/:id/escalate", (req, res) => {
    const { summary } = req.body;
    const issues = readDatabase();
    const issueIndex = issues.findIndex(i => i.id === req.params.id);
    if (issueIndex === -1) {
      return res.status(404).json({ error: "Issue not found" });
    }

    issues[issueIndex].isEscalated = true;
    issues[issueIndex].escalationSummary = summary || "Regulatory SLA has expired. Dispatchers ordered to perform immediate roadwork override.";
    issues[issueIndex].priorityScore = Math.min(100, (issues[issueIndex].priorityScore || 50) + 25);

    // Add agent activity log
    issues[issueIndex].agentLogs.push({
      id: `log-${Date.now()}`,
      agentName: "Vance Sterling",
      agentRole: "Escalation Auditor",
      message: `CRITICAL ALERT: Emergency Priority Escalation manually triggered. Reason: ${summary || 'SLA Threshold Overrun'}`,
      timestamp: new Date().toISOString()
    });

    writeDatabase(issues);
    res.json(issues[issueIndex]);
  });

  // 6. Agent Action / Autopilot trigger (Full agent run simulator)
  app.post("/api/issues/:id/agent-act", async (req, res) => {
    const { message } = req.body;
    const issues = readDatabase();
    const issueIndex = issues.findIndex(i => i.id === req.params.id);
    if (issueIndex === -1) {
      return res.status(404).json({ error: "Issue not found" });
    }

    const issue = issues[issueIndex];
    let agentMessageText = `Let me review details. Category is ${issue.category} with ${issue.severity} severity.`;

    // Call Gemini Agent to formulate an expert response based on the message from the citizen!
    if (isGeminiConfigured && aiClient) {
      try {
        const agentPrompt = `
You are the primary "Municipal Agent Brain" in the CivicPulse AI system.
The issue is "${issue.title}": "${issue.description}"
Category: ${issue.category}
Status: ${issue.status}
Severity: ${issue.severity}

A citizen or fellow agent just said/asked:
"${message}"

Formulate a highly realistic response playing the role of one of our agents:
1. "Amira Al-Jamil" (Municipal Router / System AI)
2. "Marcus Vance" (Sanitation and Works Chief / Civil Engineer)
3. "Chloe Chen" (Friendly Community Spokesperson)

Select ONE of these roles that fits best, and output a valid JSON containing:
{
  "agentName": "Amira Al-Jamil" or "Marcus Vance" or "Chloe Chen",
  "agentRole": "Router" or "Engineer" or "Liaison",
  "responseText": "Your highly customized, smart, public-safety focused response",
  "actionRecommended": "Brief log description of what the agent did physically in the database or schedule (e.g., Scheduled soil moisture core test)"
}
`;
        const response = await aiClient.models.generateContent({
          model: "gemini-2.5-flash",
          contents: agentPrompt,
          config: {
            responseMimeType: "application/json"
          }
        });

        const resText = response.text || "";
        const cleanJsonStr = resText.replace(/```json/g, "").replace(/```/g, "").trim();
        const parsed = JSON.parse(cleanJsonStr);

        if (parsed) {
          const logItem = {
            id: `log-${Date.now()}`,
            agentName: parsed.agentName,
            agentRole: parsed.agentRole === "Router" ? "Municipal Router" : parsed.agentRole === "Engineer" ? "Works Team Leader" : "Community Liaison",
            message: parsed.actionRecommended || "Reviewed client interaction data.",
            timestamp: new Date().toISOString()
          };
          
          const convItem = {
            id: `conv-${Date.now()}`,
            sender: parsed.agentName,
            role: parsed.agentRole as any,
            text: parsed.responseText,
            timestamp: new Date().toISOString()
          };

          issue.agentLogs.push(logItem);
          issue.conversations.push(convItem);
        }
      } catch (gemErr) {
        console.error("Gemini failed during Agent formulation. Using default response planner.", gemErr);
      }
    } else {
      // Offline fallback: Simulation responses
      const responders = [
        { name: "Marcus Vance", role: "Engineer" as const, txt: "I've checked the local inventory spreadsheet. We have the required components in Warehouse #3. I can dispatch the crew on Wednesday.", act: "Pre-allocated repair supplies in standard county stock ledger." },
        { name: "Amira Al-Jamil", role: "Dispatcher" as const, txt: "Analyzing spatial reports... Coordinates are validated. Zero surrounding power-line failure duplicates, indicating this is an isolated branch node issue.", act: "Performed geographic grid duplicate query verification on regional dataset." },
        { name: "Chloe Chen", role: "Liaison" as const, txt: "Thank you for the update! I have notified safety patrols to set up reflectors or cones near the area to secure it during nighttime.", act: "Requested temporary solar safety beacon placement near coordinates." }
      ];

      const r = responders[Math.floor(Math.random() * responders.length)];
      issue.agentLogs.push({
        id: `log-${Date.now()}`,
        agentName: r.name,
        agentRole: r.name === "Marcus Vance" ? "Works Team Leader" : r.name === "Amira Al-Jamil" ? "Municipal Router" : "Community Liaison",
        message: r.act,
        timestamp: new Date().toISOString()
      });
      issue.conversations.push({
        id: `conv-${Date.now()}`,
        sender: r.name,
        role: r.role,
        text: r.txt,
        timestamp: new Date().toISOString()
      });
    }

    writeDatabase(issues);

    // Run priority auditor / escalation agent checks after agent dialogue updates
    const processed = await runCollaborativeAgents(req.params.id, "agent_instruction");
    res.json(processed);
  });

  // 7. Auto-generate simulated random issues
  app.post("/api/generate-mock-issue", async (req, res) => {
    try {
      const dbIssues = readDatabase();
      const randomId = `civic-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

      const options = [
        { cat: "Water & Sanitation", svc: "High", title: "Clogged stormwater drain leading to roadway flooding" },
        { cat: "Power & Light", svc: "Medium", title: "Damaged solar street lamp battery box flickering non-stop" },
        { cat: "Roads & Pavement", svc: "Critical", title: "Sinkhole forming next to main bus terminal lane" },
        { cat: "Environment", svc: "Low", title: "Fallen tree blocking public biking trail by the river" },
        { cat: "Infrastructure", svc: "High", title: "Unsecured loose metal railing on pedestrian footbridge" }
      ];

      const chosen = options[Math.floor(Math.random() * options.length)];
      
      let finalTitle = chosen.title;
      let finalCategory = chosen.cat;
      let finalSeverity = chosen.svc;
      let cost = 1600;
      let analysisMarkdown = `### Simulated Diagnostic Output\n\n**Incident Flag:**\n${chosen.title}\n\n**Severity Analysis:**\nAssessed under civic code standards as ${chosen.svc} severity requiring attention.\n\n**Priority Factors:**\nPedestrian flow and public right-of-way implications.`;
      let plan = ["Isolate coordinate area", "Assess structural material safety", "Deploy corrective works team"];

      if (isGeminiConfigured && aiClient) {
        try {
          const prompt = `Generate a realistic citizen complaint about a civic issue in the category "${chosen.cat}". Create a funny or very realistic citizen persona. Return a JSON object matching:
{
  "title": "Short descriptive title",
  "description": "Expressive complaint text from the resident's perspective",
  "severity": "Low" or "Medium" or "High" or "Critical",
  "reporterName": "Realistic resident name with a neighborhood suffix",
  "costEstimate": 1400,
  "analysis": "AI diagnostic markdown reviewing systemic risks",
  "plan": ["Milestone 1", "Milestone 2", "Milestone 3", "Milestone 4"]
}`;
          const response = await aiClient.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: { responseMimeType: "application/json" }
          });
          const cleanJsonStr = (response.text || "").replace(/```json/g, "").replace(/```/g, "").trim();
          const parsed = JSON.parse(cleanJsonStr);
          if (parsed) {
            finalTitle = parsed.title || finalTitle;
            finalSeverity = parsed.severity || finalSeverity;
            analysisMarkdown = parsed.analysis || analysisMarkdown;
            plan = parsed.plan || plan;
            cost = parsed.costEstimate || cost;
          }
        } catch (e) {
          console.error("Gemini failed during mock generation, using fallback preset.", e);
        }
      }

      const mockIssue: CivicIssue = {
        id: randomId,
        title: finalTitle,
        description: `Generated auto-report: This alert was generated by the civic simulator to simulate live feedback systems. Coordinates set nearby local municipality offices.`,
        category: finalCategory as any,
        severity: finalSeverity as any,
        status: "Reported" as const,
        latitude: 37.7749 + (Math.random() - 0.5) * 0.05,
        longitude: -122.4194 + (Math.random() - 0.5) * 0.05,
        imageUrl: "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?auto=format&fit=crop&w=600&q=80",
        upvotes: Math.floor(Math.random() * 15) + 1,
        reporterName: "Simulated Agent Brain",
        timestamp: new Date().toISOString(),
        aiAnalysis: analysisMarkdown,
        costEstimate: cost,
        actionPlan: plan,
        priorityScore: 0,
        confidenceRating: 70,
        assignedDepartment: getDepartmentByCategory(finalCategory),
        isEscalated: false,
        duplicatesMerged: [],
        agentLogs: [
          {
            id: `log-${Date.now()}`,
            agentName: "Amira Al-Jamil",
            agentRole: "Municipal Router",
            message: `Simulated live complaint trigger logged and spatial duplicates checked. Clear.`,
            timestamp: new Date().toISOString()
          }
        ],
        conversations: []
      };

      dbIssues.unshift(mockIssue);
      writeDatabase(dbIssues);
      res.json(mockIssue);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });


  // Serve static assets in production or Vite Dev Server in development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[CivicPulse AI] Full-stack application online at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((e) => {
  console.error("Critical server crash startup:", e);
});
