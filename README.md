# JIRA Test Case Generator

A powerful Chrome extension that automatically generates comprehensive test cases from JIRA acceptance criteria using OpenAI's GPT-4. Built with React.js for a modern, intuitive user experience.

## Features

- 🧪 **AI-Powered Test Generation** - Uses OpenAI GPT-4 to create comprehensive test cases
- 🎯 **JIRA Integration** - Automatically extracts acceptance criteria from JIRA issues
- ✏️ **Editable Test Cases** - Review and modify generated test cases before creating them
- 🚀 **One-Click Creation** - Create test cases directly in JIRA with a single click
- 🎨 **Modern UI** - Beautiful, responsive interface optimized for Chrome extension popup
- ⚙️ **Secure Configuration** - Safely store your OpenAI API key
- 🔗 **Context Menu** - Right-click on JIRA pages to quickly generate test cases

## Project Structure

```
src/
├── popup/           # Popup UI components
│   ├── App.js       # Main React component
│   ├── index.js     # React entry point
│   ├── popup.html   # HTML template
│   └── styles.css   # Styling
├── content/         # Content scripts
│   └── content.js   # Script that runs on web pages
├── background/      # Background scripts
│   └── background.js # Service worker
├── icons/           # Extension icons
└── manifest.json    # Extension manifest
```

## Getting Started

### Prerequisites

- Node.js (v14 or higher)
- npm or yarn

### Installation

1. Clone or download this project
2. Install dependencies:
   ```bash
   npm install
   ```

3. Build the extension:
   ```bash
   npm run build
   ```

4. Load the extension in Chrome:
   - Open Chrome and go to `chrome://extensions/`
   - Enable "Developer mode"
   - Click "Load unpacked" and select the `dist` folder

### Development

For development with auto-rebuild:
```bash
npm run dev
```

This will watch for changes and rebuild automatically.

## Features Overview

### Popup Interface
- **Counter**: Interactive counter with increment/decrement buttons
- **URL Display**: Shows the current tab's URL
- **Storage**: Save and retrieve data using Chrome's storage API
- **Script Injection**: Inject scripts into the current page

### Content Script
- **Floating Button**: Adds a floating action button to web pages
- **Notifications**: Shows toast notifications
- **Page Interaction**: Responds to messages from the popup

### Background Script
- **Message Handling**: Processes messages between components
- **Storage Management**: Manages extension data
- **Tab Monitoring**: Tracks tab updates and changes

## Customization

### Adding New Features

1. **New Popup Components**: Add React components in `src/popup/`
2. **Content Script Features**: Modify `src/content/content.js`
3. **Background Tasks**: Update `src/background/background.js`
4. **Permissions**: Update `src/manifest.json` for new Chrome APIs

### Styling

The extension uses modern CSS with:
- CSS Grid and Flexbox for layouts
- CSS Custom Properties for theming
- Smooth animations and transitions
- Glassmorphism design elements

### Icons

Replace the placeholder icons in `src/icons/` with your own:
- `icon16.png` (16x16)
- `icon48.png` (48x48) 
- `icon128.png` (128x128)

## Chrome Extension APIs Used

- `chrome.tabs` - Tab management
- `chrome.storage` - Data persistence
- `chrome.scripting` - Script injection
- `chrome.runtime` - Extension lifecycle
- `chrome.action` - Extension icon and popup

## Building for Production

```bash
npm run build
```

The built extension will be in the `dist` folder, ready for packaging or distribution.

## Troubleshooting

### Common Issues

1. **Extension won't load**: Check that all files are in the `dist` folder
2. **Permissions errors**: Verify manifest.json permissions
3. **Content script not working**: Check console for errors
4. **Build errors**: Ensure all dependencies are installed

### Debugging

- Use Chrome DevTools for popup debugging
- Check `chrome://extensions/` for extension errors
- Use `console.log` in content and background scripts

## License

MIT License - feel free to use this project as a starting point for your own Chrome extensions!

## Contributing

1. Fork the project
2. Create your feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

---

Made with ❤️ using React.js
