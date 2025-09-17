// JIRA Test Case Generator Content Script
console.log('JIRA Test Case Generator content script loaded!');

// Extract JIRA issue data
const extractJiraData = () => {
  const data = {
    issueKey: '',
    title: '',
    description: '',
    acceptanceCriteria: '',
    issueType: '',
    url: window.location.href
  };

  console.log('Extracting JIRA data from:', window.location.href);

  // Extract issue key from URL or page
  const urlMatch = window.location.href.match(/\/browse\/([A-Z]+-\d+)/);
  if (urlMatch) {
    data.issueKey = urlMatch[1];
    console.log('Found issue key:', data.issueKey);
  }

  // Extract title - try multiple selectors
  const titleSelectors = [
    '[data-testid="issue.views.issue-base.foundation.summary.heading"]',
    '#summary-val',
    '.issue-header-content h1',
    'h1[data-testid="issue.views.issue-base.foundation.summary.heading"]',
    '.issue-header-content .issue-header-summary',
    '[data-testid="issue.views.issue-base.foundation.summary.heading"] h1'
  ];
  
  for (const selector of titleSelectors) {
    const titleElement = document.querySelector(selector);
    if (titleElement && titleElement.textContent.trim()) {
      data.title = titleElement.textContent.trim();
      console.log('Found title:', data.title);
      break;
    }
  }

  // Extract description
  const descriptionSelectors = [
    '[data-testid="issue.views.issue-base.foundation.description"]',
    '#description-val',
    '.user-content-block',
    '.issue-body-content .user-content-block',
    '[data-testid="issue.views.issue-base.foundation.description"] .user-content-block'
  ];
  
  for (const selector of descriptionSelectors) {
    const descriptionElement = document.querySelector(selector);
    if (descriptionElement && descriptionElement.textContent.trim()) {
      data.description = descriptionElement.textContent.trim();
      console.log('Found description:', data.description.substring(0, 100) + '...');
      break;
    }
  }

  // Extract acceptance criteria - try multiple selectors
  const acSelectors = [
    '[data-testid="issue.views.issue-base.foundation.acceptance-criteria"]',
    '#acceptance-criteria-val',
    '.acceptance-criteria',
    '[data-testid="issue.views.issue-base.foundation.acceptance-criteria"] .user-content-block',
    '.issue-body-content .acceptance-criteria',
    '[data-testid="issue.views.issue-base.foundation.acceptance-criteria"] .user-content'
  ];
  
  for (const selector of acSelectors) {
    const acElement = document.querySelector(selector);
    if (acElement && acElement.textContent.trim()) {
      data.acceptanceCriteria = acElement.textContent.trim();
      console.log('Found acceptance criteria:', data.acceptanceCriteria.substring(0, 100) + '...');
      break;
    }
  }

  // Extract issue type
  const typeSelectors = [
    '[data-testid="issue.views.issue-base.foundation.issue-type"]',
    '#type-val',
    '.issue-type',
    '[data-testid="issue.views.issue-base.foundation.issue-type"] span',
    '.issue-header-content .issue-type'
  ];
  
  for (const selector of typeSelectors) {
    const typeElement = document.querySelector(selector);
    if (typeElement && typeElement.textContent.trim()) {
      data.issueType = typeElement.textContent.trim();
      console.log('Found issue type:', data.issueType);
      break;
    }
  }

  console.log('Extracted JIRA data:', data);
  return data;
};

// Create floating action button for JIRA
const createJiraButton = () => {
  const button = document.createElement('div');
  button.id = 'jira-test-generator-btn';
  button.innerHTML = '🧪';
  button.title = 'Generate Test Cases from Acceptance Criteria';
  button.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    width: 50px;
    height: 50px;
    background: linear-gradient(135deg, #0052CC 0%, #0065FF 100%);
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    z-index: 10000;
    box-shadow: 0 4px 12px rgba(0, 82, 204, 0.3);
    transition: all 0.2s ease;
    font-size: 20px;
    border: 2px solid #ffffff;
  `;

  button.addEventListener('mouseenter', () => {
    button.style.transform = 'scale(1.1)';
    button.style.boxShadow = '0 6px 16px rgba(0, 82, 204, 0.4)';
  });

  button.addEventListener('mouseleave', () => {
    button.style.transform = 'scale(1)';
    button.style.boxShadow = '0 4px 12px rgba(0, 82, 204, 0.3)';
  });

  button.addEventListener('click', () => {
    const jiraData = extractJiraData();
    
    if (!jiraData.issueKey) {
      showNotification('Please navigate to a JIRA issue first!', 'error');
      return;
    }

    if (!jiraData.acceptanceCriteria) {
      showNotification('No acceptance criteria found for this issue!', 'warning');
      return;
    }

    // Send data to popup
    chrome.runtime.sendMessage({ 
      action: 'openPopupWithData', 
      jiraData: jiraData 
    });
    
    showNotification('Opening Test Case Generator...', 'success');
  });

  return button;
};

// Create notification element
const showNotification = (message, type = 'info') => {
  const colors = {
    success: '#4CAF50',
    error: '#f44336',
    warning: '#ff9800',
    info: '#2196F3'
  };

  const notification = document.createElement('div');
  notification.textContent = message;
  notification.style.cssText = `
    position: fixed;
    top: 80px;
    right: 20px;
    background: ${colors[type]};
    color: white;
    padding: 12px 20px;
    border-radius: 8px;
    z-index: 10001;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
    font-size: 14px;
    font-weight: 500;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
    animation: slideIn 0.3s ease;
    max-width: 300px;
    word-wrap: break-word;
  `;

  // Add animation keyframes
  const style = document.createElement('style');
  style.textContent = `
    @keyframes slideIn {
      from { transform: translateX(100%); opacity: 0; }
      to { transform: translateX(0); opacity: 1; }
    }
  `;
  document.head.appendChild(style);

  document.body.appendChild(notification);

  // Remove notification after 4 seconds
  setTimeout(() => {
    notification.style.animation = 'slideIn 0.3s ease reverse';
    setTimeout(() => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification);
      }
    }, 300);
  }, 4000);
};

// Check if we're on a JIRA issue page
const isJiraIssuePage = () => {
  return window.location.href.includes('/browse/') && 
         (window.location.href.includes('atlassian.net') || 
          window.location.href.includes('jira.com') ||
          window.location.href.includes('mcas.ms')); // Handle corporate proxy domains
};

// Initialize the extension on JIRA pages
const init = () => {
  if (!isJiraIssuePage()) {
    return;
  }

  // Check if button already exists
  if (document.getElementById('jira-test-generator-btn')) {
    return;
  }

  // Add floating button
  const button = createJiraButton();
  document.body.appendChild(button);

  // Listen for messages from popup
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'extractJiraData') {
      const data = extractJiraData();
      sendResponse({ success: true, data: data });
    } else if (request.action === 'createTestCase') {
      // This will be handled by the injected script
      showNotification('Creating test case in JIRA...', 'info');
      sendResponse({ success: true });
    }
  });
};

// Wait for DOM to be ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

// Re-initialize if page content changes (for SPAs)
let lastUrl = location.href;
new MutationObserver(() => {
  const url = location.href;
  if (url !== lastUrl) {
    lastUrl = url;
    setTimeout(init, 1000); // Wait a bit for page to settle
  }
}).observe(document, { subtree: true, childList: true });
