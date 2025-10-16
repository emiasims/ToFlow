const message = new URLSearchParams(window.location.search).get('message');
document.getElementById('message').textContent = message;
setTimeout(() => window.close(), 3000);

