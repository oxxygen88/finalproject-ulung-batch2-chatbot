document.addEventListener('DOMContentLoaded', () => {
    const chatForm = document.getElementById('chat-form');
    const userInput = document.getElementById('user-input');
    const chatBox = document.getElementById('chat-box');

    const conversationHistory = [];

    const formatResponse = (text) => {
        let html = text;

        // Escape basic HTML to prevent injection, just in case.
        html = html.replace(/</g, '&lt;').replace(/>/g, '&gt;');

        // --- separators
        html = html.replace(/^---(.*?)---$/gm, '<hr><p style="text-align: center;"><strong>$1</strong></p>');
        html = html.replace(/^---$/gm, '<hr>');

        // Headings (HARI 1, etc.)
        html = html.replace(/^(HARI \d+:.*)$/gm, '<h4>$1</h4>');

        // Bold and Italic
        html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');

        // Lists - simple visual indentation with non-breaking spaces
        html = html.replace(/^\s*-\s/gm, '&nbsp;&nbsp;-&nbsp;');
        html = html.replace(/^\s*\*\s/gm, '&nbsp;&nbsp;&nbsp;&nbsp;*&nbsp;');
        
        // Final newlines to <br>
        html = html.replace(/\n/g, '<br>');

        return html;
    };

    const addMessage = (role, text, isHtml = false) => {
        const messageElement = document.createElement('div');
        messageElement.classList.add('message', `${role}-message`);
        
        const p = document.createElement('p');
        if (isHtml) {
            p.innerHTML = text;
        } else {
            p.textContent = text;
        }
        
        messageElement.appendChild(p);
        chatBox.appendChild(messageElement);
        chatBox.scrollTop = chatBox.scrollHeight;
        return messageElement;
    };
    
    const updateLastBotMessage = (text, isHtml = false) => {
        const thinkingMessage = chatBox.querySelector('.thinking-message');
        if (thinkingMessage) {
            const p = thinkingMessage.querySelector('p');
            if (isHtml) {
                p.innerHTML = text;
            } else {
                p.textContent = text;
            }
            thinkingMessage.classList.remove('thinking-message');
        }
    };

    chatForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const userText = userInput.value.trim();
        if (userText === '') return;

        addMessage('user', userText);
        conversationHistory.push({ role: 'user', text: userText });
        userInput.value = '';

        const thinkingMessage = addMessage('model', 'Thinking...');
        thinkingMessage.classList.add('thinking-message');

        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    conversation: conversationHistory
                }),
            });

            if (!response.ok) {
                updateLastBotMessage('Failed to get response from server.');
                return;
            }

            const data = await response.json();

            if (data.result) {
                const formattedResult = formatResponse(data.result);
                updateLastBotMessage(formattedResult, true);
                conversationHistory.push({ role: 'model', text: data.result });
            } else {
                updateLastBotMessage('Sorry, no response received.');
            }
        } catch (error) {
            console.error('Error fetching chat response:', error);
            updateLastBotMessage('Failed to get response from server.');
        }
    });
});
