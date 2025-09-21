const input = document.getElementById("input");
const chat = document.getElementById("chat");
const sendBtn = document.getElementById("sendBtn");
const loading = document.getElementById("loading");

// Fixed session data (replace with real authentication later)
const SESSION_DATA = {
    userId: "user_12345",
    sessionId: "session_" + Date.now(),
    userName: "Demo User",
    department: "HR",
    role: "employee",
    timestamp: new Date().toISOString()
};

// Send message on Enter key
input.addEventListener("keypress", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
});

// Function to determine if data should be displayed as a table
function shouldDisplayAsTable(data) {
    // If it's an array with multiple objects
    if (Array.isArray(data) && data.length > 1) {
        return data.every(item => typeof item === 'object' && item !== null);
    }

    // If it's a single object with multiple key-value pairs
    if (typeof data === 'object' && data !== null && !Array.isArray(data)) {
        const keys = Object.keys(data);
        return keys.length > 3; // More than 3 properties = table
    }

    return false;
}

// Function to create a dynamic table from data
function createTable(data) {
    let tableData = [];
    let columns = [];

    if (Array.isArray(data)) {
        tableData = data;
        // Get all unique keys from all objects
        const allKeys = new Set();
        data.forEach(item => {
            if (typeof item === 'object' && item !== null) {
                Object.keys(item).forEach(key => allKeys.add(key));
            }
        });
        columns = Array.from(allKeys);
    } else if (typeof data === 'object' && data !== null) {
        // Convert single object to array format
        tableData = [data];
        columns = Object.keys(data);
    }

    if (columns.length === 0) return null;

    const tableWrapper = document.createElement('div');
    tableWrapper.className = 'data-table-wrapper';

    const tableInfo = document.createElement('div');
    tableInfo.className = 'table-info';
    tableInfo.textContent = `📊 Data Table (${tableData.length} ${tableData.length === 1 ? 'row' : 'rows'}, ${columns.length} ${columns.length === 1 ? 'column' : 'columns'})`;

    const table = document.createElement('table');
    table.className = 'data-table';

    // Create header
    const thead = document.createElement('thead');
    const headerRow = document.createElement('tr');
    columns.forEach(col => {
        const th = document.createElement('th');
        th.textContent = col;
        headerRow.appendChild(th);
    });
    thead.appendChild(headerRow);
    table.appendChild(thead);

    // Create body
    const tbody = document.createElement('tbody');
    tableData.forEach(row => {
        const tr = document.createElement('tr');
        columns.forEach(col => {
            const td = document.createElement('td');
            let cellValue = row[col];

            // Handle different data types
            if (cellValue === null || cellValue === undefined) {
                td.textContent = '-';
                td.style.color = '#9ca3af';
            } else if (typeof cellValue === 'object') {
                td.textContent = JSON.stringify(cellValue);
                td.style.fontFamily = 'monospace';
                td.style.fontSize = '12px';
            } else {
                td.textContent = String(cellValue);
            }

            tr.appendChild(td);
        });
        tbody.appendChild(tr);
    });
    table.appendChild(tbody);

    tableWrapper.appendChild(tableInfo);
    tableWrapper.appendChild(table);
    return tableWrapper;
}

// Function to create formatted JSON display
function createJsonDisplay(data) {
    const jsonDiv = document.createElement('div');
    jsonDiv.className = 'json-display';
    jsonDiv.textContent = JSON.stringify(data, null, 2);
    return jsonDiv;
}

// Function to handle bot response display
function displayBotResponse(data) {
    const botMsg = document.createElement("div");

    try {
        // Try to parse as JSON if it's a string
        let parsedData = data;
        if (typeof data === 'string') {
            try {
                parsedData = JSON.parse(data);
            } catch (e) {
                // Not JSON, treat as regular text
                botMsg.className = "msg bot";
                const safeReply = data
                    .replace(/&/g, "&amp;")
                    .replace(/</g, "&lt;")
                    .replace(/>/g, "&gt;")
                    .replace(/\n/g, "<br>");
                botMsg.innerHTML = safeReply;
                chat.appendChild(botMsg);
                return;
            }
        }

        // Check if should display as table
        if (shouldDisplayAsTable(parsedData)) {
            botMsg.className = "msg bot table-container";
            const table = createTable(parsedData);
            if (table) {
                botMsg.appendChild(table);
            } else {
                // Fallback to JSON display
                botMsg.appendChild(createJsonDisplay(parsedData));
            }
        } else {
            // Simple display for single objects or simple data
            botMsg.className = "msg bot";

            if (typeof parsedData === 'object' && parsedData !== null) {
                // Single object with few properties - display as formatted text
                if (typeof parsedData === 'object' && 'message' in parsedData) {
                    // If there's a message property, display it as the main content
                    const safeMessage = String(parsedData.message)
                        .replace(/&/g, "&amp;")
                        .replace(/</g, "&lt;")
                        .replace(/>/g, "&gt;")
                        .replace(/\n/g, "<br>");
                    botMsg.innerHTML = safeMessage;
                } else {
                    // Display as formatted key-value pairs
                    const entries = Object.entries(parsedData);
                    const formatted = entries.map(([key, value]) =>
                        `<strong>${key}:</strong> ${String(value)}`
                    ).join('<br>');
                    botMsg.innerHTML = formatted;
                }
            } else {
                // Simple text or primitive value
                const safeReply = String(parsedData)
                    .replace(/&/g, "&amp;")
                    .replace(/</g, "&lt;")
                    .replace(/>/g, "&gt;")
                    .replace(/\n/g, "<br>");
                botMsg.innerHTML = safeReply;
            }
        }

        chat.appendChild(botMsg);

    } catch (error) {
        console.error("Error displaying bot response:", error);
        // Fallback to simple text display
        botMsg.className = "msg bot";
        botMsg.textContent = String(data);
        chat.appendChild(botMsg);
    }
}

async function sendMessage() {
    const message = input.value.trim();
    if (!message) return;

    // Disable input and show loading
    input.disabled = true;
    sendBtn.disabled = true;
    loading.classList.add("show");

    // Display user message
    const userMsg = document.createElement("div");
    userMsg.className = "msg user";
    userMsg.textContent = message;
    chat.appendChild(userMsg);
    input.value = "";
    chat.scrollTop = chat.scrollHeight;

    try {
        const username = "admin";       // your webhook username
        const password = "12345678"; // your webhook password
        const basicAuth = btoa(`${username}:${password}`);
        // const authHeader = "Basic " + btoa(`${username}:${password}`);


        // Send to n8n webhook with session data
        const res = await fetch("https://n8n.maprojects.net/webhook/7b8bcc01-25c3-48d7-961d-7917fd2784e0", { // Production
        // const res = await fetch("https://n8n.maprojects.net/webhook-test/7b8bcc01-25c3-48d7-961d-7917fd2784e0", { //testing  
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Basic ${basicAuth}` // ← Add this line
                // "Authorization": authHeader  // ← Header Auth here
                // "x-api-key": "my-secret-key" 
            },
            body: JSON.stringify({
                message,
                session: "session_1758104198290",
                messageTimestamp: new Date().toISOString()
            })
        });

        let botReply;
        const contentType = res.headers.get("content-type") || "";

        if (contentType.includes("application/json")) {
            const data = await res.json();
            console.log("Webhook JSON response:", data);

            // Try to extract message content or use the whole response
            if (data[0]?.message?.content) {
                botReply = data[0].message.content;
            } else if (data[0]?.message) {
                botReply = data[0].message;
            }
            else {
                botReply = data;
            }
        } else {
            botReply = await res.text();
            console.log("Webhook text response:", botReply);
        }

        // Display bot reply with smart formatting
        displayBotResponse(botReply);

    } catch (err) {
        console.error("Webhook error:", err);

        // Display error message
        const errorMsg = document.createElement("div");
        errorMsg.className = "msg bot error-msg";
        errorMsg.innerHTML = `⚠️ Connection error: ${err.message}`.replace(/\n/g, '<br>');
        chat.appendChild(errorMsg);
    } finally {
        // Re-enable input and hide loading
        input.disabled = false;
        sendBtn.disabled = false;
        loading.classList.remove("show");
        input.focus();
        chat.scrollTop = chat.scrollHeight;
    }
}

// Focus input on load
window.addEventListener("load", () => {
    input.focus();
});

// Optional: Function to update session data (for when you implement real auth)
function updateSessionData(newSessionData) {
    Object.assign(SESSION_DATA, newSessionData);
}

// Optional: Log session data for debugging
console.log("Session initialized:", SESSION_DATA);