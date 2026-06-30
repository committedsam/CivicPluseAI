import { UserProfile, UserRole } from '../types';
import { 
  collection, 
  doc, 
  setDoc, 
  deleteDoc, 
  onSnapshot, 
  query, 
  orderBy 
} from 'firebase/firestore';
import { db } from './firebase';

export interface AuthUser extends UserProfile {
  password?: string;
  createdAt?: string;
}

export interface OfficerRequest {
  id: string;
  name: string;
  email: string;
  department: string;
  password?: string;
  timestamp: string;
  status: 'pending' | 'approved' | 'declined';
}

const DEFAULT_BADGES = {
  citizen: [
    { id: "community_voice", name: "Community Voice", icon: "🗣️", description: "Provided feedback on active repairs" }
  ],
  authority: [
    { id: "safety_chief", name: "Safety Chief", icon: "🛡️", description: "Led public safety dispatches" }
  ]
};

const SEED_USERS: AuthUser[] = [
  {
    uid: "user-admin",
    name: "Chief Admin",
    email: "admin@civicpulse.gov",
    password: "admin",
    role: "admin",
    points: 0, // Chief admin doesn't need points
    badges: [
      { id: "architect", name: "Platform Architect", icon: "⚙️", description: "Oversees system health & SLAs" }
    ],
    reportedCount: 12,
    createdAt: new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString()
  },
  {
    uid: "user-sarah",
    name: "Sarah Jenkins",
    email: "sarah@civicpulse.org",
    password: "password",
    role: "citizen",
    points: 400,
    badges: [
      { id: "pothole_patrol", name: "Pothole Patrol", icon: "🪵", description: "Reported or verified 3 pavement cracks" },
      { id: "lightkeeper", name: "Lightkeeper", icon: "💡", description: "Flagged dark road sectors" },
      { id: "eco_advocate", name: "Eco Advocate", icon: "🌿", description: "Initiated neighborhood cleanups" }
    ],
    reportedCount: 4,
    createdAt: new Date(Date.now() - 15 * 24 * 3600 * 1000).toISOString()
  },
  {
    uid: "user-marcus",
    name: "Officer Marcus Vance",
    email: "m.vance@civicville.gov",
    password: "password",
    role: "authority",
    points: 120,
    badges: [
      { id: "safety_chief", name: "Safety Chief", icon: "🛡️", description: "Led 5 public safety dispatches" }
    ],
    reportedCount: 0,
    department: "Department of Transportation",
    createdAt: new Date(Date.now() - 10 * 24 * 3600 * 1000).toISOString()
  },
  {
    uid: "user-john",
    name: "John Doe",
    email: "john@civicpulse.org",
    password: "password",
    role: "citizen",
    points: 280,
    badges: [
      { id: "pothole_patrol", name: "Pothole Patrol", icon: "🪵", description: "Reported or verified 3 pavement cracks" },
      { id: "community_voice", name: "Community Voice", icon: "🗣️", description: "Provided feedback on active repairs" }
    ],
    reportedCount: 3,
    createdAt: new Date(Date.now() - 12 * 24 * 3600 * 1000).toISOString()
  },
  {
    uid: "user-jane",
    name: "Jane Miller",
    email: "jane@civicpulse.org",
    password: "password",
    role: "citizen",
    points: 190,
    badges: [
      { id: "eco_advocate", name: "Eco Advocate", icon: "🌿", description: "Initiated neighborhood cleanups" }
    ],
    reportedCount: 2,
    createdAt: new Date(Date.now() - 8 * 24 * 3600 * 1000).toISOString()
  },
  {
    uid: "user-david",
    name: "David Kim",
    email: "david@civicpulse.org",
    password: "password",
    role: "citizen",
    points: 150,
    badges: [
      { id: "lightkeeper", name: "Lightkeeper", icon: "💡", description: "Flagged dark road sectors" }
    ],
    reportedCount: 1,
    createdAt: new Date(Date.now() - 5 * 24 * 3600 * 1000).toISOString()
  },
  {
    uid: "user-emily",
    name: "Emily Stone",
    email: "emily@civicpulse.org",
    password: "password",
    role: "citizen",
    points: 90,
    badges: [],
    reportedCount: 1,
    createdAt: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString()
  },
  {
    uid: "user-sarah-robins",
    name: "Sarah Robins",
    email: "s.robins@civicpulse.org",
    password: "password",
    role: "citizen",
    points: 50,
    badges: [],
    reportedCount: 0,
    createdAt: new Date(Date.now() - 1 * 24 * 3600 * 1000).toISOString()
  },
  {
    uid: "user-sam",
    name: "Sam",
    email: "sam@civicpulse.org",
    password: "password",
    role: "citizen",
    points: 50,
    badges: [],
    reportedCount: 0,
    createdAt: new Date(Date.now() - 1 * 24 * 3600 * 1000).toISOString()
  }
];

// Initialize users database in localStorage if empty
export const initUserDatabase = () => {
  if (!localStorage.getItem('civic_users')) {
    localStorage.setItem('civic_users', JSON.stringify(SEED_USERS));
  }
  if (!localStorage.getItem('civic_officer_requests')) {
    localStorage.setItem('civic_officer_requests', JSON.stringify([]));
  }
};

// Retrieve all users from localStorage
export const getUsers = (): AuthUser[] => {
  initUserDatabase();
  const raw = localStorage.getItem('civic_users');
  return raw ? JSON.parse(raw) : SEED_USERS;
};

// Firestore helper functions
export const saveUserToFirestore = async (user: AuthUser) => {
  try {
    await setDoc(doc(db, 'users', user.uid), user);
  } catch (err) {
    console.error("Failed to save user to Firestore:", err);
  }
};

export const saveOfficerRequestToFirestore = async (request: OfficerRequest) => {
  try {
    await setDoc(doc(db, 'officer_requests', request.id), request);
  } catch (err) {
    console.error("Failed to save officer request to Firestore:", err);
  }
};

export const deleteOfficerRequestFromFirestore = async (requestId: string) => {
  try {
    await deleteDoc(doc(db, 'officer_requests', requestId));
  } catch (err) {
    console.error("Failed to delete officer request from Firestore:", err);
  }
};

export const addAuditLogToFirestore = async (log: SystemAuditLog) => {
  try {
    await setDoc(doc(db, 'audit_logs', log.id), log);
  } catch (err) {
    console.error("Failed to save audit log to Firestore:", err);
  }
};

// Save users to localStorage and Firestore
export const saveUsers = (users: AuthUser[]) => {
  localStorage.setItem('civic_users', JSON.stringify(users));
  // Save each user to Firestore to ensure dynamic cloud sync across devices
  users.forEach(user => {
    saveUserToFirestore(user);
  });
};

// Retrieve all officer approval requests
export const getOfficerRequests = (): OfficerRequest[] => {
  initUserDatabase();
  const raw = localStorage.getItem('civic_officer_requests');
  return raw ? JSON.parse(raw) : [];
};

// Save officer requests to localStorage and Firestore
export const saveOfficerRequests = (requests: OfficerRequest[]) => {
  localStorage.setItem('civic_officer_requests', JSON.stringify(requests));
  requests.forEach(req => {
    saveOfficerRequestToFirestore(req);
  });
};

// Update active session user
export const getSessionUser = (): AuthUser | null => {
  const raw = localStorage.getItem('civic_session_user');
  if (!raw) return null;
  // Get freshest data from users list
  const session = JSON.parse(raw) as AuthUser;
  const freshest = getUsers().find(u => u.uid === session.uid);
  return freshest || session;
};

export const setSessionUser = (user: AuthUser | null) => {
  if (user) {
    localStorage.setItem('civic_session_user', JSON.stringify(user));
  } else {
    localStorage.removeItem('civic_session_user');
  }
};

export interface SystemAuditLog {
  id: string;
  timestamp: string;
  action: string;
  operator: string;
  role: string;
}

const SEED_AUDIT_LOGS: SystemAuditLog[] = [
  { id: "log-1", timestamp: new Date(Date.now() - 3600000).toISOString(), action: "Synchronized regional municipal telemetry", operator: "System Daemon", role: "system" },
  { id: "log-2", timestamp: new Date(Date.now() - 1800000).toISOString(), action: "Updated roads & pavement division budget", operator: "Chief Admin", role: "admin" },
];

export const getSystemAuditLogs = (): SystemAuditLog[] => {
  const raw = localStorage.getItem('civic_audit_logs');
  if (!raw) {
    localStorage.setItem('civic_audit_logs', JSON.stringify(SEED_AUDIT_LOGS));
    return SEED_AUDIT_LOGS;
  }
  return JSON.parse(raw);
};

export const saveSystemAuditLogs = (logs: SystemAuditLog[]) => {
  localStorage.setItem('civic_audit_logs', JSON.stringify(logs));
};

export const addSystemAuditLog = (action: string, operator: string, role: string) => {
  const logs = getSystemAuditLogs();
  const newLog: SystemAuditLog = {
    id: `audit-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
    timestamp: new Date().toISOString(),
    action,
    operator,
    role
  };
  logs.unshift(newLog); // Newest first
  saveSystemAuditLogs(logs);
  addAuditLogToFirestore(newLog);
  return newLog;
};

// Establish real-time sync with Firestore database
export const setupFirebaseSync = (onSyncUpdate?: () => void) => {
  // 1. Sync users collection
  const usersCol = collection(db, 'users');
  const unsubUsers = onSnapshot(usersCol, (snapshot) => {
    if (snapshot.empty) {
      // Seed initial users if Firestore collection is empty
      SEED_USERS.forEach(async (user) => {
        await setDoc(doc(db, 'users', user.uid), user);
      });
    } else {
      const users: AuthUser[] = [];
      snapshot.forEach((doc) => {
        users.push(doc.data() as AuthUser);
      });
      localStorage.setItem('civic_users', JSON.stringify(users));
      if (onSyncUpdate) onSyncUpdate();
    }
  }, (error) => {
    console.error("Firestore users sync error:", error);
  });

  // 2. Sync officer requests collection
  const requestsCol = collection(db, 'officer_requests');
  const unsubRequests = onSnapshot(requestsCol, (snapshot) => {
    const requests: OfficerRequest[] = [];
    snapshot.forEach((doc) => {
      requests.push(doc.data() as OfficerRequest);
    });
    localStorage.setItem('civic_officer_requests', JSON.stringify(requests));
    if (onSyncUpdate) onSyncUpdate();
  }, (error) => {
    console.error("Firestore requests sync error:", error);
  });

  // 3. Sync system audit logs
  const logsCol = query(collection(db, 'audit_logs'), orderBy('timestamp', 'desc'));
  const unsubLogs = onSnapshot(logsCol, (snapshot) => {
    if (snapshot.empty) {
      // Seed if empty
      SEED_AUDIT_LOGS.forEach(async (log) => {
        await setDoc(doc(db, 'audit_logs', log.id), log);
      });
    } else {
      const logs: SystemAuditLog[] = [];
      snapshot.forEach((doc) => {
        logs.push(doc.data() as SystemAuditLog);
      });
      localStorage.setItem('civic_audit_logs', JSON.stringify(logs));
      if (onSyncUpdate) onSyncUpdate();
    }
  }, (error) => {
    console.error("Firestore audit logs sync error:", error);
  });

  return () => {
    unsubUsers();
    unsubRequests();
    unsubLogs();
  };
};

// Authenticate user login
export interface LoginResult {
  success: boolean;
  user: AuthUser | null;
  error?: string;
}

export const authenticateUser = (email: string, password: string): LoginResult => {
  const users = getUsers();
  const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());

  if (!user) {
    // Check if there is a pending officer request with this email
    const requests = getOfficerRequests();
    const isPending = requests.some(r => r.email.toLowerCase() === email.toLowerCase() && r.status === 'pending');
    if (isPending) {
      return {
        success: false,
        user: null,
        error: "Your officer registration is pending approval by the Chief Admin."
      };
    }
    return {
      success: false,
      user: null,
      error: "No account found with this email."
    };
  }

  if (user.password !== password) {
    return {
      success: false,
      user: null,
      error: "Invalid password. Please try again."
    };
  }

  // Active login success
  setSessionUser(user);
  addSystemAuditLog(`Logged in to session dashboard`, user.name, user.role);
  return {
    success: true,
    user
  };
};

// Register/Sign up user
export interface RegisterResult {
  success: boolean;
  status: 'registered' | 'pending';
  error?: string;
}

export const registerUser = (
  name: string,
  email: string,
  password: string,
  role: 'citizen' | 'authority',
  department?: string
): RegisterResult => {
  const users = getUsers();
  const requests = getOfficerRequests();

  // Check if email already registered in approved users
  if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
    return {
      success: false,
      status: 'registered',
      error: "This email address is already in use by a registered user."
    };
  }

  // If registering as a Citizen
  if (role === 'citizen') {
    const newUser: AuthUser = {
      uid: `user-citizen-${Date.now()}`,
      name,
      email,
      password,
      role: 'citizen',
      points: 50, // Starting bonus for citizen sign-up!
      badges: [
        { id: "community_voice", name: "Community Voice", icon: "🗣️", description: "Provided feedback on active repairs" }
      ],
      reportedCount: 0,
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    saveUsers(users);
    setSessionUser(newUser);

    addSystemAuditLog(`New citizen registered: ${name}`, name, 'citizen');

    return {
      success: true,
      status: 'registered'
    };
  }

  // If registering as an Officer (authority)
  if (role === 'authority') {
    // Check if there's already a pending request for this email to avoid duplicates
    const existingPending = requests.find(r => r.email.toLowerCase() === email.toLowerCase());
    if (existingPending) {
      return {
        success: false,
        status: 'pending',
        error: "Already signed up, verification pending. Please wait for the Chief Admin to approve your credentials."
      };
    }

    // Create a new approval request
    const newRequest: OfficerRequest = {
      id: `req-${Date.now()}`,
      name,
      email,
      password,
      department: department || "General Municipal Works Division",
      timestamp: new Date().toISOString(),
      status: 'pending'
    };

    requests.push(newRequest);
    saveOfficerRequests(requests);

    addSystemAuditLog(`Submitted Officer registration request for: ${name} (${newRequest.department})`, name, 'authority');

    return {
      success: true,
      status: 'pending'
    };
  }

  return {
    success: false,
    status: 'registered',
    error: "Invalid account registration parameters."
  };
};

// Admin action: Approve an officer request
export const approveOfficerRequest = (requestId: string): AuthUser | null => {
  const requests = getOfficerRequests();
  const users = getUsers();

  const reqIndex = requests.findIndex(r => r.id === requestId);
  if (reqIndex === -1) return null;

  const request = requests[reqIndex];
  request.status = 'approved';

  // Check if already exists in users (safety fallback)
  const existing = users.find(u => u.email.toLowerCase() === request.email.toLowerCase());
  if (existing) {
    requests.splice(reqIndex, 1);
    saveOfficerRequests(requests);
    deleteOfficerRequestFromFirestore(request.id);
    return existing;
  }

  // Create new Officer user
  const newOfficer: AuthUser = {
    uid: `user-officer-${Date.now()}`,
    name: request.name,
    email: request.email,
    password: request.password || "password",
    role: 'authority',
    points: 100, // Officers start with 100 base points for their badge profile
    badges: [
      { id: "safety_chief", name: "Safety Chief", icon: "🛡️", description: "Led municipal public safety dispatches" }
    ],
    reportedCount: 0,
    department: request.department,
    createdAt: new Date().toISOString()
  };

  users.push(newOfficer);
  saveUsers(users);

  // Remove request from pending list or mark as approved
  requests.splice(reqIndex, 1);
  saveOfficerRequests(requests);
  deleteOfficerRequestFromFirestore(request.id);

  return newOfficer;
};

// Admin action: Decline an officer request
export const declineOfficerRequest = (requestId: string): boolean => {
  const requests = getOfficerRequests();
  const reqIndex = requests.findIndex(r => r.id === requestId);
  if (reqIndex === -1) return false;

  const request = requests[reqIndex];
  requests.splice(reqIndex, 1);
  saveOfficerRequests(requests);
  deleteOfficerRequestFromFirestore(request.id);
  return true;
};
