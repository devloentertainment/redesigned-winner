let currentUser = null;
let messages = [];
let onlineUsers = new Map();
let typingTimer = null;
let socket = null;
let localSessionId = null;
let localPollTimer = null;
let localHeartbeatTimer = null;
let transportMode = 'websocket';
let serverBaseUrl = '';
let uploadedFile = null;
let uploadedFileType = null;
let currentEditingMessage = null;
let currentActionsMessage = null;
let currentOtherActionsMessage = null;

// Settings variables
let settings = {
    darkMode: false,
    fontSize: 'medium',
    messageDensity: 'normal',
    profanityFilter: true,
    showTimestamps: true,
    soundEffects: false,
    typingIndicators: true,
    desktopNotifications: false,
    mentionAlerts: true,
    messagePreview: false,
    readReceipts: true,
    onlineStatus: true,
    typingPrivacy: false
};

// Comprehensive profanity filter word list (cleaned to avoid false positives)
const profanityWords = [
    // English swear words
    'fuck', 'fucking', 'fucked', 'fucker', 'fuckwit', 'fuckface',
    'shit', 'shitty', 'shitting', 'shithead', 'bullshit', 'horseshit', 'apeshit',
    'damn', 'dammit', 'damned', 'goddamn', 'goddammit',
    'hell', 'hellish',
    'bitch', 'bitching', 'bitched', 'sonofabitch', 'bitchass',
    'bastard', 'bastards', 'lousybastard',
    'ass', 'asshole', 'assholes', 'asshat', 'assclown', 'dumbass', 'smartass',
    'crap', 'crappy', 'crapload', 'pieceofcrap',
    'piss', 'pissed', 'pissing', 'pissedoff', 'pisspoor',
    'dick', 'dickhead', 'dickface', 'dickless', 'dickwad',
    'cock', 'cocksucker', 'cockhead', 'cockface',
    'pussy', 'cunt', 'cunting', 'cunted', 'cuntface', 'cunty',
    'whore', 'whores', 'whoreish', 'manwhore',
    'slut', 'sluts', 'slutty', 'slutbag', 'manslut',
    'twat', 'twats', 'twatwaffle',
    'wanker', 'wankers', 'wanking',
    'motherfucker', 'motherfucking',
    'cock sucker', 'cock-sucker',
    'son of a bitch', 'sonofabitch',
    'piece of shit', 'pieceofshit',
    'holy shit', 'holyshit', 'holycrap',
    'what the fuck', 'whatthefuck', 'wtf',
    'for fuck sake', 'forfucksake',
    'go to hell', 'gotohell',
    'blow job', 'blowjob',
    'hand job', 'handjob',
    'bullshit', 'bullshitting',
    'clusterfuck', 'clusterfucked',
    'dumbass', 'dumbasses',
    'jackass', 'jackasses',
    'smartass', 'smartasses',
    'shithead', 'shitheads',
    'asswipe', 'asswipes',
    'dipshit', 'dipshits',
    'craphead', 'crapheads',
    'goddamn', 'goddammit',
    'jesus christ', 'jesuschrist',
    'for christ sake', 'forchristsake',
    'damn it', 'damnit', 'dammit',
    'what the hell', 'whatthehell',
    'son of a gun', 'sonofagun',
    'kiss my ass', 'kissmyass',
    'screw you', 'screwy',
    'bite me', 'biteme',
    'piss off', 'pissoff',
    'fuck off', 'fuckoff',
    'get lost', 'getlost',
    'shut up', 'shutup',
    'shut the fuck up', 'shutthefuckup',
    'stfu',
    // Racial slurs (filtered for safety)
    'nigger', 'nigga', 'nigers', 'niggr',
    'chink', 'chinks', 'chinky',
    'spic', 'spics', 'spick',
    'kike', 'kikes', 'kike',
    'gook', 'gooks', 'gooky',
    'wetback', 'wetbacks',
    'sandnigger', 'sandniggers',
    'camel jockey', 'cameljockey',
    'towelhead', 'towelheads',
    'raghead', 'ragheads',
    // Homophobic slurs
    'faggot', 'faggots', 'fag', 'fags',
    'dyke', 'dykes', 'dykey',
    'queer', 'queers', 'queerish',
    'homo', 'homos', 'homophobic',
    // Religious insults
    'jesus freak', 'jesusfreak',
    'bible thumper', 'biblethumper',
    // Body parts insults
    'boob', 'boobs', 'boobies',
    'tit', 'tits', 'titties',
    'nutsack', 'nutsack',
    'ball sack', 'ballsack',
    'testicles', 'testicle',
    'penis', 'penises',
    'vagina', 'vaginas',
    // Sexual acts
    'rape', 'raped', 'raping',
    'molest', 'molested', 'molesting',
    'sexual assault', 'sexualassault',
    // Violence
    'kill', 'killing', 'killed',
    'murder', 'murdering', 'murdered',
    'suicide', 'suicidal',
    'death', 'dead', 'die',
    'torture', 'torturing',
    'abuse', 'abusing', 'abused',
    // General offensive
    'retard', 'retarded', 'retards',
    'idiot', 'idiots', 'idiotic',
    'stupid', 'stupider', 'stupidest',
    'moron', 'morons', 'moronic',
    'imbecile', 'imbeciles',
    'loser', 'losers', 'loserish',
    'jerk', 'jerks', 'jerky',
    'creep', 'creeps', 'creepy',
    'weirdo', 'weirdos', 'weirdish',
    'freak', 'freaks', 'freaky',
    'psycho', 'psychos', 'psychotic',
    'insane', 'insanity',
    'crazy', 'crazier', 'craziest',
    'mad', 'madder', 'maddest',
    'nuts', 'nutty',
    'bonkers',
    'screwed', 'screwedup',
    'messed', 'messedup',
    'fuckedup',
    // Drug related
    'weed', 'marijuana', 'cocaine', 'coke', 'crack',
    'heroin', 'meth', 'lsd', 'ecstasy', 'mdma'
];

// Load settings from localStorage
function loadSettings() {
    const savedSettings = localStorage.getItem('chatroom_settings');
    if (savedSettings) {
        settings = { ...settings, ...JSON.parse(savedSettings) };
        applySettings();
    }
}

// Save settings to localStorage
function saveSettings() {
    localStorage.setItem('chatroom_settings', JSON.stringify(settings));
}

// Apply loaded settings
function applySettings() {
    // Apply dark mode
    if (settings.darkMode) {
        document.body.classList.add('dark-mode');
        document.getElementById('darkModeToggle').classList.add('active');
    }

    // Apply font size
    document.getElementById('fontSizeSelect').value = settings.fontSize;
    changeFontSize(settings.fontSize);

    // Apply message density
    document.getElementById('densitySelect').value = settings.messageDensity;
    changeMessageDensity(settings.messageDensity);

    // Apply toggle states
    setToggleState('profanityToggle', settings.profanityFilter);
    setToggleState('timestampsToggle', settings.showTimestamps);
    setToggleState('soundToggle', settings.soundEffects);
    setToggleState('typingToggle', settings.typingIndicators);
    setToggleState('desktopToggle', settings.desktopNotifications);
    setToggleState('mentionToggle', settings.mentionAlerts);
    setToggleState('previewToggle', settings.messagePreview);
    setToggleState('readReceiptsToggle', settings.readReceipts);
    setToggleState('onlineStatusToggle', settings.onlineStatus);
    setToggleState('typingPrivacyToggle', settings.typingPrivacy);
}

// Set toggle switch state
function setToggleState(toggleId, isActive) {
    const toggle = document.getElementById(toggleId);
    if (isActive) {
        toggle.classList.add('active');
    } else {
        toggle.classList.remove('active');
    }
}

// Enhanced profanity filter function
function filterProfanity(text) {
    if (!settings.profanityFilter) return text;
    
    let filteredText = text;
    let hasProfanity = false;
    
    // Only use exact word boundaries to avoid false positives
    profanityWords.forEach(word => {
        // Create regex with word boundaries to match whole words only
        const regex = new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
        
        if (regex.test(filteredText)) {
            hasProfanity = true;
            filteredText = filteredText.replace(regex, match => {
                return '*'.repeat(match.length);
            });
        }
    });
    
    // Additional pattern matching only for obvious variations (not single letters)
    const obviousPatterns = [
        /f[\*\@\/\\]+ck/gi,
        /sh[\*\@\/\\]+t/gi,
        /b[\*\@\/\\]+tch/gi,
        /d[\*\@\/\\]+ck/gi,
        /c[\*\@\/\\]+nt/gi,
        /p[\*\@\/\\]+ss[\*\@\/\\]+/gi
    ];
    
    obviousPatterns.forEach(pattern => {
        if (pattern.test(filteredText)) {
            hasProfanity = true;
            filteredText = filteredText.replace(pattern, match => {
                return '*'.repeat(match.length);
            });
        }
    });
    
    // Check if any words were filtered
    if (hasProfanity) {
        return filteredText + ' <span class="message-filtered">(filtered)</span>';
    }
    
    return filteredText;
}

// Settings panel functions
function toggleSettings() {
    const panel = document.getElementById('settingsPanel');
    const overlay = document.getElementById('settingsOverlay');
    const badge = document.getElementById('settingsBadge');
    
    panel.classList.toggle('open');
    overlay.classList.toggle('active');
    badge.style.display = 'none';
}

// Dark mode toggle
function toggleDarkMode() {
    settings.darkMode = !settings.darkMode;
    document.body.classList.toggle('dark-mode');
    document.getElementById('darkModeToggle').classList.toggle('active');
    saveSettings();
}

// Font size change
function changeFontSize(size) {
    settings.fontSize = size;
    const root = document.documentElement;
    
    switch(size) {
        case 'small':
            root.style.fontSize = '14px';
            break;
        case 'medium':
            root.style.fontSize = '16px';
            break;
        case 'large':
            root.style.fontSize = '18px';
            break;
        case 'xlarge':
            root.style.fontSize = '20px';
            break;
    }
    saveSettings();
}

// Message density change
function changeMessageDensity(density) {
    settings.messageDensity = density;
    const messages = document.querySelectorAll('.message');
    
    messages.forEach(message => {
        message.style.marginBottom = density === 'compact' ? '0.5rem' : 
                                       density === 'comfortable' ? '1.5rem' : '1rem';
    });
    saveSettings();
}

// Profanity filter toggle
function toggleProfanityFilter() {
    settings.profanityFilter = !settings.profanityFilter;
    document.getElementById('profanityToggle').classList.toggle('active');
    saveSettings();
    
    // Refresh messages to apply/remove filter
    displayMessages();
}

// Timestamps toggle
function toggleTimestamps() {
    settings.showTimestamps = !settings.showTimestamps;
    document.getElementById('timestampsToggle').classList.toggle('active');
    saveSettings();
    
    // Show/hide timestamps
    const timestamps = document.querySelectorAll('.message-time');
    timestamps.forEach(ts => {
        ts.style.display = settings.showTimestamps ? 'inline' : 'none';
    });
}

// Sound effects toggle
function toggleSound() {
    settings.soundEffects = !settings.soundEffects;
    document.getElementById('soundToggle').classList.toggle('active');
    saveSettings();
}

// Typing indicators toggle
function toggleTypingIndicators() {
    settings.typingIndicators = !settings.typingIndicators;
    document.getElementById('typingToggle').classList.toggle('active');
    saveSettings();
}

// Desktop notifications toggle
function toggleDesktopNotifications() {
    if (!settings.desktopNotifications && 'Notification' in window) {
        Notification.requestPermission().then(permission => {
            if (permission === 'granted') {
                settings.desktopNotifications = true;
                document.getElementById('desktopToggle').classList.add('active');
                saveSettings();
            }
        });
    } else {
        settings.desktopNotifications = false;
        document.getElementById('desktopToggle').classList.remove('active');
        saveSettings();
    }
}

// Mention alerts toggle
function toggleMentionAlerts() {
    settings.mentionAlerts = !settings.mentionAlerts;
    document.getElementById('mentionToggle').classList.toggle('active');
    saveSettings();
}

// Message preview toggle
function toggleMessagePreview() {
    settings.messagePreview = !settings.messagePreview;
    document.getElementById('previewToggle').classList.toggle('active');
    saveSettings();
}

// Read receipts toggle
function toggleReadReceipts() {
    settings.readReceipts = !settings.readReceipts;
    document.getElementById('readReceiptsToggle').classList.toggle('active');
    saveSettings();
}

// Online status toggle
function toggleOnlineStatus() {
    settings.onlineStatus = !settings.onlineStatus;
    document.getElementById('onlineStatusToggle').classList.toggle('active');
    saveSettings();
}

// Typing privacy toggle
function toggleTypingPrivacy() {
    settings.typingPrivacy = !settings.typingPrivacy;
    document.getElementById('typingPrivacyToggle').classList.toggle('active');
    saveSettings();
}

// Clear chat history
function clearChatHistory() {
    if (confirm('Are you sure you want to clear all chat history? This cannot be undone.')) {
        messages = [];
        localStorage.removeItem('chatroom_messages');
        displayMessages();
        addSystemMessage('Chat history cleared');
    }
}

// Export chat
function exportChat() {
    const chatData = {
        messages: messages,
        exportedAt: new Date().toISOString(),
        user: currentUser
    };
    
    const dataStr = JSON.stringify(chatData, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = `chatroom-export-${new Date().toISOString().split('T')[0]}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
}

// Reset settings
function resetSettings() {
    if (confirm('Are you sure you want to reset all settings to default?')) {
        settings = {
            darkMode: false,
            fontSize: 'medium',
            messageDensity: 'normal',
            profanityFilter: true,
            showTimestamps: true,
            soundEffects: false,
            typingIndicators: true,
            desktopNotifications: false,
            mentionAlerts: true,
            messagePreview: false,
            readReceipts: true,
            onlineStatus: true,
            typingPrivacy: false
        };
        
        localStorage.removeItem('chatroom_settings');
        applySettings();
        addSystemMessage('Settings reset to default');
    }
}

// Show notification badge
function showSettingsBadge() {
    const badge = document.getElementById('settingsBadge');
    badge.style.display = 'flex';
}

// Play notification sound
function playNotificationSound() {
    if (settings.soundEffects) {
        // Create a simple beep sound
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = 800;
        oscillator.type = 'sine';
        
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.1);
    }
}

// Show desktop notification
function showDesktopNotification(title, body) {
    if (settings.desktopNotifications && 'Notification' in window && Notification.permission === 'granted') {
        const notification = new Notification(title, {
            body: settings.messagePreview ? body : 'You have a new message',
            icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">💬</text></svg>'
        });
        
        setTimeout(() => notification.close(), 5000);
    }
}

// WebSocket connection setup
function connectWebSocket() {
    serverBaseUrl = getServerBaseUrl();

    if (shouldUseApiServer()) {
        connectLocalServer();
        return;
    }

    // Connect to Netlify Edge Function for WebSocket
    // For production deployment, this will connect to your Netlify site
    const wsUrl = `wss://${window.location.host}/.netlify/functions/websocket`;

    // Fallback for local development
    const localWsUrl = 'ws://localhost:8888/.netlify/functions/websocket';

    // Try production URL first, fallback to local dev
    const urlsToTry = [
        wsUrl, // Production Netlify URL
        localWsUrl, // Local development
        'wss://echo.websocket.org' // Last resort echo service
    ];

    let currentUrlIndex = 0;

    function tryConnect(url) {
        try {
            socket = new WebSocket(url);

            socket.onopen = function() {
                updateConnectionStatus(true);
                console.log('Connected to chat server at:', url);

                // Join the chatroom with user info
                if (currentUser) {
                    sendServerMessage({
                        type: 'join',
                        user: currentUser,
                        timestamp: new Date().toISOString()
                    });
                }
            };

            socket.onmessage = function(event) {
                try {
                    const data = JSON.parse(event.data);
                    handleServerMessage(data);
                } catch (e) {
                    console.log('Received non-JSON message:', event.data);
                    // Handle as echo response if needed
                    simulateChatResponse(event.data);
                }
            };

            socket.onclose = function() {
                updateConnectionStatus(false);
                console.log('Disconnected from chat server');

                // Try next URL
                currentUrlIndex++;
                if (currentUrlIndex < urlsToTry.length) {
                    setTimeout(() => tryConnect(urlsToTry[currentUrlIndex]), 2000);
                } else {
                    // All URLs failed, use offline mode
                    setTimeout(() => {
                        initLocalStorageMode();
                    }, 3000);
                }
            };

            socket.onerror = function(error) {
                console.error('WebSocket error:', error);
                updateConnectionStatus(false);
            };

        } catch (error) {
            console.error('Failed to connect to WebSocket:', error);
            updateConnectionStatus(false);

            // Try next URL
            currentUrlIndex++;
            if (currentUrlIndex < urlsToTry.length) {
                setTimeout(() => tryConnect(urlsToTry[currentUrlIndex]), 2000);
            } else {
                initLocalStorageMode();
            }
        }
    }

    // Start with production URL
    tryConnect(urlsToTry[0]);
}

function isLocalhostMode() {
    return ['localhost', '127.0.0.1'].includes(window.location.hostname);
}

function getConfiguredServerUrl() {
    if (window.CHAT_CONFIG && typeof window.CHAT_CONFIG.serverUrl === 'string' && window.CHAT_CONFIG.serverUrl.trim()) {
        return window.CHAT_CONFIG.serverUrl.trim();
    }

    const storedUrl = localStorage.getItem('chatroom_server_url');
    if (storedUrl && storedUrl.trim()) {
        return storedUrl.trim();
    }

    return '';
}

function getServerBaseUrl() {
    const configuredUrl = getConfiguredServerUrl();
    if (configuredUrl) {
        return configuredUrl.replace(/\/$/, '');
    }

    if (isLocalhostMode()) {
        return `${window.location.protocol}//${window.location.host}`;
    }

    return '';
}

function shouldUseApiServer() {
    return Boolean(serverBaseUrl);
}

async function localApi(path, options = {}) {
    if (!serverBaseUrl) {
        throw new Error('No chat server configured');
    }

    const response = await fetch(`${serverBaseUrl}${path}`, {
        method: options.method || 'GET',
        headers: {
            'Content-Type': 'application/json'
        },
        cache: 'no-store',
        body: options.body ? JSON.stringify(options.body) : undefined
    });

    if (!response.ok) {
        throw new Error(`Local API request failed: ${response.status}`);
    }

    return response.json();
}

async function connectLocalServer() {
    transportMode = 'local';

    try {
        const data = await localApi('/api/join', {
            method: 'POST',
            body: {
                user: currentUser
            }
        });

        localSessionId = data.sessionId;
        updateConnectionStatus(true);
        document.getElementById('connectionStatus').textContent = isLocalhostMode() ? 'Connected (Local Server)' : 'Connected (Global Server)';
        syncLocalState(data);
        startLocalPolling();
    } catch (error) {
        console.error('Failed to connect to local chat server:', error);
        initLocalStorageMode();
    }
}

function startLocalPolling() {
    stopLocalPolling();

    localHeartbeatTimer = setInterval(async () => {
        if (!localSessionId) {
            return;
        }

        try {
            await localApi('/api/heartbeat', {
                method: 'POST',
                body: { sessionId: localSessionId }
            });
        } catch (error) {
            console.error('Heartbeat failed:', error);
        }
    }, 10000);

    localPollTimer = setInterval(async () => {
        if (!localSessionId) {
            return;
        }

        try {
            const state = await localApi(`/api/state?sessionId=${encodeURIComponent(localSessionId)}`);
            syncLocalState(state);
        } catch (error) {
            console.error('Polling failed:', error);
            updateConnectionStatus(false);
        }
    }, 1500);
}

function stopLocalPolling() {
    if (localPollTimer) {
        clearInterval(localPollTimer);
        localPollTimer = null;
    }

    if (localHeartbeatTimer) {
        clearInterval(localHeartbeatTimer);
        localHeartbeatTimer = null;
    }
}

function syncLocalState(state) {
    if (Array.isArray(state.messages)) {
        state.messages.forEach(message => addMessage(message));
    }

    if (Array.isArray(state.onlineUsers)) {
        updateOnlineUsers(state.onlineUsers);
    }

    if (Array.isArray(state.typing)) {
        const indicator = document.getElementById('typingIndicator');
        if (state.typing.length > 0 && settings.typingIndicators) {
            indicator.textContent = `${state.typing[0]} is typing...`;
            indicator.style.display = 'block';
        } else {
            indicator.style.display = 'none';
        }
    }
}

function sendServerMessage(message) {
    if (transportMode === 'local') {
        sendLocalServerMessage(message);
        return;
    }

    if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify(message));
    }
}

async function sendLocalServerMessage(message) {
    if (!localSessionId) {
        return;
    }

    try {
        switch (message.type) {
            case 'message':
                await localApi('/api/message', {
                    method: 'POST',
                    body: {
                        sessionId: localSessionId,
                        message: message.message
                    }
                });
                break;
            case 'typing':
                await localApi('/api/typing', {
                    method: 'POST',
                    body: {
                        sessionId: localSessionId,
                        isTyping: true
                    }
                });
                break;
            case 'stop_typing':
                await localApi('/api/typing', {
                    method: 'POST',
                    body: {
                        sessionId: localSessionId,
                        isTyping: false
                    }
                });
                break;
            case 'leave':
                await localApi('/api/leave', {
                    method: 'POST',
                    body: {
                        sessionId: localSessionId
                    }
                });
                localSessionId = null;
                stopLocalPolling();
                break;
        }
    } catch (error) {
        console.error('Failed to send local server message:', error);
    }
}

function handleServerMessage(data) {
    switch (data.type) {
        case 'message':
            if (data.message) {
                // Check if this is our own echoed message
                if (data.message.id && data.message.username === currentUser.username) {
                    // This is likely our own message being echoed back, ignore it
                    console.log('Ignoring echoed own message');
                    return;
                }
                addMessage(data.message);
            }
            break;
        case 'user_joined':
            if (data.user) {
                addUserToOnlineList(data.user);
                addSystemMessage(`${data.user.username} joined chatroom 👋`);
            }
            break;
        case 'user_left':
            if (data.username) {
                removeUserFromOnlineList(data.username);
                addSystemMessage(`${data.username} left chatroom 👋`);
            }
            break;
        case 'online_users':
            if (data.users) {
                updateOnlineUsers(data.users);
            }
            break;
        case 'typing':
            if (data.username && data.username !== currentUser.username) {
                showTypingIndicator(data.username);
            }
            break;
    }
}

function updateConnectionStatus(connected) {
    const statusDot = document.getElementById('statusDot');
    const statusText = document.getElementById('connectionStatus');
    
    if (connected) {
        statusDot.className = 'status-dot connected';
        statusText.textContent = 'Connected';
    } else {
        statusDot.className = 'status-dot disconnected';
        statusText.textContent = 'Disconnected';
    }
}

// Initialize chatroom
window.addEventListener('load', function() {
    // Load settings first
    loadSettings();
    
    const userData = localStorage.getItem('chatroom_user');
    if (!userData) {
        window.location.href = 'index.html';
        return;
    }
    
    currentUser = JSON.parse(userData);
    document.getElementById('userName').textContent = currentUser.username;
    document.getElementById('userAvatar').textContent = currentUser.avatar;
    
    // Load messages from localStorage
    loadMessages();
    
    // Connect to WebSocket
    connectWebSocket();
    
    // Focus on input
    document.getElementById('messageInput').focus();
});

function simulateChatResponse(echoData) {
    // Simulate other users responding when using echo servers
    try {
        const sentMessage = JSON.parse(echoData);
        if (sentMessage.type === 'message' && sentMessage.message) {
            // Only simulate responses for actual text messages, not our own echoes
            if (sentMessage.message.username === currentUser.username) {
                // This is our own message, simulate a response from others
                setTimeout(() => {
                    const responses = [
                        { username: 'Alice', avatar: '👩', text: 'That\'s interesting! 👍' },
                        { username: 'Bob', avatar: '👨', text: 'I agree with that!' },
                        { username: 'Charlie', avatar: '🤖', text: 'Great point!' },
                        { username: 'Diana', avatar: '👩‍🦰', text: 'Tell me more about this...' }
                    ];
                    
                    const response = responses[Math.floor(Math.random() * responses.length)];
                    const responseMessage = {
                        id: Date.now(),
                        username: response.username,
                        avatar: response.avatar,
                        text: response.text,
                        timestamp: new Date().toISOString()
                    };
                    
                    addMessage(responseMessage);
                    addUserToOnlineList(response);
                }, 1000 + Math.random() * 2000);
            }
        }
    } catch (e) {
        // Ignore parsing errors, likely just plain text echo
        console.log('Non-JSON echo received:', echoData);
    }
}

function initLocalStorageMode() {
    // Fallback mode using localStorage for single-user testing
    transportMode = 'offline';
    stopLocalPolling();
    updateConnectionStatus(false);
    document.getElementById('connectionStatus').textContent = 'Offline Mode - Single User';

    // Only add current user to online users (no demo users)
    addUserToOnlineList(currentUser);

    setTimeout(() => {
        addSystemMessage('For real online chat with multiple users, connect this app to a deployed chat server.');
        addSystemMessage('Set a Chat Server URL on the join page, then reopen the chatroom.');
    }, 2000);
    return;

    // Show message about real online chat needing a server
    setTimeout(() => {
        addSystemMessage('📡 For real online chat with multiple users, you need a WebSocket server. The current setup uses echo services that can\'t handle multiple users.');
        addSystemMessage('💡 To enable real online chat: Set up a Node.js server with Socket.io, or use a hosted WebSocket service.');
    }, 2000);
}

function loadMessages() {
    const storedMessages = localStorage.getItem('chatroom_messages');
    if (storedMessages) {
        messages = JSON.parse(storedMessages);
        displayMessages();
    } else {
        // Add welcome message
        addSystemMessage('Welcome to the chatroom! Feel free to share text, images, and videos.');
    }
}

function saveMessages() {
    localStorage.setItem('chatroom_messages', JSON.stringify(messages));
}

function addSystemMessage(text) {
    const message = {
        id: Date.now(),
        username: 'System',
        avatar: '🤖',
        text: text,
        timestamp: new Date().toISOString(),
        isSystem: true
    };
    addMessage(message);
}

function addMessage(message) {
    if (messages.some(existingMessage => existingMessage.id === message.id)) {
        return;
    }

    messages.push(message);
    saveMessages();
    
    const messageElement = createMessageElement(message);
    document.getElementById('messages').appendChild(messageElement);
    
    // Scroll to bottom
    document.getElementById('messages').scrollTop = document.getElementById('messages').scrollHeight;
    
    // Handle notifications and sounds for messages from other users
    if (message.username !== currentUser.username) {
        // Play notification sound
        playNotificationSound();
        
        // Check for mentions
        const isMentioned = message.text && message.text.toLowerCase().includes(`@${currentUser.username.toLowerCase()}`);
        
        if (isMentioned && settings.mentionAlerts) {
            showDesktopNotification(`${message.username} mentioned you!`, message.text);
            showSettingsBadge();
        } else if (!isMentioned) {
            showDesktopNotification(`${message.username} sent a message`, message.text);
        }
    }
    
    // Apply message density
    changeMessageDensity(settings.messageDensity);
}

function displayMessages() {
    const messagesContainer = document.getElementById('messages');
    messagesContainer.innerHTML = '';
    
    messages.forEach(message => {
        const messageElement = createMessageElement(message);
        messagesContainer.appendChild(messageElement);
    });
    
    // Scroll to bottom
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function createMessageElement(message) {
    const messageDiv = document.createElement('div');
    messageDiv.className = 'message';
    messageDiv.dataset.messageId = message.id;
    
    if (message.username === currentUser.username) {
        messageDiv.classList.add('own-message');
        
        // Add actions menu for own messages
        const actionsDiv = document.createElement('div');
        actionsDiv.className = 'message-actions';
        
        const actionsBtn = document.createElement('button');
        actionsBtn.className = 'actions-btn';
        actionsBtn.innerHTML = '⋮';
        actionsBtn.onclick = function(e) {
            e.stopPropagation();
            showActionsMenu(e, message);
        };
        
        actionsDiv.appendChild(actionsBtn);
        messageDiv.appendChild(actionsDiv);
    } else {
        // Add hover menu for other people's messages
        const actionsDiv = document.createElement('div');
        actionsDiv.className = 'message-actions';
        
        const actionsBtn = document.createElement('button');
        actionsBtn.className = 'actions-btn';
        actionsBtn.innerHTML = '⋮';
        actionsBtn.onclick = function(e) {
            e.stopPropagation();
            showOtherActionsMenu(e, message);
        };
        
        actionsDiv.appendChild(actionsBtn);
        messageDiv.appendChild(actionsDiv);
    }
    
    const avatar = document.createElement('span');
    avatar.className = 'message-avatar';
    avatar.textContent = message.avatar;
    
    const content = document.createElement('div');
    content.className = 'message-content';
    
    const header = document.createElement('div');
    header.className = 'message-header';
    
    const username = document.createElement('span');
    username.className = 'message-username';
    username.textContent = message.username;
    
    const time = document.createElement('span');
    time.className = 'message-time';
    time.textContent = formatTime(message.timestamp);
    time.style.display = settings.showTimestamps ? 'inline' : 'none';
    
    header.appendChild(username);
    header.appendChild(time);
    content.appendChild(header);
    
    if (message.text) {
        const text = document.createElement('div');
        text.className = 'message-text';
        // Apply profanity filter
        const filteredText = filterProfanity(message.text);
        text.innerHTML = processMessageText(filteredText);
        content.appendChild(text);
    }
    
    if (message.imageUrl) {
        const img = document.createElement('img');
        img.className = 'message-image';
        img.src = message.imageUrl;
        img.onclick = function() { openImageModal(message.imageUrl); };
        content.appendChild(img);
    }
    
    if (message.videoUrl) {
        const video = document.createElement('video');
        video.className = 'message-video';
        video.src = message.videoUrl;
        video.controls = true;
        content.appendChild(video);
    }
    
    messageDiv.appendChild(avatar);
    messageDiv.appendChild(content);
    
    return messageDiv;
}

function processMessageText(text) {
    // Convert URLs to clickable links
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    return text.replace(urlRegex, '<a href="$1" target="_blank" class="message-link">$1</a>');
}

function formatTime(timestamp) {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit' 
    });
}

function sendMessage() {
    const input = document.getElementById('messageInput');
    const text = input.value.trim();
    
    if (!text && !uploadedFile) return;
    
    // Check if message is too large (prevents WebSocket issues)
    const messageSize = JSON.stringify({
        text: text,
        imageUrl: uploadedFile && uploadedFileType === 'image' ? uploadedFile : null,
        videoUrl: uploadedFile && uploadedFileType === 'video' ? uploadedFile : null
    }).length;
    
    // Limit message size to prevent WebSocket issues
    const maxMessageSize = 1000000; // 1MB limit
    if (messageSize > maxMessageSize) {
        showNotification('Message too large. Please try with smaller content or files.');
        return;
    }
    
    const message = {
        id: Date.now(),
        username: currentUser.username,
        avatar: currentUser.avatar,
        text: text,
        timestamp: new Date().toISOString(),
        imageUrl: uploadedFile && uploadedFileType === 'image' ? uploadedFile : null,
        videoUrl: uploadedFile && uploadedFileType === 'video' ? uploadedFile : null
    };
    
    try {
        // Send to server with error handling
        sendServerMessage({
            type: 'message',
            message: message
        });
    } catch (error) {
        console.error('Error sending message:', error);
        showNotification('Error sending message. Please try again.');
        return;
    }
    
    // Add to local messages immediately
    addMessage(message);
    
    // Clear inputs
    input.value = '';
    clearUploadPreview();
    
    // Notify server we stopped typing
    try {
        sendServerMessage({
            type: 'stop_typing',
            username: currentUser.username
        });
    } catch (error) {
        console.error('Error sending stop typing:', error);
    }
}

function handleImageUpload(event) {
    const file = event.target.files[0];
    if (file && file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = function(e) {
            uploadedFile = e.target.result;
            uploadedFileType = 'image';
            showUploadPreview(file.name, 'image', e.target.result);
        };
        reader.readAsDataURL(file);
    }
    event.target.value = '';
}

function handleVideoUpload(event) {
    const file = event.target.files[0];
    if (file && file.type.startsWith('video/')) {
        // Check file size (limit to 10MB to prevent issues)
        const maxSize = 10 * 1024 * 1024; // 10MB
        if (file.size > maxSize) {
            showNotification('Video file too large. Maximum size is 10MB.');
            event.target.value = '';
            return;
        }
        
        // Check video duration if possible (some browsers support this)
        const video = document.createElement('video');
        video.preload = 'metadata';
        
        video.onloadedmetadata = function() {
            // Check video duration (limit to 30 seconds)
            if (video.duration > 30) {
                showNotification('Video too long. Maximum duration is 30 seconds.');
                event.target.value = '';
                return;
            }
            
            // If we get here, file is acceptable size and duration
            const reader = new FileReader();
            reader.onload = function(e) {
                try {
                    uploadedFile = e.target.result;
                    uploadedFileType = 'video';
                    showUploadPreview(file.name, 'video', e.target.result);
                } catch (error) {
                    console.error('Error processing video:', error);
                    showNotification('Error processing video file.');
                    event.target.value = '';
                }
            };
            
            reader.onerror = function() {
                console.error('Error reading video file.');
                showNotification('Error reading video file.');
                event.target.value = '';
            };
            
            // Read file as data URL instead of base64 to avoid large strings
            reader.readAsDataURL(file);
        };
        
        video.onerror = function() {
            console.error('Error loading video metadata');
            showNotification('Error loading video file.');
            event.target.value = '';
        };
        
        // Set video source to start loading
        video.src = URL.createObjectURL(file);
    }
    event.target.value = '';
}

function showUploadPreview(filename, type, dataUrl) {
    const preview = document.getElementById('uploadPreview');
    preview.style.display = 'block';
    preview.className = 'upload-preview';
    
    const media = type === 'image' ? 
        `<img src="${dataUrl}" alt="${filename}">` : 
        `<video src="${dataUrl}"></video>`;
    
    preview.innerHTML = `
        ${media}
        <span class="filename">${filename}</span>
        <button class="remove-btn" onclick="clearUploadPreview()">Remove</button>
    `;
}

function clearUploadPreview() {
    uploadedFile = null;
    uploadedFileType = null;
    const preview = document.getElementById('uploadPreview');
    preview.style.display = 'none';
    preview.innerHTML = '';
}

function handleKeyPress(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
    }
}

function handleTyping() {
    // Don't send typing indicators if privacy is enabled
    if (settings.typingPrivacy) return;
    
    // Notify server we're typing
    sendServerMessage({
        type: 'typing',
        username: currentUser.username
    });
    
    // Clear existing timer
    clearTimeout(typingTimer);
    
    // Set timer to stop typing after 1 second
    typingTimer = setTimeout(() => {
        sendServerMessage({
            type: 'stop_typing',
            username: currentUser.username
        });
    }, 1000);
}

function showTypingIndicator(username) {
    if (!settings.typingIndicators) return;
    
    const indicator = document.getElementById('typingIndicator');
    indicator.textContent = `${username} is typing...`;
    indicator.style.display = 'block';
    
    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => {
        indicator.style.display = 'none';
    }, 3000);
}

function addUserToOnlineList(user) {
    onlineUsers.set(user.username, user);
    updateOnlineUsersList();
}

function removeUserFromOnlineList(username) {
    onlineUsers.delete(username);
    updateOnlineUsersList();
}

function updateOnlineUsers(users) {
    onlineUsers.clear();
    users.forEach(user => {
        onlineUsers.set(user.username, user);
    });
    updateOnlineUsersList();
}

function updateOnlineUsersList() {
    const listContainer = document.getElementById('onlineUsersList');
    listContainer.innerHTML = '';
    
    onlineUsers.forEach(user => {
        const userDiv = document.createElement('div');
        userDiv.className = 'online-user';
        
        const avatar = document.createElement('span');
        avatar.className = 'online-user-avatar';
        avatar.textContent = user.avatar || '😊';
        
        const name = document.createElement('span');
        name.className = 'online-user-name';
        name.textContent = user.username + (user.username === currentUser.username ? ' (You)' : '');
        
        userDiv.appendChild(avatar);
        userDiv.appendChild(name);
        listContainer.appendChild(userDiv);
    });
}

function openImageModal(imageSrc) {
    const modal = document.getElementById('imageModal');
    const modalImg = document.getElementById('modalImage');
    modal.style.display = 'block';
    modalImg.src = imageSrc;
}

function closeModal() {
    document.getElementById('imageModal').style.display = 'none';
}

function leaveChatroom() {
    if (confirm('Are you sure you want to leave the chatroom?')) {
        // Notify server we're leaving
        sendServerMessage({
            type: 'leave',
            username: currentUser.username
        });
        
        // Close WebSocket connection
        if (socket) {
            socket.close();
        }
        
        localStorage.removeItem('chatroom_user');
        window.location.href = 'index.html';
    }
}

// Auto-resize textarea
const messageInput = document.getElementById('messageInput');
messageInput.addEventListener('input', function() {
    this.style.height = 'auto';
    this.style.height = Math.min(this.scrollHeight, 100) + 'px';
});

// Handle window close
window.addEventListener('beforeunload', function() {
    // Notify server we're leaving
    sendServerMessage({
        type: 'leave',
        username: currentUser.username
    });
    
    if (socket) {
        socket.close();
    }
});

// Handle page visibility changes
document.addEventListener('visibilitychange', function() {
    if (document.hidden) {
        // Page is hidden, user might be away
        sendServerMessage({
            type: 'away',
            username: currentUser.username
        });
    } else {
        // Page is visible again
        sendServerMessage({
            type: 'back',
            username: currentUser.username
        });
    }
});

// Message Actions Functions
function showActionsMenu(event, message) {
    event.preventDefault();
    event.stopPropagation();
    
    // Close any existing menu
    hideActionsMenu();
    
    // Store current message for actions
    currentActionsMessage = message;
    
    // Clone the actions menu
    const menu = document.getElementById('actionsMenu');
    const clonedMenu = menu.cloneNode(true);
    clonedMenu.id = 'actionsMenuClone';
    clonedMenu.classList.add('show');
    
    // Position the menu smartly to fit on screen
    const rect = event.target.getBoundingClientRect();
    const menuWidth = 120; // Match CSS min-width
    const menuHeight = 240; // Approximate height of 6 items
    
    let left = rect.right - menuWidth;
    let top = rect.bottom + 2;
    
    // Adjust if menu would go off right edge
    if (left < 0) {
        left = rect.left;
    }
    
    // Adjust if menu would go off bottom edge
    if (top + menuHeight > window.innerHeight) {
        top = rect.top - menuHeight - 2;
    }
    
    // Adjust if menu would still go off right edge after adjustment
    if (left + menuWidth > window.innerWidth) {
        left = window.innerWidth - menuWidth - 10;
    }
    
    clonedMenu.style.position = 'fixed';
    clonedMenu.style.top = top + 'px';
    clonedMenu.style.left = left + 'px';
    
    // Add to body
    document.body.appendChild(clonedMenu);
    
    // Close menu when clicking outside
    setTimeout(() => {
        document.addEventListener('click', hideActionsMenu);
    }, 100);
}

function hideActionsMenu() {
    const clonedMenu = document.getElementById('actionsMenuClone');
    const otherClonedMenu = document.getElementById('otherActionsMenuClone');
    
    if (clonedMenu) {
        clonedMenu.remove();
    }
    if (otherClonedMenu) {
        otherClonedMenu.remove();
    }
    
    document.removeEventListener('click', hideActionsMenu);
}

// Other Actions Functions
function showOtherActionsMenu(event, message) {
    event.preventDefault();
    event.stopPropagation();
    
    // Close any existing menu
    hideActionsMenu();
    
    // Store current message for actions
    currentOtherActionsMessage = message;
    
    // Clone the other actions menu
    const menu = document.getElementById('otherActionsMenu');
    const clonedMenu = menu.cloneNode(true);
    clonedMenu.id = 'otherActionsMenuClone';
    clonedMenu.classList.add('show');
    
    // Position the menu smartly to fit on screen
    const rect = event.target.getBoundingClientRect();
    const menuWidth = 120; // Match CSS min-width
    const menuHeight = 80; // Approximate height of 2 items
    
    let left = rect.right - menuWidth;
    let top = rect.bottom + 2;
    
    // Adjust if menu would go off right edge
    if (left < 0) {
        left = rect.left;
    }
    
    // Adjust if menu would go off bottom edge
    if (top + menuHeight > window.innerHeight) {
        top = rect.top - menuHeight - 2;
    }
    
    // Adjust if menu would still go off right edge after adjustment
    if (left + menuWidth > window.innerWidth) {
        left = window.innerWidth - menuWidth - 10;
    }
    
    clonedMenu.style.position = 'fixed';
    clonedMenu.style.top = top + 'px';
    clonedMenu.style.left = left + 'px';
    
    // Add to body
    document.body.appendChild(clonedMenu);
    
    // Close menu when clicking outside
    setTimeout(() => {
        document.addEventListener('click', hideActionsMenu);
    }, 100);
}

function replyToOtherMessage() {
    if (!currentOtherActionsMessage) return;
    
    hideActionsMenu();
    
    const messageInput = document.getElementById('messageInput');
    const originalMessage = currentOtherActionsMessage.text || '';
    
    // Create reply with quoted message
    const replyText = `@${currentOtherActionsMessage.username} "${originalMessage}"\n\n`;
    
    messageInput.value = replyText;
    messageInput.focus();
    
    // Place cursor at end of the quoted text
    messageInput.setSelectionRange(replyText.length, replyText.length);
}

function addReaction() {
    if (!currentOtherActionsMessage) return;
    
    hideActionsMenu();
    
    // Simple reaction system - show emoji picker
    showReactionPicker(currentOtherActionsMessage.id);
}

function showReactionPicker(messageId) {
    // Remove existing picker
    const existingPicker = document.getElementById('reactionPicker');
    if (existingPicker) {
        existingPicker.remove();
    }
    
    // Create reaction picker
    const picker = document.createElement('div');
    picker.id = 'reactionPicker';
    picker.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: white;
        border-radius: 12px;
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
        padding: 1rem;
        z-index: 1001;
        animation: popIn 0.2s ease;
    `;
    
    picker.innerHTML = `
        <div style="margin-bottom: 0.5rem; font-weight: bold; color: #333;">React to message</div>
        <div style="display: flex; gap: 0.5rem; flex-wrap: wrap; max-width: 200px;">
            <button class="reaction-btn" onclick="sendReaction('${messageId}', '👍')">👍</button>
            <button class="reaction-btn" onclick="sendReaction('${messageId}', '❤️')">❤️</button>
            <button class="reaction-btn" onclick="sendReaction('${messageId}', '😂')">😂</button>
            <button class="reaction-btn" onclick="sendReaction('${messageId}', '😮')">😮</button>
            <button class="reaction-btn" onclick="sendReaction('${messageId}', '😢')">😢</button>
            <button class="reaction-btn" onclick="sendReaction('${messageId}', '😡')">😡</button>
        </div>
        <button onclick="closeReactionPicker()" style="margin-top: 0.5rem; padding: 0.5rem 1rem; background: #f0f0f0; border: none; border-radius: 6px; cursor: pointer;">Cancel</button>
    `;
    
    // Add reaction button styles
    const style = document.createElement('style');
    style.textContent = `
        .reaction-btn {
            background: none;
            border: none;
            font-size: 1.5rem;
            cursor: pointer;
            padding: 0.5rem;
            border-radius: 8px;
            transition: transform 0.2s ease;
        }
        .reaction-btn:hover {
            transform: scale(1.2);
            background: #f0f0f0;
        }
        @keyframes popIn {
            from {
                opacity: 0;
                transform: translate(-50%, -50%) scale(0.8);
            }
            to {
                opacity: 1;
                transform: translate(-50%, -50%) scale(1);
            }
        }
    `;
    document.head.appendChild(style);
    
    document.body.appendChild(picker);
    
    // Close when clicking outside
    setTimeout(() => {
        document.addEventListener('click', closeReactionPicker);
    }, 100);
}

function closeReactionPicker() {
    const picker = document.getElementById('reactionPicker');
    if (picker) {
        picker.remove();
    }
    document.removeEventListener('click', closeReactionPicker);
}

function sendReaction(messageId, emoji) {
    // Find the message
    const messageIndex = messages.findIndex(m => m.id === parseInt(messageId));
    if (messageIndex === -1) return;
    
    // Add reaction to message
    if (!messages[messageIndex].reactions) {
        messages[messageIndex].reactions = [];
    }
    
    // Check if user already reacted
    const existingReactionIndex = messages[messageIndex].reactions.findIndex(r => r.userId === currentUser.username);
    if (existingReactionIndex !== -1) {
        // Remove existing reaction
        messages[messageIndex].reactions.splice(existingReactionIndex, 1);
    }
    
    // Add new reaction
    messages[messageIndex].reactions.push({
        userId: currentUser.username,
        emoji: emoji,
        timestamp: new Date().toISOString()
    });
    
    saveMessages();
    
    // Update display
    updateMessageReactions(messageId);
    
    closeReactionPicker();
    
    showNotification(`Reaction added: ${emoji}`);
}

function updateMessageReactions(messageId) {
    const messageElement = document.querySelector(`[data-message-id="${messageId}"]`);
    if (!messageElement) return;
    
    const messageIndex = messages.findIndex(m => m.id === parseInt(messageId));
    if (messageIndex === -1) return;
    
    const message = messages[messageIndex];
    
    // Remove existing reactions display
    const existingReactions = messageElement.querySelector('.message-reactions');
    if (existingReactions) {
        existingReactions.remove();
    }
    
    if (message.reactions && message.reactions.length > 0) {
        const reactionsDiv = document.createElement('div');
        reactionsDiv.className = 'message-reactions';
        reactionsDiv.style.cssText = `
            margin-top: 0.5rem;
            display: flex;
            gap: 0.25rem;
            align-items: center;
        `;
        
        // Count reactions by emoji
        const reactionCounts = {};
        message.reactions.forEach(reaction => {
            if (!reactionCounts[reaction.emoji]) {
                reactionCounts[reaction.emoji] = {
                    emoji: reaction.emoji,
                    count: 0,
                    users: []
                };
            }
            reactionCounts[reaction.emoji].count++;
            reactionCounts[reaction.emoji].users.push(reaction.userId);
        });
        
        // Display reactions
        Object.values(reactionCounts).forEach(reaction => {
            const reactionBtn = document.createElement('button');
            reactionBtn.className = 'reaction-display';
            reactionBtn.style.cssText = `
                background: none;
                border: 1px solid #e1e1e1;
                border-radius: 12px;
                padding: 0.25rem 0.5rem;
                cursor: pointer;
                font-size: 0.9rem;
                transition: all 0.2s ease;
                position: relative;
            `;
            
            // Highlight if current user reacted
            if (reaction.users.includes(currentUser.username)) {
                reactionBtn.style.borderColor = '#667eea';
                reactionBtn.style.background = '#f0f4ff';
            }
            
            reactionBtn.innerHTML = `${reaction.emoji} ${reaction.count}`;
            reactionBtn.title = reaction.users.join(', ');
            
            reactionBtn.onclick = () => {
                if (reaction.users.includes(currentUser.username)) {
                    // Remove reaction
                    removeReaction(messageId, reaction.emoji);
                } else {
                    // Add reaction
                    sendReaction(messageId, reaction.emoji);
                }
            };
            
            reactionsDiv.appendChild(reactionBtn);
        });
        
        messageElement.querySelector('.message-content').appendChild(reactionsDiv);
    }
}

function removeReaction(messageId, emoji) {
    const messageIndex = messages.findIndex(m => m.id === parseInt(messageId));
    if (messageIndex === -1) return;
    
    const message = messages[messageIndex];
    if (!message.reactions) return;
    
    // Remove reaction
    messages[messageIndex].reactions = message.reactions.filter(r => !(r.userId === currentUser.username && r.emoji === emoji));
    
    saveMessages();
    updateMessageReactions(messageId);
    
    showNotification(`Reaction removed: ${emoji}`);
}

function editMessage() {
    if (!currentActionsMessage) return;
    
    hideActionsMenu();
    
    const messageElement = document.querySelector(`[data-message-id="${currentActionsMessage.id}"]`);
    const textElement = messageElement.querySelector('.message-text');
    
    if (!textElement) return;
    
    // Store original text
    currentEditingMessage = {
        id: currentActionsMessage.id,
        originalText: currentActionsMessage.text
    };
    
    // Create edit input
    const editInput = document.createElement('textarea');
    editInput.className = 'edit-input';
    editInput.value = currentActionsMessage.text;
    editInput.rows = 3;
    
    // Replace text with edit input
    textElement.style.display = 'none';
    textElement.parentNode.insertBefore(editInput, textElement.nextSibling);
    
    // Add edit actions
    const editActions = document.createElement('div');
    editActions.className = 'edit-actions';
    editActions.innerHTML = `
        <button class="edit-btn save" onclick="saveEdit()">Save</button>
        <button class="edit-btn cancel" onclick="cancelEdit()">Cancel</button>
    `;
    
    editInput.parentNode.insertBefore(editActions, editInput.nextSibling);
    
    // Focus and select text
    editInput.focus();
    editInput.select();
    
    // Handle Enter key for save
    editInput.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' && e.ctrlKey) {
            e.preventDefault();
            saveEdit();
        } else if (e.key === 'Escape') {
            cancelEdit();
        }
    });
}

function saveEdit() {
    if (!currentEditingMessage) return;
    
    const messageElement = document.querySelector(`[data-message-id="${currentEditingMessage.id}"]`);
    const editInput = messageElement.querySelector('.edit-input');
    
    if (!editInput) return;
    
    const newText = editInput.value.trim();
    
    if (newText && newText !== currentEditingMessage.originalText) {
        // Update the message
        const messageIndex = messages.findIndex(m => m.id === currentEditingMessage.id);
        if (messageIndex !== -1) {
            messages[messageIndex].text = newText;
            messages[messageIndex].edited = true;
            messages[messageIndex].editedAt = new Date().toISOString();
            saveMessages();
            
            // Update display
            const textElement = messageElement.querySelector('.message-text');
            const filteredText = filterProfanity(newText);
            textElement.innerHTML = processMessageText(filteredText) + ' <span style="color: #999; font-size: 0.8rem; font-style: italic;">(edited)</span>';
        }
    }
    
    // Clean up edit mode
    cancelEdit();
}

function cancelEdit() {
    if (!currentEditingMessage) return;
    
    const messageElement = document.querySelector(`[data-message-id="${currentEditingMessage.id}"]`);
    const editInput = messageElement.querySelector('.edit-input');
    const editActions = messageElement.querySelector('.edit-actions');
    const textElement = messageElement.querySelector('.message-text');
    
    if (editInput) editInput.remove();
    if (editActions) editActions.remove();
    if (textElement) textElement.style.display = 'block';
    
    currentEditingMessage = null;
}

function copyMessage() {
    if (!currentActionsMessage) return;
    
    hideActionsMenu();
    
    const textToCopy = currentActionsMessage.text || '';
    
    // Copy to clipboard
    navigator.clipboard.writeText(textToCopy).then(() => {
        // Show feedback
        showNotification('Message copied to clipboard');
    }).catch(() => {
        // Fallback for older browsers
        const textArea = document.createElement('textarea');
        textArea.value = textToCopy;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        showNotification('Message copied to clipboard');
    });
}

function replyToMessage() {
    if (!currentActionsMessage) return;
    
    hideActionsMenu();
    
    const messageInput = document.getElementById('messageInput');
    const replyText = `@${currentActionsMessage.username} `;
    
    messageInput.value = replyText;
    messageInput.focus();
    
    // Place cursor at end
    messageInput.setSelectionRange(replyText.length, replyText.length);
}

function forwardMessage() {
    if (!currentActionsMessage) return;
    
    hideActionsMenu();
    
    const messageText = currentActionsMessage.text || '';
    const forwardData = {
        originalAuthor: currentActionsMessage.username,
        text: messageText,
        timestamp: currentActionsMessage.timestamp
    };
    
    // Copy forward data to clipboard
    const forwardText = `Forwarded message from ${forwardData.originalAuthor}:\n${forwardData.text}`;
    navigator.clipboard.writeText(forwardText).then(() => {
        showNotification('Message ready to forward (copied to clipboard)');
    });
}

function starMessage() {
    if (!currentActionsMessage) return;
    
    hideActionsMenu();
    
    // Toggle star status
    const messageIndex = messages.findIndex(m => m.id === currentActionsMessage.id);
    if (messageIndex !== -1) {
        messages[messageIndex].starred = !messages[messageIndex].starred;
        saveMessages();
        
        const status = messages[messageIndex].starred ? 'starred' : 'unstarred';
        showNotification(`Message ${status}`);
        
        // Update star button appearance if needed
        updateMessageAppearance(currentActionsMessage.id);
    }
}

function deleteMessage() {
    if (!currentActionsMessage) return;
    
    hideActionsMenu();
    
    if (confirm('Are you sure you want to delete this message?')) {
        const messageIndex = messages.findIndex(m => m.id === currentActionsMessage.id);
        if (messageIndex !== -1) {
            messages.splice(messageIndex, 1);
            saveMessages();
            
            // Remove from display with animation
            const messageElement = document.querySelector(`[data-message-id="${currentActionsMessage.id}"]`);
            if (messageElement) {
                messageElement.style.animation = 'slideOut 0.3s ease-out';
                setTimeout(() => {
                    messageElement.remove();
                }, 300);
            }
            
            showNotification('Message deleted');
        }
    }
}

function updateMessageAppearance(messageId) {
    const messageElement = document.querySelector(`[data-message-id="${messageId}"]`);
    if (!messageElement) return;
    
    const messageIndex = messages.findIndex(m => m.id === messageId);
    if (messageIndex === -1) return;
    
    const message = messages[messageIndex];
    
    // Add star indicator if starred
    if (message.starred) {
        const starIndicator = document.createElement('span');
        starIndicator.innerHTML = ' ⭐';
        starIndicator.style.color = '#ffd700';
        messageElement.querySelector('.message-username').appendChild(starIndicator);
    }
}

function showNotification(text) {
    // Create a temporary notification
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        bottom: 20px;
        left: 50%;
        transform: translateX(-50%);
        background: #333;
        color: white;
        padding: 12px 24px;
        border-radius: 8px;
        z-index: 1000;
        animation: slideUp 0.3s ease;
    `;
    notification.textContent = text;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideDown 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 2000);
}

// Add slide animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideOut {
        to {
            opacity: 0;
            transform: translateX(-20px);
        }
    }
    @keyframes slideUp {
        from {
            opacity: 0;
            transform: translate(-50%, 20px);
        }
        to {
            opacity: 1;
            transform: translate(-50%, 0);
        }
    }
    @keyframes slideDown {
        to {
            opacity: 0;
            transform: translate(-50%, 20px);
        }
    }
`;
document.head.appendChild(style);
