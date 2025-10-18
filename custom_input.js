document.addEventListener('DOMContentLoaded', () => {
  const sendBtn = document.getElementById('send-custom');
  const customText = document.getElementById('custom-text');
  const title = document.getElementById('title');

  const urlParams = new URLSearchParams(window.location.search);
  const targetParam = urlParams.get('target');
  const tabParam = urlParams.get('tab');

  if (!targetParam || !tabParam) {
    window.close();
    return;
  }

  const target = JSON.parse(decodeURIComponent(targetParam));
  const tab = JSON.parse(decodeURIComponent(tabParam));
  title.textContent = `Send to: ${target.name}`;

  sendBtn.addEventListener('click', () => {
    const userText = customText.value;
    chrome.runtime.sendMessage({
      command: 'send_to_api',
      target: target,
      user: userText,
      tab: tab
    });
    window.close();
  });
});