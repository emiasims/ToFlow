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
      li.textContent = target.name;
      li.dataset.target = JSON.stringify(target);
      targetsList.appendChild(li);
    });
  });

  targetsList.addEventListener('click', (e) => {
    if (e.target.tagName === 'LI') {
      const target = JSON.parse(e.target.dataset.target);
      chrome.runtime.sendMessage({ command: 'send_to_api', target: target });
      window.close();
    }
  });
});
