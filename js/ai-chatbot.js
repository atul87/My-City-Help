// ====================================
//  ADVANCED AI CHATBOT
//  Google Gemini Integration
// ====================================

class AIChatbot {
    constructor() {
        this.apiKey = this.getAPIKey();
        this.conversationHistory = this.loadHistory();
        this.isOpen = false;
        this.context = this.buildContext();
        this.init();
    }

    init() {
        this.createChatUI();
        this.setupEventListeners();
    }

    getAPIKey() {
        // In production, this would be securely stored
        const stored = localStorage.getItem('gemini_api_key');
        return stored || CONFIG.GEMINI_API_KEY || '';
    }

    setAPIKey(key) {
        localStorage.setItem('gemini_api_key', key);
        this.apiKey = key;
    }

    loadHistory() {
        try {
            const history = localStorage.getItem('ai_chat_history');
            return history ? JSON.parse(history) : [];
        } catch (e) {
            return [];
        }
    }

    saveHistory() {
        try {
            // Keep last 50 messages
            const recent = this.conversationHistory.slice(-50);
            localStorage.setItem('ai_chat_history', JSON.stringify(recent));
        } catch (e) {
            console.error('Failed to save chat history:', e);
        }
    }

    buildContext() {
        const reports = window.app?.reports || [];
        const categories = CONFIG.CATEGORIES || [];

        return `You are a helpful AI assistant for the Kanpur Civic Portal.
        
Available categories: ${categories.map(c => c.name.en).join(', ')}
Total reports in system: ${reports.length}
Recent issues: ${reports.slice(-5).map(r => r.category).join(', ')}

You help citizens:
- Report civic issues
- Track their reports
- Understand the reporting process
- Find similar resolved issues
- Get updates on their area

Be friendly, helpful, and concise. Use emojis occasionally.`;
    }

    createChatUI() {
        const chatContainer = document.createElement('div');
        chatContainer.id = 'ai-chatbot';
        chatContainer.className = 'ai-chatbot-container';
        chatContainer.innerHTML = `
            <button class="chatbot-toggle" id="chatbot-toggle" aria-label="Open AI Assistant">
                <span class="chatbot-icon">🤖</span>
                <span class="chatbot-label">AI Assistant</span>
            </button>
            
            <div class="chatbot-window" id="chatbot-window">
                <div class="chatbot-header">
                    <div class="chatbot-title">
                        <span class="bot-avatar">🤖</span>
                        <div>
                            <div class="bot-name">AI Assistant</div>
                            <div class="bot-status">Online</div>
                        </div>
                    </div>
                    <div class="chatbot-actions">
                        <button class="btn-icon" onclick="aiChatbot.clearHistory()" title="Clear chat">
                            🗑️
                        </button>
                        <button class="btn-icon" onclick="aiChatbot.toggleChat()" title="Close">
                            ✕
                        </button>
                    </div>
                </div>
                
                <div class="chatbot-messages" id="chatbot-messages">
                    ${this.conversationHistory.length === 0 ? `
                        <div class="welcome-message">
                            <div class="welcome-icon">👋</div>
                            <h3>Hello! I'm your AI Assistant</h3>
                            <p>I can help you with:</p>
                            <ul>
                                <li>🔍 Finding and reporting issues</li>
                                <li>📊 Checking report status</li>
                                <li>💡 Suggesting solutions</li>
                                <li>❓ Answering questions</li>
                            </ul>
                            <p>Try asking: "How do I report a pothole?"</p>
                        </div>
                    ` : this.renderMessages()}
                </div>
                
                <div class="chatbot-input-area">
                    <div class="quick-actions" id="quick-actions">
                        <button class="quick-btn" onclick="aiChatbot.quickMessage('How do I report an issue?')">
                            📢 Report Help
                        </button>
                        <button class="quick-btn" onclick="aiChatbot.quickMessage('Show my reports')">
                            📋 My Reports
                        </button>
                        <button class="quick-btn" onclick="aiChatbot.quickMessage('What are common issues?')">
                            🔍 Common Issues
                        </button>
                    </div>
                    <div class="input-container">
                        <textarea 
                            id="chatbot-input" 
                            placeholder="Type your message..."
                            rows="1"
                            maxlength="500"
                        ></textarea>
                        <button class="send-btn" id="chatbot-send" onclick="aiChatbot.sendMessage()">
                            ➤
                        </button>
                    </div>
                    ${!this.apiKey ? `
                        <div class="api-key-notice">
                            ⚠️ <a href="#" onclick="aiChatbot.showAPIKeySetup(); return false;">Set API Key</a> for advanced AI features
                        </div>
                    ` : ''}
                </div>
            </div>
        `;

        document.body.appendChild(chatContainer);
    }

    setupEventListeners() {
        const toggle = document.getElementById('chatbot-toggle');
        const input = document.getElementById('chatbot-input');

        if (toggle) {
            toggle.addEventListener('click', () => this.toggleChat());
        }

        if (input) {
            input.addEventListener('keypress', (e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    this.sendMessage();
                }
            });

            // Auto-resize textarea
            input.addEventListener('input', () => {
                input.style.height = 'auto';
                input.style.height = Math.min(input.scrollHeight, 120) + 'px';
            });
        }
    }

    toggleChat() {
        this.isOpen = !this.isOpen;
        const window = document.getElementById('chatbot-window');
        const toggle = document.getElementById('chatbot-toggle');

        if (this.isOpen) {
            window.classList.add('open');
            toggle.classList.add('hidden');
            document.getElementById('chatbot-input')?.focus();
        } else {
            window.classList.remove('open');
            toggle.classList.remove('hidden');
        }
    }

    async sendMessage() {
        const input = document.getElementById('chatbot-input');
        const message = input.value.trim();

        if (!message) return;

        // Add user message
        this.addMessage('user', message);
        input.value = '';
        input.style.height = 'auto';

        // Show typing indicator
        this.showTyping();

        // Get AI response
        const response = await this.getAIResponse(message);

        // Remove typing indicator
        this.hideTyping();

        // Add AI response
        this.addMessage('assistant', response);

        // Save history
        this.saveHistory();
    }

    quickMessage(message) {
        document.getElementById('chatbot-input').value = message;
        this.sendMessage();
    }

    async getAIResponse(userMessage) {
        // Try Gemini API first
        if (this.apiKey) {
            try {
                const response = await this.callGeminiAPI(userMessage);
                return response;
            } catch (error) {
                console.error('Gemini API error:', error);
                // Fall back to rule-based responses
            }
        }

        // Rule-based responses as fallback
        return this.getRuleBasedResponse(userMessage);
    }

    async callGeminiAPI(userMessage) {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${this.apiKey}`;

        const messages = [
            { role: 'user', parts: [{ text: this.context }] },
            ...this.conversationHistory.slice(-10), // Last 10 messages for context
            { role: 'user', parts: [{ text: userMessage }] }
        ];

        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: messages.map(m => ({
                    role: m.role === 'assistant' ? 'model' : 'user',
                    parts: [{ text: typeof m.content === 'string' ? m.content : m.parts[0].text }]
                }))
            })
        });

        if (!response.ok) {
            throw new Error(`API error: ${response.status}`);
        }

        const data = await response.json();
        return data.candidates[0].content.parts[0].text;
    }

    getRuleBasedResponse(userMessage) {
        const msg = userMessage.toLowerCase();

        // Report-related queries
        if (msg.includes('report') && (msg.includes('how') || msg.includes('submit'))) {
            return `📢 **To report an issue:**

1. Click the "Report Issue" button
2. Fill in the details (title, description, location)
3. Add a photo if possible
4. Select the category
5. Submit!

You'll earn points and can track it in "My Reports". Need help with a specific step?`;
        }

        if (msg.includes('my report') || msg.includes('track')) {
            const userReports = window.app?.reports?.filter(r =>
                r.reporterId === window.app?.currentUser?.phone
            ) || [];

            if (userReports.length === 0) {
                return "📋 You haven't submitted any reports yet. Click 'Report Issue' to get started!";
            }

            return `📋 **Your Reports:** ${userReports.length} total

${userReports.slice(0, 3).map(r =>
                `• ${r.id}: ${r.title || 'Report'} - ${r.status}`
            ).join('\n')}

${userReports.length > 3 ? `\n...and ${userReports.length - 3} more. Check "My Reports" section!` : ''}`;
        }

        // Common issues
        if (msg.includes('common') || msg.includes('frequent')) {
            const categories = CONFIG.CATEGORIES || [];
            return `🔍 **Most Common Issues:**

${categories.slice(0, 5).map((c, i) =>
                `${i + 1}. ${c.icon} ${c.name.en}`
            ).join('\n')}

Which one are you facing?`;
        }

        // Points/Rewards
        if (msg.includes('point') || msg.includes('reward')) {
            return `🎁 **Earning Points:**

• Report Issue: +50 points
• Comment: +10 points
• Upvote: +5 points
• Verify Report: +15 points
• Daily Login: +10-100 points (streak bonus!)

Check your tier for multipliers!`;
        }

        // Category suggestions
        if (msg.includes('pothole') || msg.includes('road')) {
            return "🚧 Sounds like a **Road Maintenance** issue! I can help you report it. Would you like me to guide you through the process?";
        }

        if (msg.includes('garbage') || msg.includes('waste') || msg.includes('trash')) {
            return "🗑️ That's a **Waste Management** concern. You can report it with a photo of the location. Want help submitting it?";
        }

        if (msg.includes('light') || msg.includes('street lamp')) {
            return "💡 **Street Light** issues are important for safety! Report it with the exact location and we'll notify authorities.";
        }

        // General help
        if (msg.includes('help')) {
            return `❓ **I can help you with:**

• 📢 Reporting civic issues
• 📊 Tracking your reports
• 🎯 Understanding the process
• 🏆 Earning rewards
• 🔍 Finding similar issues

What would you like to know?`;
        }

        // Default response
        return `I understand you're asking about "${userMessage}". 

While I'm still learning, I can help you:
• Report civic issues
• Track your submissions
• Answer common questions

Could you rephrase your question, or ask about reporting, tracking, or rewards?`;
    }

    addMessage(role, content) {
        const message = {
            role,
            content,
            timestamp: new Date().toISOString()
        };

        this.conversationHistory.push(message);

        const messagesContainer = document.getElementById('chatbot-messages');
        if (messagesContainer) {
            // Remove welcome message if exists
            const welcome = messagesContainer.querySelector('.welcome-message');
            if (welcome) welcome.remove();

            const messageEl = this.createMessageElement(message);
            messagesContainer.appendChild(messageEl);
            messagesContainer.scrollTop = messagesContainer.scrollHeight;
        }
    }

    createMessageElement(message) {
        const div = document.createElement('div');
        div.className = `chat-message ${message.role}`;

        const time = new Date(message.timestamp).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit'
        });

        div.innerHTML = `
            <div class="message-avatar">${message.role === 'user' ? '👤' : '🤖'}</div>
            <div class="message-content">
                <div class="message-text">${this.formatMessage(message.content)}</div>
                <div class="message-time">${time}</div>
            </div>
        `;

        return div;
    }

    formatMessage(text) {
        // Convert markdown-style formatting
        return text
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/\n/g, '<br>');
    }

    renderMessages() {
        return this.conversationHistory.map(m =>
            this.createMessageElement(m).outerHTML
        ).join('');
    }

    showTyping() {
        const messagesContainer = document.getElementById('chatbot-messages');
        const typing = document.createElement('div');
        typing.className = 'typing-indicator';
        typing.id = 'typing-indicator';
        typing.innerHTML = `
            <div class="message-avatar">🤖</div>
            <div class="typing-dots">
                <span></span>
                <span></span>
                <span></span>
            </div>
        `;
        messagesContainer.appendChild(typing);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    hideTyping() {
        document.getElementById('typing-indicator')?.remove();
    }

    clearHistory() {
        if (confirm('Clear all chat history?')) {
            this.conversationHistory = [];
            this.saveHistory();

            const messagesContainer = document.getElementById('chatbot-messages');
            if (messagesContainer) {
                messagesContainer.innerHTML = '<div class="welcome-message"><div class="welcome-icon">👋</div><p>Chat cleared! How can I help you?</p></div>';
            }
        }
    }

    showAPIKeySetup() {
        const key = prompt('Enter your Google Gemini API Key:\n\n(Get it from: https://makersuite.google.com/app/apikey)');
        if (key) {
            this.setAPIKey(key);
            alert('API Key saved! AI features are now enhanced.');
            location.reload();
        }
    }
}

// Initialize
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.aiChatbot = new AIChatbot();
    });
} else {
    window.aiChatbot = new AIChatbot();
}
