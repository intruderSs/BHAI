// JIRA Test Case Generator Background Script
console.log('JIRA Test Case Generator background script loaded!');

// Listen for extension installation
chrome.runtime.onInstalled.addListener((details) => {
  console.log('JIRA Test Case Generator installed:', details);
  
  // Set default storage values
  chrome.storage.sync.set({
    extensionData: {
      installDate: new Date().toISOString(),
      version: chrome.runtime.getManifest().version,
      name: 'JIRA Test Case Generator'
    }
  });
});

// Listen for messages from content scripts and popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Message received:', request);

  switch (request.action) {
    case 'openPopupWithData':
      // Store JIRA data and open popup
      chrome.storage.local.set({ 
        currentJiraData: request.jiraData,
        timestamp: Date.now()
      }, () => {
        chrome.action.openPopup();
        sendResponse({ success: true });
      });
      return true; // Keep message channel open for async response

    case 'getJiraData':
      // Get stored JIRA data
      chrome.storage.local.get(['currentJiraData'], (result) => {
        sendResponse({ success: true, data: result.currentJiraData });
      });
      return true; // Keep message channel open for async response

    case 'createTestCaseInJira':
      // Create test case in JIRA (placeholder for now)
      createTestCaseInJira(request.testCase, request.jiraData)
        .then(result => {
          sendResponse({ success: true, result: result });
        })
        .catch(error => {
          sendResponse({ success: false, error: error.message });
        });
      return true; // Keep message channel open for async response

    case 'getApiKey':
      // Get stored API key
      chrome.storage.sync.get(['openaiApiKey'], (result) => {
        sendResponse({ success: true, apiKey: result.openaiApiKey });
      });
      return true; // Keep message channel open for async response

    case 'saveApiKey':
      // Save API key
      chrome.storage.sync.set({ openaiApiKey: request.apiKey }, () => {
        sendResponse({ success: true });
      });
      return true; // Keep message channel open for async response

    case 'generateTestCases':
      // Generate test cases using OpenAI API
      generateTestCasesWithAI(request.prompt, request.apiKey)
        .then(result => {
          sendResponse({ success: true, testCases: result });
        })
        .catch(error => {
          sendResponse({ success: false, error: error.message });
        });
      return true; // Keep message channel open for async response

    default:
      sendResponse({ error: 'Unknown action' });
  }
});

// Generate test cases using OpenAI API
const generateTestCasesWithAI = async (prompt, apiKey) => {
  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'You are a senior QA engineer with expertise in creating comprehensive test cases from user stories and acceptance criteria. Always respond with valid JSON format.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: 2000,
        temperature: 0.7
      })
    });

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    
    if (data.choices && data.choices[0]) {
      const content = data.choices[0].message.content;
      
      // Try to parse JSON from the response
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return parsed.testCases || [];
      } else {
        throw new Error('Invalid response format from OpenAI API');
      }
    } else {
      throw new Error('No response from OpenAI API');
    }
  } catch (error) {
    console.error('Error generating test cases:', error);
    throw error;
  }
};

// Create test case in JIRA (placeholder implementation)
const createTestCaseInJira = async (testCase, jiraData) => {
  // This is a placeholder implementation
  // In a real implementation, you would:
  // 1. Get JIRA credentials from storage
  // 2. Make API call to JIRA to create test case
  // 3. Link it to the current issue
  
  console.log('Creating test case in JIRA:', testCase);
  console.log('For JIRA issue:', jiraData.issueKey);
  
  // Simulate API call delay
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  return {
    testCaseId: `TC-${Date.now()}`,
    message: `Test case "${testCase.title}" created successfully in JIRA issue ${jiraData.issueKey}`
  };
};

// Listen for tab updates to detect JIRA pages
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    // Check if it's a JIRA page
    if (tab.url.includes('atlassian.net') || tab.url.includes('jira.com')) {
      console.log('JIRA page detected:', tab.url);
      
      // Update extension icon to show it's active
      chrome.action.setIcon({
        tabId: tabId,
        path: {
          "16": "icons/icon16.png",
          "48": "icons/icon48.png",
          "128": "icons/icon128.png"
        }
      });
      
      chrome.action.setTitle({
        tabId: tabId,
        title: 'JIRA Test Case Generator - Ready to generate test cases'
      });
    } else {
      // Reset icon for non-JIRA pages
      chrome.action.setTitle({
        tabId: tabId,
        title: 'JIRA Test Case Generator - Navigate to a JIRA issue'
      });
    }
  }
});

// Listen for extension icon click
chrome.action.onClicked.addListener((tab) => {
  console.log('Extension icon clicked on tab:', tab.id);
  // This will open the popup automatically due to manifest configuration
});

// Handle context menu (optional)
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'generateTestCases',
    title: 'Generate Test Cases from Acceptance Criteria',
    contexts: ['page'],
    documentUrlPatterns: ['*://*.atlassian.net/*', '*://*.jira.com/*']
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'generateTestCases') {
    // Send message to content script to extract data and open popup
    chrome.tabs.sendMessage(tab.id, { action: 'extractJiraData' }, (response) => {
      if (response && response.success) {
        chrome.runtime.sendMessage({
          action: 'openPopupWithData',
          jiraData: response.data
        });
      }
    });
  }
});
