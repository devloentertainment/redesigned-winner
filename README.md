# Real-time Chatroom - 24/7 Online

A modern, real-time chat application built with WebSockets and deployed on Netlify for 24/7 availability.

## Features

- **Real-time messaging** with WebSocket connections
- **Online user tracking** - see who's online in real-time
- **Message reactions** and replies
- **File sharing** (images and videos)
- **Dark mode** and customizable themes
- **Typing indicators**
- **Message persistence** (last 100 messages)
- **Mobile responsive** design

## Tech Stack

- **Frontend**: HTML, CSS, JavaScript (Vanilla)
- **Backend**: Netlify Edge Functions (WebSocket server)
- **Deployment**: Netlify (24/7 hosting)
- **Real-time**: WebSocket protocol
2. Enter a username and choose an avatar
3. Start chatting!

### Option 2: Netlify Deployment
1. Install dependencies:
   ```bash
   npm install
   ```

2. Run locally with Netlify CLI:
   ```bash
   npm run dev
   ```

3. Deploy to Netlify:
   ```bash
   netlify deploy --prod
   ```

## How It Works

### Frontend
- **index.html**: User selection page
- **chatroom.html**: Main chat interface
- Uses WebSocket for real-time communication
- Falls back to localStorage for offline functionality

### Backend
- Currently uses a public WebSocket echo server for demo
- For production, you'll need to set up your own WebSocket server
- Netlify Functions can be used for server-side logic

## File Structure

```
chatroom-app/
├── index.html          # User selection page
├── chatroom.html       # Main chat interface
├── package.json        # Node.js dependencies
├── netlify.toml        # Netlify configuration
└── README.md          # This file
```

## WebSocket Integration

The app includes WebSocket functionality but defaults to offline mode. To enable real-time chat:

1. Set up a WebSocket server
2. Update the WebSocket URL in `chatroom.html` (line 499)
3. Deploy both frontend and WebSocket server

## Global Deployment

The easiest way to make this chat work globally is:

1. Deploy the frontend to Netlify.
2. Deploy [`server.js`](/C:/Users/Student/CascadeProjects/windsurf-project-23/server.js) to a Node host like Render or Railway.
3. Set `ALLOWED_ORIGINS` on the backend to your Netlify site URL.
4. Open the Netlify site, paste your backend URL into the `Chat Server URL` field, and join the chat.

Example backend URL:

```text
https://your-chat-server.onrender.com
```

Current frontend origin:

```text
https://chatroomofficial.netlify.app
```

## Browser Support

- Chrome 60+
- Firefox 55+
- Safari 11+
- Edge 79+

## Security Features

- XSS protection headers
- Content type protection
- Frame protection
- Input sanitization

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

MIT License - feel free to use this project for any purpose!
