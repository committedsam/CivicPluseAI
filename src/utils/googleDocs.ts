import { initializeApp, getApps } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, User } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

// Initialize a dedicated Firebase app for OAuth to avoid interfering with default configurations
const authApp = getApps().find(a => a.name === 'authApp') || initializeApp(firebaseConfig, 'authApp');
export const auth = getAuth(authApp);

const provider = new GoogleAuthProvider();
// Add Google Workspace Docs and Drive scopes requested by user
provider.addScope('https://www.googleapis.com/auth/documents');
provider.addScope('https://www.googleapis.com/auth/drive.file');

// In-memory cache for OAuth access token
let cachedAccessToken: string | null = null;
let isSigningIn = false;

export const initGoogleDocsAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

export const signInWithGoogleDocs = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Failed to retrieve OAuth access token.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    console.error('Google Sign-In Error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const getCachedToken = (): string | null => {
  return cachedAccessToken;
};

export const googleDocsSignOut = async () => {
  await auth.signOut();
  cachedAccessToken = null;
};

export interface ProjectBriefDetails {
  problemStatement: string;
  solutionOverview: string;
  keyFeatures: string[];
  technologiesUsed: string[];
  googleTechUtilized: string[];
}

export async function createGoogleDocBrief(
  accessToken: string,
  details: ProjectBriefDetails
): Promise<{ documentId: string; url: string }> {
  // Step 1: Create a new blank Google Doc with a title
  const createResponse = await fetch('https://docs.googleapis.com/v1/documents', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      title: 'CivicPulse AI - Project Submission Brief',
    }),
  });

  if (!createResponse.ok) {
    const errorText = await createResponse.text();
    throw new Error(`Failed to create Google Doc: ${errorText}`);
  }

  const doc = await createResponse.json();
  const documentId = doc.documentId;

  // Step 2: Build the plain text of the document and record the style ranges
  let text = "";
  interface RangeInfo {
    start: number;
    end: number;
    type: 'title' | 'heading' | 'bullet' | 'body';
  }
  const ranges: RangeInfo[] = [];

  const append = (newText: string, type: 'title' | 'heading' | 'bullet' | 'body' = 'body') => {
    const start = text.length + 1; // 1-based index in Docs API
    text += newText;
    const end = text.length + 1;
    ranges.push({ start, end, type });
  };

  // Compose content beautifully
  append("CivicPulse AI - Hackathon Project Submission Brief\n", "title");
  append(`Generated via Google Workspace API | Target: Google AI Hackathon 2026\n\n`, "body");

  append("Problem Statement Selected\n", "heading");
  append(`${details.problemStatement}\n\n`, "body");

  append("Solution Overview\n", "heading");
  append(`${details.solutionOverview}\n\n`, "body");

  append("Key Features\n", "heading");
  details.keyFeatures.forEach((feat) => {
    append(`•  ${feat}\n`, "bullet");
  });
  append("\n", "body");

  append("Technologies Used\n", "heading");
  details.technologiesUsed.forEach((tech) => {
    append(`•  ${tech}\n`, "bullet");
  });
  append("\n", "body");

  append("Google Technologies Utilized\n", "heading");
  details.googleTechUtilized.forEach((gTech) => {
    append(`•  ${gTech}\n`, "bullet");
  });
  append("\n", "body");

  // Step 3: Construct the batchUpdate requests list
  const requests: any[] = [];

  // Request 1: Insert all constructed text at index 1 (start of document)
  requests.push({
    insertText: {
      text: text,
      location: {
        index: 1,
      },
    },
  });

  // Requests 2+: Apply beautiful structural formatting based on ranges
  ranges.forEach((range) => {
    if (range.type === 'title') {
      requests.push({
        updateParagraphStyle: {
          paragraphStyle: {
            namedStyleType: 'TITLE',
            alignment: 'CENTER',
            spaceAfter: { size: 18, unit: 'PT' },
          },
          fields: 'namedStyleType,alignment,spaceAfter',
          range: {
            startIndex: range.start,
            endIndex: range.end,
          },
        },
      });
      requests.push({
        updateTextStyle: {
          textStyle: {
            bold: true,
            fontSize: { size: 24, unit: 'PT' },
            foregroundColor: {
              color: {
                rgbColor: { red: 0.12, green: 0.23, blue: 0.53 }, // Indigo tone
              },
            },
          },
          fields: 'bold,fontSize,foregroundColor',
          range: {
            startIndex: range.start,
            endIndex: range.end,
          },
        },
      });
    } else if (range.type === 'heading') {
      requests.push({
        updateParagraphStyle: {
          paragraphStyle: {
            namedStyleType: 'HEADING_1',
            spaceBefore: { size: 14, unit: 'PT' },
            spaceAfter: { size: 6, unit: 'PT' },
            keepWithNext: true,
          },
          fields: 'namedStyleType,spaceBefore,spaceAfter,keepWithNext',
          range: {
            startIndex: range.start,
            endIndex: range.end,
          },
        },
      });
      requests.push({
        updateTextStyle: {
          textStyle: {
            bold: true,
            fontSize: { size: 14, unit: 'PT' },
            foregroundColor: {
              color: {
                rgbColor: { red: 0.18, green: 0.24, blue: 0.35 }, // Slate tone
              },
            },
          },
          fields: 'bold,fontSize,foregroundColor',
          range: {
            startIndex: range.start,
            endIndex: range.end,
          },
        },
      });
    } else if (range.type === 'bullet') {
      requests.push({
        updateParagraphStyle: {
          paragraphStyle: {
            namedStyleType: 'NORMAL_TEXT',
            spaceAfter: { size: 3, unit: 'PT' },
          },
          fields: 'namedStyleType,spaceAfter',
          range: {
            startIndex: range.start,
            endIndex: range.end,
          },
        },
      });
      requests.push({
        updateTextStyle: {
          textStyle: {
            fontSize: { size: 11, unit: 'PT' },
            foregroundColor: {
              color: {
                rgbColor: { red: 0.2, green: 0.2, blue: 0.2 },
              },
            },
          },
          fields: 'fontSize,foregroundColor',
          range: {
            startIndex: range.start,
            endIndex: range.end,
          },
        },
      });
    } else if (range.type === 'body') {
      requests.push({
        updateParagraphStyle: {
          paragraphStyle: {
            namedStyleType: 'NORMAL_TEXT',
            lineSpacing: 115,
            spaceAfter: { size: 8, unit: 'PT' },
          },
          fields: 'namedStyleType,lineSpacing,spaceAfter',
          range: {
            startIndex: range.start,
            endIndex: range.end,
          },
        },
      });
      requests.push({
        updateTextStyle: {
          textStyle: {
            fontSize: { size: 11, unit: 'PT' },
            foregroundColor: {
              color: {
                rgbColor: { red: 0.2, green: 0.2, blue: 0.2 },
              },
            },
          },
          fields: 'fontSize,foregroundColor',
          range: {
            startIndex: range.start,
            endIndex: range.end,
          },
        },
      });
    }
  });

  // Step 4: Send the batchUpdate request to apply styles and text
  const updateResponse = await fetch(`https://docs.googleapis.com/v1/documents/${documentId}:batchUpdate`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      requests: requests,
    }),
  });

  if (!updateResponse.ok) {
    const errorText = await updateResponse.text();
    throw new Error(`Failed to populate Google Doc styles: ${errorText}`);
  }

  return {
    documentId,
    url: `https://docs.google.com/document/d/${documentId}/edit`,
  };
}
