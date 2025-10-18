document.addEventListener('DOMContentLoaded', () => {
  const targetsList = document.getElementById('targets-list');

  chrome.storage.local.get({ apiTargets: [] }, (data) => {
    const targets = data.apiTargets;
    if (targets.length === 0) {
      document.getElementById('title').textContent = 'No targets configured.';
      return;
    }
    targets.forEach(target => {
      const li = document.createElement('li');
      
      const targetName = document.createElement('span');
      targetName.textContent = target.name;
      // Store data on the parent for easier access
      li.dataset.target = JSON.stringify(target);
      li.appendChild(targetName);

      const addButton = document.createElement('span');
      addButton.textContent = '+';
      addButton.className = 'add-custom-per-target';
      li.appendChild(addButton);

      targetsList.appendChild(li);
    });
  });

  targetsList.addEventListener('click', (e) => {
    const li = e.target.closest('li');
    if (!li || !li.dataset.target) return;

    const target = JSON.parse(li.dataset.target);

    if (e.target.matches('.add-custom-per-target')) {
      // Get current tab info to pass to the new window
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs.length === 0) return;
        const tab = tabs[0];
        const targetParam = encodeURIComponent(JSON.stringify(target));
        const tabParam = encodeURIComponent(JSON.stringify(tab));

        chrome.windows.create({
          url: `custom_input.html?target=${targetParam}&tab=${tabParam}`,
          type: 'popup',
          width: 400,
          height: 300
        });
        window.close();
      });
    } else {
      // Default send
      chrome.runtime.sendMessage({ command: 'send_to_api', target: target });
      window.close();
    }
  });
});