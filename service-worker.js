chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.command === 'send_to_api') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const activeTab = tabs[0];
      if (!activeTab) {
        // No active tab found, but we can't send a response to the popup
        // as it will be closed. Set an error badge instead.
        chrome.action.setBadgeText({ text: 'ERR' });
        chrome.action.setBadgeBackgroundColor({ color: '#FF0000' });
        chrome.alarms.create('clearBadge', { delayInMinutes: 0.05 }); // Clear after 3 seconds
        return;
      }
      chrome.scripting.executeScript(
        {
          target: { tabId: activeTab.id },
          func: () => document.body.innerText,
        },
        (injectionResults) => {
          if (chrome.runtime.lastError || !injectionResults || !injectionResults.length) {
            console.error('Content script injection failed:', chrome.runtime.lastError?.message);
          }

          let pageContent = '';
          if (injectionResults && injectionResults[0] && injectionResults[0].result) {
            pageContent = injectionResults[0].result;
          }

          if (typeof pageContent === 'string') {
            pageContent = btoa(unescape(encodeURIComponent(pageContent)));
          }
          const payload = {
            url: activeTab.url,
            title: activeTab.title,
            content: pageContent,
          };

          const headers = {
            'Content-Type': 'application/json',
          };

          if (request.target.apiKey) {
            headers['Authorization'] = `Bearer ${request.target.apiKey}`;
          }

          // Set yellow "in-progress" badge
          chrome.action.setBadgeText({ text: '...' });
          chrome.action.setBadgeBackgroundColor({ color: '#FFD700' }); // Yellow

          chrome.storage.local.get({ requestTimeout: 5000 }, (settings) => {
            const timeoutDuration = settings.requestTimeout;
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), timeoutDuration);

            fetch(request.target.url, {
              method: 'POST',
              headers: headers,
              body: JSON.stringify(payload),
              signal: controller.signal,
            })
              .then(response => {
                clearTimeout(timeoutId);
                if (response.ok) {
                  chrome.action.setBadgeText({ text: 'OK' });
                  chrome.action.setBadgeBackgroundColor({ color: '#4CAF50' });
                } else {
                  chrome.action.setBadgeText({ text: 'ERR' });
                  chrome.action.setBadgeBackgroundColor({ color: '#FF0000' });
                }
              })
              .catch(error => {
                clearTimeout(timeoutId);
                chrome.action.setBadgeText({ text: 'ERR' });
                chrome.action.setBadgeBackgroundColor({ color: '#FF0000' });
              })
              .finally(() => {
                chrome.alarms.create('clearBadge', { delayInMinutes: 0.05 }); // Clear after 3 seconds
              });
          });
        }
      );
    });
    // Return true is not strictly necessary here since we are not using sendResponse,
    // but it's good practice if you might add it back later.
    return true;
  }
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'clearBadge') {
    chrome.action.setBadgeText({ text: '' });
  }
});
