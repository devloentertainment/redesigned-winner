export default async (request, context) => {
  // Handle WebSocket upgrade
  if (request.headers.get('upgrade') === 'websocket') {
    const upgradeHeader = request.headers.get('upgrade');

    if (upgradeHeader !== 'websocket') {
      return new Response('Expected Upgrade: websocket', { status: 426 });
    }

    // Use Netlify's WebSocket handling
    const webSocketPair = new WebSocketPair();
    const client = webSocketPair[0];
    const server = webSocketPair[1];

    // Store connected clients globally
    if (!globalThis.chatClients) {
      globalThis.chatClients = new Map();
    }
    if (!globalThis.chatMessages) {
      globalThis.chatMessages = [];
    }
    if (!globalThis.onlineUsers) {
      globalThis.onlineUsers = new Map();
    }

    client.accept();

    client.addEventListener('open', () => {
      console.log('Client connected');
    });

    client.addEventListener('message', (event) => {
      try {
        const data = JSON.parse(event.data);

        switch (data.type) {
          case 'join':
            if (data.user) {
              // Add user to online users
              globalThis.onlineUsers.set(data.user.username, data.user);
              globalThis.chatClients.set(data.user.username, client);

              console.log(`${data.user.username} joined the chat`);

              // Send online users list to new user
              const onlineUsersMessage = {
                type: 'online_users',
                users: Array.from(globalThis.onlineUsers.values()),
                timestamp: new Date().toISOString()
              };
              client.send(JSON.stringify(onlineUsersMessage));

              // Send recent messages to new user
              const recentMessages = globalThis.chatMessages.slice(-20); // Last 20 messages
              recentMessages.forEach(msg => {
                client.send(JSON.stringify({
                  type: 'message',
                  message: msg,
                  timestamp: new Date().toISOString()
                }));
              });

              // Broadcast user joined to others
              const joinMessage = {
                type: 'user_joined',
                user: data.user,
                timestamp: new Date().toISOString()
              };

              for (const [username, socket] of globalThis.chatClients) {
                if (username !== data.user.username) {
                  try {
                    socket.send(JSON.stringify(joinMessage));
                  } catch (e) {
                    console.error('Error sending to client:', e);
                  }
                }
              }
            }
            break;

          case 'message':
            if (data.message) {
              // Add timestamp if not present
              if (!data.message.timestamp) {
                data.message.timestamp = new Date().toISOString();
              }

              // Store message
              globalThis.chatMessages.push(data.message);

              // Keep only last 50 messages
              if (globalThis.chatMessages.length > 50) {
                globalThis.chatMessages = globalThis.chatMessages.slice(-50);
              }

              // Broadcast message to all connected clients
              const messageData = {
                type: 'message',
                message: data.message,
                timestamp: new Date().toISOString()
              };

              for (const [username, socket] of globalThis.chatClients) {
                try {
                  socket.send(JSON.stringify(messageData));
                } catch (e) {
                  console.error('Error sending message to client:', e);
                }
              }
            }
            break;

          case 'leave':
            if (data.username) {
              globalThis.onlineUsers.delete(data.username);
              globalThis.chatClients.delete(data.username);

              // Broadcast user left
              const leaveMessage = {
                type: 'user_left',
                username: data.username,
                timestamp: new Date().toISOString()
              };

              for (const [username, socket] of globalThis.chatClients) {
                try {
                  socket.send(JSON.stringify(leaveMessage));
                } catch (e) {
                  console.error('Error sending leave message:', e);
                }
              }
            }
            break;
        }
      } catch (error) {
        console.error('Error processing message:', error);
      }
    });

    client.addEventListener('close', () => {
      // Find and remove disconnected client
      for (const [username, socket] of globalThis.chatClients) {
        if (socket === client) {
          globalThis.onlineUsers.delete(username);
          globalThis.chatClients.delete(username);

          // Broadcast user left
          const leaveMessage = {
            type: 'user_left',
            username: username,
            timestamp: new Date().toISOString()
          };

          for (const [otherUsername, otherSocket] of globalThis.chatClients) {
            try {
              otherSocket.send(JSON.stringify(leaveMessage));
            } catch (e) {
              console.error('Error broadcasting leave:', e);
            }
          }
          break;
        }
      }
      console.log('Client disconnected');
    });

    return new Response(null, {
      status: 101,
      webSocket: client,
    });
  }

  // Handle regular HTTP requests
  return new Response(JSON.stringify({
    status: 'WebSocket server running',
    clients: globalThis.chatClients ? globalThis.chatClients.size : 0,
    onlineUsers: globalThis.onlineUsers ? globalThis.onlineUsers.size : 0
  }), {
    headers: {
      'Content-Type': 'application/json'
    }
  });
};
