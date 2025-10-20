// public/script.js
document.addEventListener('DOMContentLoaded', () => {
    const sourceType = document.getElementById('sourceType');
    const generatorForm = document.getElementById('generatorForm');
    const requirementsSection = document.getElementById('requirementsSection');
    const imageSection = document.getElementById('imageSection');
    const apiSection = document.getElementById('apiSection');
    const outputDiv = document.getElementById('output');
    const loadingDiv = document.getElementById('loading');

    // --- 1. Logic for switching input sections ---
    sourceType.addEventListener('change', (e) => {
        const selectedType = e.target.value;

        // Reset all styles
        requirementsSection.style.display = 'block';
        imageSection.style.display = 'none';
        apiSection.style.display = 'none';

        if (selectedType === 'image') {
            imageSection.style.display = 'block';
        } else if (selectedType === 'api') {
            requirementsSection.style.display = 'none'; // Hide general requirements for API
            imageSection.style.display = 'none';
            apiSection.style.display = 'block';
        }
        // For 'text', only requirementsSection remains visible
    });

    // --- 2. Logic for form submission ---
    generatorForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const selectedType = sourceType.value;
        const formData = new FormData();
        formData.append('sourceType', selectedType);

        // Data collection
        if (selectedType === 'text' || selectedType === 'image') {
            const requirements = document.getElementById('requirements').value;
            if (!requirements) {
                alert("Please enter requirements or a description.");
                return;
            }
            formData.append('requirements', requirements);

            if (selectedType === 'image') {
                const imageFile = document.getElementById('imageUpload').files[0];
                if (!imageFile) {
                    alert("Please upload an image.");
                    return;
                }
                formData.append('image', imageFile);
            }

        } else if (selectedType === 'api') {
            const apiDetails = {
                url: document.getElementById('apiUrl').value,
                method: document.getElementById('apiMethod').value,
                headers: document.getElementById('apiHeaders').value,
                payload: document.getElementById('apiPayload').value,
                // NEW FIELD
                exampleResponse: document.getElementById('apiExampleResponse').value
            };
            if (!apiDetails.url) {
                alert("Please enter the URL.");
                return;
            }
            formData.append('apiDetails', JSON.stringify(apiDetails));
        }

        // Display loading state
        outputDiv.innerHTML = '<h2>Generation Result:</h2>';
        loadingDiv.style.display = 'block';

        try {
            const response = await fetch('http://localhost:3000/generate', {
                method: 'POST',
                body: formData
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.details || `Error: ${response.status}`);
            }

            const data = await response.json();
            displayTestCases(data.test_cases);

        } catch (error) {
            outputDiv.innerHTML = `<div class="error">❌ Error: ${error.message}</div>`;
            console.error(error);
        } finally {
            loadingDiv.style.display = 'none';
        }
    });

    // public/script.js

// ... (other parts of the script remain the same)

    // --- 3. Logic for displaying results ---
    function displayTestCases(testCases) {
        let html = '<h2>✅ Generated Test Cases (Title & Priority Only):</h2>';

        if (testCases && testCases.length > 0) {

            // Створення таблиці для спрощеного відображення
            html += `
                <div class="steps">
                    <table>
                        <tr>
                            <th>ID</th>
                            <th>Test Case Title</th>
                            <th>Priority</th>
                        </tr>
            `;

            testCases.forEach(caseItem => {
                html += `
                    <tr>
                        <td>${caseItem.case_id}</td>
                        <td>${caseItem.title}</td>
                        <td><strong>${caseItem.priority}</strong></td>
                    </tr>
                `;
            });

            html += `</table></div>`;

        } else {
            html += '<p>No test cases were generated.</p>';
        }

        outputDiv.innerHTML = html;
    }

    // Initialize UI
    sourceType.dispatchEvent(new Event('change'));
});