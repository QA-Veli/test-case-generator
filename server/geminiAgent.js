// server/geminiAgent.js

// 1. Ensure 'process' is available to read environment variables
// (Node.js makes this available globally, but we'll read the key explicitly)

const { GoogleGenAI } = require("@google/genai");
const fs = require('fs');

// Get the API key from environment variables (loaded by dotenv in index.js)
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

// Initialize the client by passing the apiKey directly in the constructor.
// This overrides the default behavior of looking for Application Default Credentials (ADC).
if (!GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is not set in the environment variables.");
}

// *** CHANGE IS HERE ***
const ai = new GoogleGenAI({
    apiKey: GEMINI_API_KEY
});

// server/geminiAgent.js

// ... (imports and initial setup remain the same)

// Simplified JSON Schema for Test Cases
const JSON_SCHEMA = {
    type: "object",
    properties: {
        test_cases: {
            type: "array",
            description: "List of generated test case titles and priorities.",
            items: {
                type: "object",
                properties: {
                    case_id: { type: "string", description: "Unique test case identifier (e.g., 'TC-001')." },
                    title: { type: "string", description: "Concise and descriptive title for the test case." },
                    priority: { type: "string", description: "Priority ('High', 'Medium', 'Low')." },
                },
                required: ["case_id", "title", "priority"]
            }
        }
    },
    required: ["test_cases"]
};


const SYSTEM_PROMPT = `You are an experienced Quality Assurance (QA) Engineer. 
Your primary task is to **brainstorm and generate a high volume** of test cases (aim for 10-15 cases) based on the provided requirements. 
**Crucially, you must only output the Test Case Title and its Priority.** Do NOT generate preconditions, steps, or expected results. 
Requirements can be text, image context, or API specification. 
Focus on positive, negative, boundary, and exploratory scenarios to maximize coverage. 
Your output MUST be a valid JSON string compliant with the provided schema.`;

/**
 * Generates test cases based on text, image, or API description.
 * @param {Array<object>} contents - Array of content objects for Gemini (text/image).
 * @returns {Promise<string>} JSON string of generated test cases.
 */
async function generateTestCases(contents) {
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: contents,
            config: {
                systemInstruction: SYSTEM_PROMPT,
                responseMimeType: "application/json",
                responseSchema: JSON_SCHEMA,
            }
        });

        // Return the raw JSON string
        return response.text;

    } catch (error) {
        console.error("Gemini API Error:", error);
        throw new Error("Error during test case generation via Gemini API.");
    }
}

/**
 * Helper function to convert a local file to a GenerativePart object for Gemini.
 * @param {string} path - Path to the file.
 * @param {string} mimeType - MIME type of the file.
 * @returns {object} GenerativePart object for the API.
 */
function fileToGenerativePart(path, mimeType) {
    if (!fs.existsSync(path)) {
        throw new Error(`File not found: ${path}`);
    }
    return {
        inlineData: {
            data: Buffer.from(fs.readFileSync(path)).toString("base64"),
            mimeType
        },
    };
}


module.exports = { generateTestCases, fileToGenerativePart };