import React, { useState, useEffect } from 'react';

/**
 * JIRA Test Case Generator - Main React Component
 * 
 * This component provides the main UI for the Chrome extension that:
 * 1. Extracts JIRA issue data (title, description, acceptance criteria)
 * 2. Generates test cases using OpenAI GPT-4 API
 * 3. Allows users to review and edit generated test cases
 * 4. Creates test cases in JIRA (placeholder implementation)
 * 
 * @component
 * @returns {JSX.Element} The main application component
 */
const App = () => {
  // State management for JIRA issue data
  const [jiraData, setJiraData] = useState(null); // Stores extracted JIRA issue information
  
  // State management for test case generation
  const [testCases, setTestCases] = useState([]); // Array of generated test cases
  const [isGenerating, setIsGenerating] = useState(false); // Loading state for AI generation
  
  // State management for API configuration
  const [apiKey, setApiKey] = useState(''); // OpenAI API key for test case generation
  
  // State management for UI navigation
  const [settingsOpen, setSettingsOpen] = useState(false); // Controls settings panel visibility
  const [currentTab, setCurrentTab] = useState(''); // Current browser tab URL

  /**
   * Component initialization effect
   * 
   * This useEffect runs once when the component mounts and handles:
   * 1. Chrome API availability check
   * 2. Loading stored API key from Chrome storage
   * 3. Getting current tab information
   * 4. Extracting JIRA data if on a JIRA page
   * 5. Setting up message listeners for communication with content scripts
   */
  useEffect(() => {
    // Check if Chrome APIs are available (required for extension functionality)
    if (typeof chrome === 'undefined' || !chrome.storage) {
      console.error('Chrome APIs not available');
      return;
    }

    // Load OpenAI API key from Chrome's secure storage
    // This key is used to authenticate with OpenAI's API for test case generation
    chrome.storage.sync.get(['openaiApiKey'], (result) => {
      setApiKey(result.openaiApiKey || '');
    });

    // Get information about the currently active tab
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        setCurrentTab(tabs[0].url);
        
        // Check if the current tab is a JIRA page
        // Supports multiple JIRA hosting patterns including corporate proxies
        if (tabs[0].url.includes('atlassian.net') || 
            tabs[0].url.includes('jira.com') || 
            tabs[0].url.includes('mcas.ms')) {
          
          // Send message to content script to extract JIRA issue data
          chrome.tabs.sendMessage(tabs[0].id, { action: 'extractJiraData' }, (response) => {
            if (response && response.success) {
              setJiraData(response.data);
            } else {
              console.log('Failed to extract JIRA data:', response);
            }
          });
        }
      }
    });

    // Set up listener for messages from content scripts
    // This handles cases where the floating button is clicked on JIRA pages
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      if (request.action === 'openPopupWithData') {
        setJiraData(request.jiraData);
      }
    });
  }, []); // Empty dependency array ensures this runs only once on mount

  /**
   * Generate test cases using OpenAI GPT-4 API
   * 
   * This function:
   * 1. Validates that API key and JIRA data are available
   * 2. Constructs a detailed prompt with JIRA issue information
   * 3. Calls OpenAI API to generate comprehensive test cases
   * 4. Parses the response and updates the test cases state
   * 5. Handles errors gracefully with user feedback
   * 
   * @async
   * @function generateTestCases
   */
  const generateTestCases = async () => {
    // Validate API key is configured
    if (!apiKey) {
      alert('Please configure your OpenAI API key in settings first!');
      setSettingsOpen(true);
      return;
    }

    // Validate JIRA data and acceptance criteria are available
    if (!jiraData || !jiraData.acceptanceCriteria) {
      alert('No acceptance criteria found! Please navigate to a JIRA issue with acceptance criteria.');
      return;
    }

    // Set loading state to show user that generation is in progress
    setIsGenerating(true);

    try {
      // Construct detailed prompt for OpenAI API
      // This prompt includes all relevant JIRA issue information and specific formatting requirements
      const prompt = `Generate comprehensive test cases for the following JIRA user story:

Title: ${jiraData.title}
Description: ${jiraData.description}
Acceptance Criteria: ${jiraData.acceptanceCriteria}

Please generate test cases in the following JSON format:
{
  "testCases": [
    {
      "id": "TC001",
      "title": "Test case title",
      "description": "Detailed test case description",
      "steps": [
        "Step 1: ...",
        "Step 2: ...",
        "Step 3: ..."
      ],
      "expectedResult": "Expected outcome",
      "priority": "High/Medium/Low",
      "type": "Functional/Non-functional/Integration"
    }
  ]
}

Generate 5-8 comprehensive test cases covering positive, negative, and edge cases.`;

      // Make API call to OpenAI GPT-4
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-4', // Using GPT-4 for high-quality test case generation
          messages: [
            {
              role: 'system',
              content: 'You are a senior QA engineer with expertise in creating comprehensive test cases from user stories and acceptance criteria.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          max_tokens: 2000, // Limit response length for popup UI
          temperature: 0.7 // Balance between creativity and consistency
        })
      });

      const data = await response.json();
      
      if (data.choices && data.choices[0]) {
        const content = data.choices[0].message.content;
        
        // Try to parse JSON from the AI response
        // AI sometimes includes additional text around the JSON
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          setTestCases(parsed.testCases || []);
        } else {
          // Fallback: create test cases from text if JSON parsing fails
          // This ensures the extension still works even if AI response format is unexpected
          const lines = content.split('\n').filter(line => line.trim());
          const generatedTestCases = lines.map((line, index) => ({
            id: `TC${String(index + 1).padStart(3, '0')}`,
            title: line.trim(),
            description: `Test case for: ${line.trim()}`,
            steps: ['Step 1: Execute the test', 'Step 2: Verify the result'],
            expectedResult: 'Test passes successfully',
            priority: 'Medium',
            type: 'Functional'
          }));
          setTestCases(generatedTestCases);
        }
      }
    } catch (error) {
      console.error('Error generating test cases:', error);
      alert('Error generating test cases. Please check your API key and try again.');
    } finally {
      // Always reset loading state, regardless of success or failure
      setIsGenerating(false);
    }
  };

  /**
   * Update a specific field of a test case
   * 
   * This function allows users to edit generated test cases before creating them in JIRA.
   * It creates a new array with the updated test case to maintain React's immutability principles.
   * 
   * @param {number} index - Index of the test case to update
   * @param {string} field - Field name to update (title, description, steps, etc.)
   * @param {any} value - New value for the field
   */
  const updateTestCase = (index, field, value) => {
    const updated = [...testCases]; // Create a copy of the test cases array
    updated[index][field] = value; // Update the specific field
    setTestCases(updated); // Update state with the new array
  };

  /**
   * Create a test case in JIRA
   * 
   * This is a placeholder implementation that would integrate with JIRA's REST API.
   * In a production environment, this would:
   * 1. Authenticate with JIRA using stored credentials
   * 2. Create a new test case issue in JIRA
   * 3. Link the test case to the original user story
   * 4. Set appropriate fields (priority, type, etc.)
   * 
   * @param {Object} testCase - The test case object to create in JIRA
   * @param {string} testCase.title - Test case title
   * @param {string} testCase.description - Test case description
   * @param {Array} testCase.steps - Array of test steps
   * @param {string} testCase.expectedResult - Expected result
   * @param {string} testCase.priority - Test case priority (High/Medium/Low)
   * @param {string} testCase.type - Test case type (Functional/Non-functional/Integration)
   */
  const createTestCaseInJira = async (testCase) => {
    try {
      // This would integrate with JIRA API to create the test case
      // For now, we'll show a success message
      alert(`Test case "${testCase.title}" would be created in JIRA!`);
      
      // In a real implementation, you would:
      // 1. Get JIRA credentials from storage
      // 2. Make API call to create test case
      // 3. Link it to the current issue
    } catch (error) {
      console.error('Error creating test case:', error);
      alert('Error creating test case in JIRA');
    }
  };

  /**
   * Save OpenAI API key to Chrome storage
   * 
   * This function securely stores the user's OpenAI API key in Chrome's sync storage.
   * The key is used to authenticate with OpenAI's API for test case generation.
   * Chrome's sync storage encrypts the data and syncs it across devices.
   */
  const saveApiKey = () => {
    // Check if Chrome APIs are available
    if (typeof chrome === 'undefined' || !chrome.storage) {
      alert('Chrome APIs not available');
      return;
    }
    
    // Save API key to Chrome's secure sync storage
    chrome.storage.sync.set({ openaiApiKey: apiKey }, () => {
      setSettingsOpen(false); // Close settings panel
      alert('API key saved successfully!');
    });
  };

  // Render settings panel if settings are open
  if (settingsOpen) {
    return (
      <div className="app">
        <header className="header">
          <h1>⚙️ Settings</h1>
          <button onClick={() => setSettingsOpen(false)} className="close-btn">×</button>
        </header>
        <main className="main">
          <div className="section">
            <h3>OpenAI API Configuration</h3>
            <p>Enter your OpenAI API key to generate test cases using GPT-4:</p>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="sk-..."
              className="api-key-input"
            />
            <div className="buttons">
              <button onClick={saveApiKey} className="primary">Save API Key</button>
              <button onClick={() => setSettingsOpen(false)} className="secondary">Cancel</button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Show loading state if Chrome APIs are not available
  // This handles cases where the extension is loaded outside of Chrome
  if (typeof chrome === 'undefined') {
    return (
      <div className="app">
        <header className="header">
          <h1>🧪 JIRA Test Generator</h1>
        </header>
        <main className="main">
          <div className="section">
            <h3>Loading...</h3>
            <p>Initializing extension...</p>
          </div>
        </main>
      </div>
    );
  }

  // Main application render
  return (
    <div className="app">
      <header className="header">
        <h1>🧪 JIRA Test Generator</h1>
        <button onClick={() => setSettingsOpen(true)} className="settings-btn">⚙️</button>
      </header>

      <main className="main">
        {/* Conditional rendering based on whether JIRA data is available */}
        {jiraData ? (
          <>
            {/* JIRA Issue Information Section */}
            <div className="section">
              <h3>JIRA Issue: {jiraData.issueKey}</h3>
              <p className="issue-title">{jiraData.title}</p>
              <div className="acceptance-criteria">
                <h4>Acceptance Criteria:</h4>
                <p>{jiraData.acceptanceCriteria}</p>
              </div>
            </div>

            {/* Test Case Generation Button */}
            <div className="section">
              <button 
                onClick={generateTestCases} 
                className="primary full-width"
                disabled={isGenerating}
              >
                {isGenerating ? '🔄 Generating...' : '🤖 Generate Test Cases'}
              </button>
            </div>

            {/* Generated Test Cases Section */}
            {testCases.length > 0 && (
              <div className="section">
                <h3>Generated Test Cases ({testCases.length})</h3>
                {testCases.map((testCase, index) => (
                  <div key={index} className="test-case">
                    {/* Test Case Header with Title and Priority */}
                    <div className="test-case-header">
                      <input
                        type="text"
                        value={testCase.title}
                        onChange={(e) => updateTestCase(index, 'title', e.target.value)}
                        className="test-case-title"
                      />
                      <select
                        value={testCase.priority}
                        onChange={(e) => updateTestCase(index, 'priority', e.target.value)}
                        className="priority-select"
                      >
                        <option value="High">High</option>
                        <option value="Medium">Medium</option>
                        <option value="Low">Low</option>
                      </select>
                    </div>
                    
                    {/* Test Case Description */}
                    <textarea
                      value={testCase.description}
                      onChange={(e) => updateTestCase(index, 'description', e.target.value)}
                      className="test-case-description"
                      placeholder="Test case description..."
                    />
                    
                    {/* Test Steps */}
                    <div className="test-case-steps">
                      <h5>Test Steps:</h5>
                      {testCase.steps.map((step, stepIndex) => (
                        <input
                          key={stepIndex}
                          type="text"
                          value={step}
                          onChange={(e) => {
                            const updated = [...testCase.steps];
                            updated[stepIndex] = e.target.value;
                            updateTestCase(index, 'steps', updated);
                          }}
                          className="test-step"
                        />
                      ))}
                    </div>
                    
                    {/* Expected Result */}
                    <textarea
                      value={testCase.expectedResult}
                      onChange={(e) => updateTestCase(index, 'expectedResult', e.target.value)}
                      className="expected-result"
                      placeholder="Expected result..."
                    />
                    
                    {/* Create in JIRA Button */}
                    <button 
                      onClick={() => createTestCaseInJira(testCase)}
                      className="create-btn"
                    >
                      ✅ Create in JIRA
                    </button>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          /* No JIRA Data Available - Show Debug Information */
          <div className="section">
            <h3>No JIRA Issue Detected</h3>
            <p>Please navigate to a JIRA issue page to generate test cases.</p>
            <p className="current-url">Current URL: {currentTab}</p>
            
            {/* Debug Information Section */}
            <div className="debug-info">
              <h4>Debug Information:</h4>
              <p>URL contains atlassian.net: {currentTab.includes('atlassian.net') ? 'Yes' : 'No'}</p>
              <p>URL contains mcas.ms: {currentTab.includes('mcas.ms') ? 'Yes' : 'No'}</p>
              <p>URL contains /browse/: {currentTab.includes('/browse/') ? 'Yes' : 'No'}</p>
              
              {/* Manual Extraction Button for Debugging */}
              <button 
                onClick={() => {
                  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
                    if (tabs[0]) {
                      chrome.tabs.sendMessage(tabs[0].id, { action: 'extractJiraData' }, (response) => {
                        console.log('Manual extraction response:', response);
                        if (response && response.success) {
                          setJiraData(response.data);
                        } else {
                          alert('Failed to extract JIRA data. Check console for details.');
                        }
                      });
                    }
                  });
                }}
                className="primary"
              >
                🔍 Try Manual Extraction
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Footer with Attribution */}
      <footer className="footer">
        <p>Powered by OpenAI GPT-4</p>
      </footer>
    </div>
  );
};

export default App;
