chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.command === 'send_to_api') {
    if (request.tab) {
      handleRequest(request.target, request.tab, request.user);
    } else {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs && tabs.length > 0) {
          handleRequest(request.target, tabs[0], request.user);
        } else {
          showBadge('ERR', '#FF0000', 3);
        }
      });
    }
    return true; // Indicate asynchronous response.
  }
});

function handleRequest(target, tab, userText = "") {
  if (!tab) {
    showBadge('ERR', '#FF0000', 3);
    return;
  }

  chrome.scripting.executeScript(
    {
      target: { tabId: tab.id },
      func: () => document.body.innerText,
    },
    (injectionResults) => {
      if (chrome.runtime.lastError) {
        console.error('Content script injection failed:', chrome.runtime.lastError.message);
      }

      let pageContent = '';
      if (injectionResults && injectionResults[0] && injectionResults[0].result) {
        pageContent = injectionResults[0].result;
      }

      if (typeof pageContent === 'string') {
        pageContent = btoa(unescape(encodeURIComponent(pageContent)));
      }

      const payload = {
        url: tab.url,
        title: tab.title,
        content: pageContent,
        user: userText,
      };

      const headers = {
        'Content-Type': 'application/json',
      };

      if (target.apiKey) {
        headers['Authorization'] = `Bearer ${target.apiKey}`;
      }

      chrome.storage.local.get({ requestTimeout: 5000 }, (settings) => {
        const timeoutDuration = settings.requestTimeout;

        showBadge('...', '#FFD700', timeoutDuration / 1000);

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeoutDuration);

        fetch(target.url, {
          method: 'POST',
          headers: headers,
          body: JSON.stringify(payload),
          signal: controller.signal,
        })
          .then(response => {
            clearTimeout(timeoutId);
            if (response.ok) {
              showBadge('OK', '#4CAF50', 3);
            } else {
              showBadge('ERR', '#FF0000', 3);
            }
          })
          .catch(error => {
            clearTimeout(timeoutId);
            showBadge('ERR', '#FF0000', 3);
          });
      });
    }
  );
}

function showBadge(text, color, delayInSeconds) {
  chrome.action.setBadgeText({ text: text });
  chrome.action.setBadgeBackgroundColor({ color: color });
  if (delayInSeconds > 0) {
    chrome.alarms.create('clearBadge', { delayInMinutes: delayInSeconds / 60 });
  }
}

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'clearBadge') {
    chrome.action.setBadgeText({ text: '' });
  }
});
