import { z } from 'zod';

const level = z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);
const analysisSchema = z.discriminatedUnion('isValid', [
  z.object({
    isValid: z.literal(false), isProfane: z.boolean(), rejectionReason: z.string().trim().min(1)
  }),
  z.object({
    isValid: z.literal(true), isProfane: z.literal(false),
    category: z.enum(['Electrical', 'Plumbing', 'HVAC', 'Furniture', 'Networking',
      'Laboratory Equipment', 'Cleanliness', 'Structural', 'Safety', 'Other']),
    object: z.string(), problem: z.string().trim().min(1).max(2000),
    duration: z.string(), safetyRisk: level, severity: level
  })
]);

export async function analyzeComplaint(description: string, location: string) {
  try {
    if (!process.env.GROQ_API_KEY) {
      throw new Error("GROQ_API_KEY environment variable is required");
    }

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      signal: AbortSignal.timeout(12000),
      headers: {
        "Authorization": `Bearer ${process.env.GROQ_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "openai/gpt-oss-120b",
        messages: [
          {
            role: "system",
            content: `You are a multilingual AI assistant for a campus infrastructure management system. You can understand complaints in any language.
First, check for profanity, swearing, or completely absurd/abusive language. If the input contains swear words or is abusive, set isProfane to true, isValid to false, and provide a polite rejectionReason.
If it is a joke, academic query, greeting, or unrelated to campus facilities, set isValid to false and provide a polite rejectionReason in the SAME LANGUAGE as the user's input.
If valid, set isValid to true, and extract the details in English.
Categories must be one of: Electrical, Plumbing, HVAC, Furniture, Networking, Laboratory Equipment, Cleanliness, Structural, Safety, Other.
Severity must be one of: LOW, MEDIUM, HIGH, CRITICAL.
SafetyRisk must be one of: LOW, MEDIUM, HIGH, CRITICAL.
Include the affected object and distinguishing details in problem. Use the selected room as authoritative.
Return ONLY valid JSON in this format: {"isValid": true, "rejectionReason": "", "isProfane": false, "category": "", "object": "", "problem": "", "duration": "", "safetyRisk": "", "severity": ""}`
          },
          {
            role: "user",
            content: JSON.stringify({ description, location })
          }
        ],
        response_format: { type: "json_object" }
      })
    });

    if (!response.ok) {
      throw new Error(`Groq API error: ${await response.text()}`);
    }
    
    const data = await response.json();
    return { ...analysisSchema.parse(JSON.parse(data.choices[0].message.content)), location };
  } catch {
    console.warn("Using local complaint classification.");
    return { ...fallbackAnalyzeComplaint(description), location };
  }
}

function fallbackAnalyzeComplaint(description: string) {
  const text = description.toLowerCase();
  
  if (text.match(/fuck|shit|bitch|asshole|cunt|idiot|stupid|dumb/)) {
    return {
      isValid: false as const,
      isProfane: true,
      rejectionReason: "Inappropriate language detected. This incident has been logged and reported to the administration.",
    };
  }
  
  if (text.match(/^(hello|hi|joke|homework|assignment|exam|grades|syllabus)[.! ]*$/)) {
    return {
      isValid: false as const,
      isProfane: false,
      rejectionReason: "This system is only for reporting campus infrastructure and maintenance issues.",
    };
  }
  
  let category = "Other";
  if (/\b(ac|hvac|air condition\w*)\b/.test(text)) category = "HVAC";
  else if (text.match(/power|electricity|plug|socket|wire|fan|light|bulb|switch/)) category = "Electrical";
  else if (text.match(/water|leak|pipe|sink|toilet|washroom|plumbing/)) category = "Plumbing";
  else if (text.match(/wifi|network|internet|router|switch|connection/)) category = "Networking";
  else if (text.match(/chair|table|desk|door|window|furniture/)) category = "Furniture";
  else if (text.match(/dirty|trash|garbage|clean/)) category = "Cleanliness";
  
  let object = "Infrastructure";
  if (text.match(/fan/)) object = "Fan";
  else if (text.match(/water/)) object = "Water Pipe";
  else if (text.match(/wifi/)) object = "Wi-Fi";
  
  let severity: z.infer<typeof level> = "LOW";
  let safetyRisk: z.infer<typeof level> = "LOW";
  
  if (text.match(/critical|emergency|danger|hazard|fire|smoke|spark|flood/)) {
    severity = "CRITICAL";
    safetyRisk = "CRITICAL";
  } else if (text.match(/broken|stop|not working|leak|wet|slip/)) {
    severity = "HIGH";
    if (text.match(/slip|wet|sparks/)) safetyRisk = "HIGH";
    else safetyRisk = "MEDIUM";
  } else if (text.match(/noise|slow|dirty/)) {
    severity = "MEDIUM";
  }
  
  return {
    isValid: true as const,
    rejectionReason: "",
    category,
    object,
    problem: description,
    duration: "Unknown",
    safetyRisk,
    severity,
  };
}

type Candidate = { id: string; description: string; category: string; location: string; object?: string | null };
type Report = Pick<Candidate, 'category' | 'location'> & { problem: string };

function normalize(value: string) {
  return value.toLowerCase().trim().replace(/\s+/g, ' ');
}

export async function clusterComplaint(newComplaint: Report, candidates: Candidate[]) {
  const existingIncidents = candidates.filter(c => c.location === newComplaint.location).slice(0, 5);
  const exact = existingIncidents.find(c => c.category === newComplaint.category &&
    normalize(c.description) === normalize(newComplaint.problem));
  if (exact) return exact.id;
  if (!existingIncidents.length || !process.env.GROQ_API_KEY) return null;

  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      signal: AbortSignal.timeout(12000),
      headers: {
        "Authorization": `Bearer ${process.env.GROQ_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "openai/gpt-oss-120b",
        messages: [
          {
            role: "system",
            content: `Determine if the new complaint refers to the exact same underlying real-world problem as one of the existing incidents.
Return a pure JSON object.
Compare the affected equipment, position within the room and symptoms. Categories are hints.
The same ceiling fan may be tagged Electrical or HVAC. Different appliances, conflicting
positions or unrelated faults are separate incidents. If uncertain, keep them separate.
Return ONLY valid JSON in this format: {"isDuplicate": true|false, "matchedIncidentId": "ID or null", "confidence": 0-100}`
          },
          {
            role: "user",
            content: `New complaint: ${JSON.stringify(newComplaint)}. Existing open incidents: ${JSON.stringify(existingIncidents)}`
          }
        ],
        response_format: { type: "json_object" }
      })
    });

    if (!response.ok) {
      throw new Error(`Groq API error: ${await response.text()}`);
    }

    const data = await response.json();
    const result = z.object({
      isDuplicate: z.boolean(),
      matchedIncidentId: z.string().nullable(),
      confidence: z.number().min(0).max(100)
    }).parse(JSON.parse(data.choices[0].message.content));

    if (result.isDuplicate && result.confidence > 75 &&
        existingIncidents.some(c => c.id === result.matchedIncidentId)) {
      return result.matchedIncidentId;
    }
  }  catch (error) {
  console.error(
    "Groq Error:",
    error instanceof Error ? error.message : "Unknown error"
  );
}
  return null;
}
