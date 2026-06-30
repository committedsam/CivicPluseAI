export type CivicCategory = 'Infrastructure' | 'Roads & Pavement' | 'Water & Sanitation' | 'Power & Light' | 'Environment' | 'Other';
export type CivicSeverity = 'Low' | 'Medium' | 'High' | 'Critical';
export type CivicStatus = 'Reported' | 'Validating' | 'Dispatched' | 'In Progress' | 'Resolved';

export type UserRole = 'citizen' | 'authority' | 'admin';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  points: number;
  badges: { id: string; name: string; icon: string; description: string }[];
  reportedCount: number;
  department?: string; // For authorities (e.g. 'Sanitation Division', 'Roads Department')
  dob?: string;
  address?: string;
  phoneNumber?: string;
  isVerified?: boolean;
  earnedProfileCompletionPoints?: boolean;
}

/**
 * 4. Firestore User Schema for RBAC
 * This represents how user accounts are stored and secured in Firestore.
 * Standard path: /users/{uid}
 */
export interface FirestoreUserDocument {
  uid: string;                 // Matches Firebase Authentication UID
  email: string;               // User email address
  displayName: string;         // Full name
  role: UserRole;              // Role determining permissions
  points: number;              // Gamification points (Citizen upvotes / reports)
  badges: string[];            // List of earned badge IDs (e.g., ['pothole_patrol', 'eco_guardian'])
  department?: string;         // Optional department assignment for 'authority' users
  createdAt: string;           // ISO timestamp of registration
  updatedAt: string;           // ISO timestamp of last update
  lastLoginAt: string;         // ISO timestamp of last login
  dob?: string;
  address?: string;
  phoneNumber?: string;
  isVerified?: boolean;
}

export interface AgentLogItem {
  id: string;
  agentName: string;
  agentRole: string;
  message: string;
  timestamp: string;
}

export interface ConversationMessage {
  id: string;
  sender: string;
  role: 'Citizen' | 'Dispatcher' | 'Engineer' | 'Liaison';
  text: string;
  timestamp: string;
}

export interface CivicIssue {
  id: string;
  title: string;
  description: string;
  category: CivicCategory;
  severity: CivicSeverity;
  status: CivicStatus;
  latitude: number;
  longitude: number;
  imageUrl?: string;
  resolutionImageUrl?: string;
  upvotes: number;
  reporterName: string;
  timestamp: string;
  aiAnalysis?: string;
  costEstimate?: number;
  actionPlan?: string[];
  agentLogs: AgentLogItem[];
  conversations: ConversationMessage[];
  priorityScore: number;         // Calculated dynamically out of 100
  confidenceRating: number;      // Community verification confidence rating out of 100
  assignedDepartment: string;    // Assigned municipal division
  isEscalated: boolean;          // High severity overdue trigger state
  escalationSummary?: string;    // Automated escalation review text
  duplicatesMerged: string[];    // Linked duplicate ticket IDs
}

export interface Agent {
  id: string;
  name: string;
  role: string;
  avatar: string;
  description: string;
}
