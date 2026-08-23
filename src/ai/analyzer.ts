export async function analyzeComplaint(description: string) {
  try {
    if (!process.env.GROQ_API_KEY) {
      throw new Error("GROQ_API_KEY environment variable is required");
    }

  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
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
Provide a realistic fake latitude and longitude for this location on a generic university campus (center around 37.4275, -122.1697) in the lat and lng fields.
Return ONLY valid JSON in this format: {"isValid": true, "rejectionReason": "", "isProfane": false, "category": "", "object": "", "location": "", "problem": "", "duration": "", "safetyRisk": "", "severity": "", "lat": 37.4275, "lng": -122.1697}`
          },
          {
            role: "user",
            content: `Analyze the following infrastructure complaint: "${description}"`
          }
        ],
        response_format: { type: "json_object" }
      })
    });

    if (!response.ok) {
      throw new Error(`Groq API error: ${await response.text()}`);
    }
    
    const data = await response.json();
    return JSON.parse(data.choices[0].message.content.trim());
  } catch (error) {
    console.warn("AI analysis failed, using fallback rule-based system:", error);
    return fallbackAnalyzeComplaint(description);
  }
}

function fallbackAnalyzeComplaint(description: string) {
  const text = description.toLowerCase();
  
  if (text.match(/fuck|shit|bitch|asshole|cunt|idiot|stupid|dumb/)) {
    return {
      isValid: false,
      isProfane: true,
      rejectionReason: "Inappropriate language detected. This incident has been logged and reported to the administration.",
    };
  }
  
  if (text.match(/hello|hi|joke|homework|assignment|exam|grades|syllabus/)) {
    return {
      isValid: false,
      isProfane: false,
      rejectionReason: "This system is only for reporting campus infrastructure and maintenance issues.",
    };
  }
  
  let category = "Other";
  if (text.match(/power|electricity|plug|socket|wire|fan|ac|air condition|light|bulb|switch/)) category = "Electrical";
  else if (text.match(/water|leak|pipe|sink|toilet|washroom|plumbing/)) category = "Plumbing";
  else if (text.match(/wifi|network|internet|router|switch|connection/)) category = "Networking";
  else if (text.match(/chair|table|desk|door|window|furniture/)) category = "Furniture";
  else if (text.match(/dirty|trash|garbage|clean/)) category = "Cleanliness";
  
  let object = "Infrastructure";
  if (text.match(/fan/)) object = "Fan";
  else if (text.match(/water/)) object = "Water Pipe";
  else if (text.match(/wifi/)) object = "Wi-Fi";
  
  let severity = "LOW";
  let safetyRisk = "LOW";
  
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
    isValid: true,
    rejectionReason: "",
    category,
    object,
    location: "Unspecified (Fallback)",
    problem: description.length > 50 ? description.substring(0, 47) + "..." : description,
    duration: "Unknown",
    safetyRisk,
    severity,
    lat: 37.4275 + (Math.random() - 0.5) * 0.01,
    lng: -122.1697 + (Math.random() - 0.5) * 0.01
  };
}

export async function clusterComplaint(newComplaint: any, existingIncidents: any[]) {
  // If there are no existing incidents, return null (no match)
  if (!existingIncidents || existingIncidents.length === 0) return null;
  
  try {
    if (!process.env.GROQ_API_KEY) {
      throw new Error("GROQ_API_KEY environment variable is required");
    }

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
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
Consider semantic similarity, location, and object.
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
    const result = JSON.parse(data.choices[0].message.content.trim());

    if (result.isDuplicate && result.confidence > 75 && result.matchedIncidentId) {
      return result.matchedIncidentId;
    }
    return null;
  } catch (error) {
    console.warn("AI clustering failed, using fallback rule-based system:", error);
    return fallbackClusterComplaint(newComplaint, existingIncidents);
  }
}

function fallbackClusterComplaint(newComplaint: any, existingIncidents: any[]) {
  const newObj = newComplaint.object?.toLowerCase() || "";
  const newLoc = newComplaint.location?.toLowerCase() || "";
  const newProb = newComplaint.problem?.toLowerCase() || "";

  for (const inc of existingIncidents) {
    if (inc.category === newComplaint.category) {
      const incDesc = inc.description.toLowerCase();
      const incLoc = inc.location.toLowerCase();
      
      const objMatch = newObj && incDesc.includes(newObj);
      const locMatch = newLoc && (incLoc.includes(newLoc) || newLoc.includes(incLoc));
      const probMatch = newProb && incDesc.includes(newProb);

      if ((objMatch && locMatch) || probMatch) {
        return inc.id;
      }
    }
  }
  return null;
}
