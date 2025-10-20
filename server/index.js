// server/index.js
require('dotenv').config({ path: '../.env' });
const express = require('express');
const multer = require('multer');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const { generateTestCases, fileToGenerativePart } = require('./geminiAgent');

const app = express();
const port = 3000;

// Multer setup for file uploads
const upload = multer({ dest: 'uploads/' });

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serving static files (UI)
app.use(express.static(path.join(__dirname, '..', 'public')));

// Endpoint for test case generation
app.post('/generate', upload.single('image'), async (req, res) => {
    const { sourceType, requirements, apiDetails } = req.body;
    let contents = [];
    let cleanupFilePath = null;

    try {
        // 1. Content construction for Gemini
        if (sourceType === 'text') {
            contents.push({ text: `Generate test cases for the following text requirements:\n\n${requirements}` });

        } else if (sourceType === 'image' && req.file) {
            // Add image
            cleanupFilePath = req.file.path;
            const imagePart = fileToGenerativePart(cleanupFilePath, req.file.mimetype);
            contents.push(imagePart);
            // Add description/context for the image
            contents.push({ text: `Generate test cases for the UI elements/functionality shown in this image. Context description: ${requirements}` });

        } else if (sourceType === 'api') {
            const apiData = JSON.parse(apiDetails);
            const prompt = `Generate test cases for API testing based on the following specifications:
            - Endpoint URL: ${apiData.url}
            - Method: ${apiData.method}
            - Headers: ${apiData.headers}
            - Request Payload (Body): ${apiData.payload || 'None provided'}
            - Example Response (Structure/Content to validate against): ${apiData.exampleResponse || 'None provided'}
            
            Focus on checking status codes (2xx, 4xx, 5xx), request validation, and response body structure/data validation.`;

            contents.push({ text: prompt });
        } else {
            return res.status(400).json({ error: "Invalid source type or missing data." });
        }

        // 2. Agent call
        const resultJson = await generateTestCases(contents);

        // 3. Sending the result
        res.json(JSON.parse(resultJson));

    } catch (error) {
        console.error("Request processing error:", error.message);
        res.status(500).json({
            error: "Server error. Failed to generate test cases.",
            details: error.message
        });
    } finally {
        // Clean up the uploaded file
        if (cleanupFilePath) {
            fs.unlink(cleanupFilePath, (err) => {
                if (err) console.error("Error deleting file:", err);
            });
        }
    }
});

app.listen(port, () => {
    console.log(`🚀 QA Agent Server listening at http://localhost:${port}`);
    console.log(`UI is available at http://localhost:${port}/index.html`);
});