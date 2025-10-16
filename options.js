document.addEventListener('DOMContentLoaded', () => {
  const targetForm = document.getElementById('target-form');
  const targetsList = document.getElementById('targets-list');
  const targetIdInput = document.getElementById('target-id');
  const targetNameInput = document.getElementById('target-name');
  const targetUrlInput = document.getElementById('target-url');
  const apiKeyInput = document.getElementById('api-key');
  const cancelEditButton = document.getElementById('cancel-edit');

  let targets = [];
  let draggedItem = null;

  const settingsForm = document.getElementById('settings-form');
  const timeoutInput = document.getElementById('request-timeout');

  const getTargets = (callback) => {
    chrome.storage.local.get({ apiTargets: [] }, (data) => {
      targets = data.apiTargets;
      callback(targets);
    });
  };

  const saveTargets = (updatedTargets, callback) => {
    targets = updatedTargets;
    chrome.storage.local.set({ apiTargets: targets }, callback);
  };

  const loadSettings = () => {
    chrome.storage.local.get({ requestTimeout: 5000 }, (settings) => {
      timeoutInput.value = settings.requestTimeout;
    });
  };

  const saveSettings = (e) => {
    e.preventDefault();
    const newTimeout = parseInt(timeoutInput.value, 10);
    if (!isNaN(newTimeout) && newTimeout >= 1000) {
      chrome.storage.local.set({ requestTimeout: newTimeout }, () => {
        // Optional: Show a success message to the user
        alert('Settings saved!');
      });
    } else {
      alert('Please enter a valid timeout value (minimum 1000ms).');
    }
  };

  const renderTargets = () => {
    targetsList.innerHTML = '';
    targets.forEach((target, index) => {
      const li = document.createElement('li');
      li.dataset.index = index;
      li.draggable = true;
      li.innerHTML = `
        <span>${target.name} - ${target.url}</span>
        <div class="buttons">
          <button class="edit" data-target-id="${target.id}">Edit</button>
          <button class="delete" data-target-id="${target.id}">Delete</button>
        </div>
      `;
      targetsList.appendChild(li);
    });
  };

  const resetForm = () => {
    targetForm.reset();
    targetIdInput.value = '';
    cancelEditButton.style.display = 'none';
  };

  targetForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const targetId = targetIdInput.value;
    const newTargetData = {
      name: targetNameInput.value,
      url: targetUrlInput.value,
      apiKey: apiKeyInput.value,
    };

    if (targetId) {
      // Editing existing target
      const updatedTargets = targets.map(t => t.id === targetId ? { ...t, ...newTargetData } : t);
      saveTargets(updatedTargets, () => {
        renderTargets();
        resetForm();
      });
    } else {
      // Adding new target
      const newTarget = { ...newTargetData, id: `target-${Date.now()}` };
      const updatedTargets = [...targets, newTarget];
      saveTargets(updatedTargets, () => {
        renderTargets();
        resetForm();
      });
    }
  });

  cancelEditButton.addEventListener('click', resetForm);
  settingsForm.addEventListener('submit', saveSettings);

  targetsList.addEventListener('click', (e) => {
    const targetId = e.target.dataset.targetId;
    if (!targetId) return;

    if (e.target.classList.contains('delete')) {
      const updatedTargets = targets.filter(t => t.id !== targetId);
      saveTargets(updatedTargets, renderTargets);
    } else if (e.target.classList.contains('edit')) {
      const targetToEdit = targets.find(t => t.id === targetId);
      if (targetToEdit) {
        targetIdInput.value = targetToEdit.id;
        targetNameInput.value = targetToEdit.name;
        targetUrlInput.value = targetToEdit.url;
        apiKeyInput.value = targetToEdit.apiKey;
        cancelEditButton.style.display = 'inline-block';
        targetNameInput.focus();
      }
    }
  });

  // Drag and Drop functionality
  targetsList.addEventListener('dragstart', (e) => {
    draggedItem = e.target;
    setTimeout(() => {
      e.target.classList.add('dragging');
    }, 0);
  });

  targetsList.addEventListener('dragend', (e) => {
    e.target.classList.remove('dragging');
    const placeholder = document.querySelector('.placeholder');
    if (placeholder) {
      placeholder.remove();
    }
  });

  targetsList.addEventListener('dragover', (e) => {
    e.preventDefault();
    const placeholder = document.querySelector('.placeholder') || document.createElement('li');
    placeholder.className = 'placeholder';

    const afterElement = getDragAfterElement(targetsList, e.clientY);
    if (afterElement == null) {
      targetsList.appendChild(placeholder);
    } else {
      targetsList.insertBefore(placeholder, afterElement);
    }
  });

  targetsList.addEventListener('drop', (e) => {
    e.preventDefault();
    const placeholder = document.querySelector('.placeholder');
    if (placeholder) {
      placeholder.replaceWith(draggedItem);
    }
    
    const reordered = Array.from(targetsList.children).map(li => {
      if (li.classList.contains('placeholder')) return null; // Should not happen if drop is correct
      const id = li.querySelector('.edit').dataset.targetId;
      return targets.find(t => t.id === id);
    }).filter(Boolean);

    saveTargets(reordered, renderTargets);
  });

  function getDragAfterElement(container, y) {
    const draggableElements = [...container.querySelectorAll('li:not(.dragging)')];

    return draggableElements.reduce((closest, child) => {
      const box = child.getBoundingClientRect();
      const offset = y - box.top - box.height / 2;
      if (offset < 0 && offset > closest.offset) {
        return { offset: offset, element: child };
      } else {
        return closest;
      }
    }, { offset: Number.NEGATIVE_INFINITY }).element;
  }

  getTargets(() => {
    renderTargets();
  });
  loadSettings();
});
