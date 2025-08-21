const onboardingModal = document.getElementById('onboardingModal');
const onboardingForm = document.getElementById('onboardingForm');
const sidebar = document.getElementById('sidebar');
const sidebarToggle = document.getElementById('sidebarToggle');
const mobileSidebarToggle = document.getElementById('mobileSidebarToggle');
const messagesContainer = document.getElementById('messagesContainer');
const pdfUploadCenter = document.getElementById('pdfUploadCenter');
const uploadIconBtn = document.getElementById('uploadIconBtn');
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const uploadBtn = document.getElementById('uploadBtn');
const fileInput = document.getElementById('fileInput');
const typingIndicator = document.getElementById('typingIndicator');
const chatHistory = document.getElementById('chatHistory');
const namespaceInput = document.getElementById('namespaceInput');
const editNamespaceBtn = document.getElementById('editNamespaceBtn');
const deleteNamespaceBtn = document.getElementById('deleteNamespaceBtn');
const displayUsername = document.getElementById('displayUsername');
const displayNamespace = document.getElementById('displayNamespace');
const switchUserBtn = document.getElementById('switchUserBtn');
const deleteChatBtn = document.getElementById('deleteChatBtn');

// State
let currentUser = null;
let currentNamespace = 'default';
let currentChatId = null;
let isProcessing = false;
let chatHistoryData = [];

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    loadUserData();
    setupEventListeners();
});

function loadUserData() {
    const userData = localStorage.getItem('pdfChatUser');
    if (userData) {
        currentUser = JSON.parse(userData);
        currentNamespace = currentUser.namespace || 'default';
        hideOnboarding();
        updateUI();
        loadChatHistory();
    } else {
        showOnboarding();
    }
}

function showOnboarding() {
    onboardingModal.style.display = 'flex';
}

function hideOnboarding() {
    onboardingModal.style.display = 'none';
}

function updateUI() {
    displayUsername.textContent = currentUser?.username || 'Guest';
    displayNamespace.textContent = currentNamespace;
    namespaceInput.value = currentNamespace;
}

function setupEventListeners() {
    // Onboarding
    onboardingForm.addEventListener('submit', handleOnboarding);

    // Sidebar
    sidebarToggle.addEventListener('click', toggleSidebar);
    mobileSidebarToggle?.addEventListener('click', toggleMobileSidebar);

    // Namespace management
    namespaceInput.addEventListener('change', updateNamespace);
    editNamespaceBtn.addEventListener('click', editNamespace);
    deleteNamespaceBtn.addEventListener('click', deleteNamespace);

    // User and chat management
    switchUserBtn.addEventListener('click', switchUser);
    deleteChatBtn.addEventListener('click', deleteCurrentChat);

    // File upload
    uploadBtn.addEventListener('click', () => fileInput.click());
    uploadIconBtn.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', handleFileUpload);

    // Message input
    messageInput.addEventListener('input', autoResizeInput);
    messageInput.addEventListener('keydown', handleInputKeydown);
    sendBtn.addEventListener('click', sendMessage);

    // Drag and drop
    setupDragAndDrop();
}

function handleOnboarding(e) {
    e.preventDefault();
    const username = document.getElementById('usernameInput').value.trim();
    const userId = document.getElementById('userIdInput').value.trim();
    const namespace = document.getElementById('initialNamespaceInput').value.trim() || 'default';

    if (!username || !userId) {
        alert('Please fill in all required fields');
        return;
    }

    currentUser = { username, userId, namespace };
    currentNamespace = namespace;
    localStorage.setItem('pdfChatUser', JSON.stringify(currentUser));

    hideOnboarding();
    updateUI();
    loadChatHistory();
    messageInput.focus();
}

function toggleSidebar() {
    sidebar.classList.toggle('collapsed');
}

function toggleMobileSidebar() {
    sidebar.classList.toggle('show');
}

function updateNamespace() {
    const newNamespace = namespaceInput.value.trim() || 'default';
    if (newNamespace !== currentNamespace) {
        currentNamespace = newNamespace;
        currentUser.namespace = newNamespace;
        localStorage.setItem('pdfChatUser', JSON.stringify(currentUser));
        updateUI();
        loadChatHistory();
        clearMessages();
    }
}

function editNamespace() {
    const newName = prompt('Enter new namespace name:', currentNamespace);
    if (newName && newName.trim() && newName.trim() !== currentNamespace) {
        currentNamespace = newName.trim();
        currentUser.namespace = currentNamespace;
        localStorage.setItem('pdfChatUser', JSON.stringify(currentUser));
        updateUI();
        loadChatHistory();
    }
}

function deleteNamespace() {
    if (currentNamespace === 'default') {
        alert('Cannot delete the default namespace');
        return;
    }

    if (confirm(`Are you sure you want to delete the "${currentNamespace}" namespace and all its chat history?`)) {
        const allHistory = JSON.parse(localStorage.getItem('chatHistory') || '{}');
        delete allHistory[currentNamespace];
        localStorage.setItem('chatHistory', JSON.stringify(allHistory));
        currentNamespace = 'default';
        currentUser.namespace = 'default';
        localStorage.setItem('pdfChatUser', JSON.stringify(currentUser));
        updateUI();
        loadChatHistory();
        clearMessages();
    }
}

function loadChatHistory() {
    const allHistory = JSON.parse(localStorage.getItem('chatHistory') || '{}');
    chatHistoryData = allHistory[currentNamespace] || [];
    renderChatHistory();
}

function saveChatHistory() {
    const allHistory = JSON.parse(localStorage.getItem('chatHistory') || '{}');
    allHistory[currentNamespace] = chatHistoryData;
    localStorage.setItem('chatHistory', JSON.stringify(allHistory));
}

function renderChatHistory() {
    chatHistory.innerHTML = '';

    if (chatHistoryData.length === 0) {
        chatHistory.innerHTML = '<div style="padding: 20px; text-align: center; color: #94a3b8; font-size: 0.875rem;">No chat history yet</div>';
        return;
    }

    chatHistoryData.forEach((chat, index) => {
        const historyItem = document.createElement('div');
        historyItem.className = 'history-item';
        historyItem.innerHTML = `
            <div class="history-title">${chat.title}</div>
            <div class="history-preview">${chat.preview}</div>
        `;
        historyItem.addEventListener('click', () => loadChat(index));
        chatHistory.appendChild(historyItem);
    });
}

function createNewChat(firstMessage) {
    const chatId = Date.now().toString();
    const newChat = {
        id: chatId,
        title: firstMessage.substring(0, 50) + (firstMessage.length > 50 ? '...' : ''),
        preview: firstMessage.substring(0, 100) + (firstMessage.length > 100 ? '...' : ''),
        messages: [],
        timestamp: new Date().toISOString()
    };

    chatHistoryData.unshift(newChat);
    currentChatId = chatId;
    saveChatHistory();
    renderChatHistory();
    return newChat;
}

function loadChat(index) {
    const chat = chatHistoryData[index];
    if (!chat) return;

    currentChatId = chat.id;
    clearMessages();

    chat.messages.forEach(msg => {
        if (msg.type === 'bot' && msg.isList) {
            addListMessage(msg.content, false);
        } else {
            addMessage(msg.content, msg.type, false);
        }
    });

    document.querySelectorAll('.history-item').forEach((item, i) => {
        item.classList.toggle('active', i === index);
    });
}

function addMessage(content, type = 'user', save = true) {
    if (pdfUploadCenter.style.display !== 'none') {
        pdfUploadCenter.style.display = 'none';
    }

    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    messageDiv.textContent = content;
    messagesContainer.appendChild(messageDiv);
    scrollToBottom();

    if (save && currentChatId) {
        const chat = chatHistoryData.find(c => c.id === currentChatId);
        if (chat) {
            chat.messages.push({ content, type, timestamp: new Date().toISOString(), isList: false });
            saveChatHistory();
        }
    }

    return messageDiv;
}

function addListMessage(content, save = true) {
    if (pdfUploadCenter.style.display !== 'none') {
        pdfUploadCenter.style.display = 'none';
    }

    const messageDiv = document.createElement('div');
    messageDiv.className = 'message bot';

    let answer, sources;
    try {
        const parsed = JSON.parse(content);
        answer = parsed.answer || [content];
        sources = parsed.sources || [];
    } catch (e) {
        answer = [content];
        sources = [];
    }

    // Determine if the answer is a single paragraph or a list
    const isSingleParagraph = answer.length === 1;
    if (isSingleParagraph) {
        messageDiv.className += ' paragraph-message';
        messageDiv.textContent = answer[0];
    } else {
        messageDiv.className += ' list-message';
        const list = document.createElement('ol');
        list.style.paddingLeft = '1.5em';
        answer.forEach(item => {
            const li = document.createElement('li');
            li.textContent = item;
            li.style.marginBottom = '0.5em';
            list.appendChild(li);
        });
        messageDiv.appendChild(list);
    }

    // Append sources if available
    if (sources.length > 0) {
        const sourcesDiv = document.createElement('div');
        sourcesDiv.className = 'sources';
        sourcesDiv.style.fontSize = '0.8em';
        sourcesDiv.style.color = '#6b7280';
        sourcesDiv.style.marginTop = '0.5em';
        sourcesDiv.textContent = `Sources: ${sources.join(', ')}`;
        messageDiv.appendChild(sourcesDiv);
    }

    messagesContainer.appendChild(messageDiv);
    scrollToBottom();

    if (save && currentChatId) {
        const chat = chatHistoryData.find(c => c.id === currentChatId);
        if (chat) {
            chat.messages.push({
                content,
                type: 'bot',
                timestamp: new Date().toISOString(),
                isList: !isSingleParagraph
            });
            saveChatHistory();
        }
    }

    return messageDiv;
}

function clearMessages() {
    messagesContainer.innerHTML = `
        <div class="pdf-upload-center" id="pdfUploadCenter">
            <div class="upload-icon tooltip" id="uploadIconBtn" data-tooltip="Click to upload PDFs">
                <i class="fas fa-file-pdf"></i>
            </div>
            <div class="upload-text">Upload your PDF to start searching</div>
            <div class="upload-subtitle">
                Drag and drop PDF files here or click the icon above to browse files.<br>
                Your documents will be processed and ready for intelligent search.
            </div>
        </div>
    `;
    const newUploadIconBtn = document.getElementById('uploadIconBtn');
    newUploadIconBtn.addEventListener('click', () => fileInput.click());
}

function autoResizeInput() {
    messageInput.style.height = 'auto';
    messageInput.style.height = Math.min(messageInput.scrollHeight, 120) + 'px';
}

function handleInputKeydown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
}

function showTyping() {
    typingIndicator.classList.add('show');
    scrollToBottom();
}

function hideTyping() {
    typingIndicator.classList.remove('show');
}

function scrollToBottom() {
    setTimeout(() => {
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }, 50);
}

async function sendMessage() {
    const message = messageInput.value.trim();
    if (!message || isProcessing) return;

    isProcessing = true;
    sendBtn.disabled = true;
    sendBtn.classList.add('loading');

    if (!currentChatId) {
        createNewChat(message);
    }

    addMessage(message, 'user');
    messageInput.value = '';
    autoResizeInput();
    showTyping();

    try {
        const url = `http://127.0.0.1:4545/retrieve?query=${encodeURIComponent(message)}&namespace=${encodeURIComponent(currentNamespace)}`;
        const response = await fetch(url);

        hideTyping();

        if (response.ok) {
            const result = await response.json();
            if (result.answer && result.answer.length > 0) {
                addListMessage(JSON.stringify({ answer: result.answer, sources: result.sources }));
            } else {
                addMessage('No results found for your query. Try uploading some PDFs first or check your namespace.', 'bot');
            }
        } else {
            const errorText = await response.text();
            try {
                const errorObj = JSON.parse(errorText);
                addMessage(`Search failed: ${errorObj.detail || errorText}`, 'error');
            } catch {
                addMessage(`Search failed: ${errorText}`, 'error');
            }
        }
    } catch (error) {
        hideTyping();
        addMessage(`Network error: ${error.message}`, 'error');
        console.error('Search error:', error);
    }

    isProcessing = false;
    sendBtn.disabled = false;
    sendBtn.classList.remove('loading');
    messageInput.focus();
}

async function handleFileUpload(e) {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    for (const file of files) {
        if (file.type !== 'application/pdf') {
            addMessage(`Skipped ${file.name}: Only PDF files are supported`, 'error');
            continue;
        }

        isProcessing = true;
        sendBtn.disabled = true;
        uploadBtn.disabled = true;

        if (!currentChatId) {
            createNewChat(`Uploaded ${file.name}`);
        }

        addMessage(`Uploading ${file.name}...`, 'system');
        showTyping();

        try {
            const formData = new FormData();
            formData.append('file', file);

            const response = await fetch(`http://127.0.0.1:4545/upload?namespace=${encodeURIComponent(currentNamespace)}`, {
                method: 'POST',
                body: formData
            });

            hideTyping();

            if (response.ok) {
                addMessage(`✅ Successfully uploaded ${file.name}`, 'system');
                pdfUploadCenter.style.display = 'none';
            } else {
                const errorText = await response.text();
                addMessage(`❌ Failed to upload ${file.name}: ${errorText}`, 'error');
            }
        } catch (error) {
            hideTyping();
            addMessage(`❌ Network error uploading ${file.name}: ${error.message}`, 'error');
            console.error('Upload error:', error);
        }
    }

    isProcessing = false;
    sendBtn.disabled = false;
    uploadBtn.disabled = false;
    fileInput.value = '';
}

function setupDragAndDrop() {
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        messagesContainer.addEventListener(eventName, preventDefaults, false);
        document.body.addEventListener(eventName, preventDefaults, false);
    });

    ['dragenter', 'dragover'].forEach(eventName => {
        messagesContainer.addEventListener(eventName, highlight, false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        messagesContainer.addEventListener(eventName, unhighlight, false);
    });

    messagesContainer.addEventListener('drop', handleDrop, false);

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    function highlight() {
        messagesContainer.style.background = '#f0f9ff';
    }

    function unhighlight() {
        messagesContainer.style.background = '';
    }

    function handleDrop(e) {
        const dt = e.dataTransfer;
        const files = dt.files;

        const pdfFiles = Array.from(files).filter(file => file.type === 'application/pdf');
        if (pdfFiles.length > 0) {
            fileInput.files = dt.files;
            fileInput.dispatchEvent(new Event('change'));
        }
    }
}

document.addEventListener('click', (e) => {
    if (window.innerWidth <= 768 && sidebar.classList.contains('show')) {
        if (!sidebar.contains(e.target) && !mobileSidebarToggle.contains(e.target)) {
            sidebar.classList.remove('show');
        }
    }
});

function switchUser() {
    if (confirm('Are you sure you want to switch users? This will clear your current session.')) {
        localStorage.removeItem('pdfChatUser');
        currentUser = null;
        currentNamespace = 'default';
        currentChatId = null;
        chatHistoryData = [];
        clearMessages();
        chatHistory.innerHTML = '';
        showOnboarding();
    }
}

function deleteCurrentChat() {
    if (!currentChatId) {
        alert('No active chat to delete.');
        return;
    }

    if (confirm('Are you sure you want to delete the current chat? This action cannot be undone.')) {
        chatHistoryData = chatHistoryData.filter(chat => chat.id !== currentChatId);
        saveChatHistory();
        currentChatId = null;
        clearMessages();
        loadChatHistory();
        alert('Chat deleted successfully.');
    }
}