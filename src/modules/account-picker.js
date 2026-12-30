(function(global) {
  'use strict';

  // Shared by the toolbar popup and the installation/setup page.
  global.initAccountPicker = function({ showStatus, onSaved = () => {} }) {
    const { t } = global.ZaliczGmineI18n;
    const api = global.createZaliczGmineApi();
    const selectedUserEl = document.getElementById('selectedUser');
    const userIdInput = document.getElementById('userIdInput');
    const saveUserIdBtn = document.getElementById('saveUserIdBtn');

    function renderSelectedUser(userId, username) {
      selectedUserEl.textContent = userId
        ? t('account.selected', { username: username || t('account.userIdFallback', { id: userId }), id: userId })
        : t("account.noneSelected");
      selectedUserEl.title = userId ? t('account.userIdTitle', { id: userId }) : '';
    }

    function loadSelectedUser() {
      chrome.storage.local.get(['zaliczGmineUserId', 'zaliczGmineUsername'], function(result) {
        renderSelectedUser(result.zaliczGmineUserId, result.zaliczGmineUsername);
      });
    }

    function handleStorageChange(changes, areaName) {
      if (areaName === 'local' && (changes.zaliczGmineUserId || changes.zaliczGmineUsername)) {
        loadSelectedUser();
      }
    }

    chrome.storage.onChanged.addListener(handleStorageChange);
    window.addEventListener('unload', () => chrome.storage.onChanged.removeListener(handleStorageChange));

    const userSearchResults = document.getElementById('userSearchResults');
    let searchVersion = 0;

    userIdInput.addEventListener('input', function() {
      searchVersion++;
      userSearchResults.textContent = '';
    });
    userIdInput.addEventListener('keydown', function(event) {
      if (event.key === 'Enter') saveUserIdBtn.click();
    });

    saveUserIdBtn.addEventListener('click', async function() {
      const query = userIdInput.value.trim();
      const version = ++searchVersion;
      userSearchResults.textContent = '';
      if (!query) {
        showStatus(t("account.queryRequired"), 'error');
        return;
      }
      showStatus(t("account.searching"), 'info');
      try {
        const users = await api.searchUsers(query);
        if (version !== searchVersion) return;
        if (!users.length) {
          showStatus(t("account.noResults"), 'info');
          return;
        }
        showStatus(t("account.selectResult"), 'info');
        for (const user of users) {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'btn btn-secondary';
          button.style.whiteSpace = 'normal';
          button.textContent = `${user.username} (ID: ${user.id})`;
          button.addEventListener('click', () => saveUser(user));
          userSearchResults.appendChild(button);
        }
      } catch (error) {
        if (version !== searchVersion) return;
        showStatus(error.message, 'error');
      }
    });

    function saveUser(user) {
      const userId = String(user.id);
      searchVersion++;
      userSearchResults.textContent = '';
      chrome.storage.local.set({ zaliczGmineUserId: userId, zaliczGmineUsername: user.username }, function() {
        if (chrome.runtime.lastError) {
          showStatus(t("account.saveError"), 'error');
          return;
        }
        renderSelectedUser(userId, user.username);
        userIdInput.value = '';
        showStatus(t('account.saved', { username: user.username }), 'success');
        onSaved(userId, user.username);
      });
    }

    loadSelectedUser();
  };
})(globalThis);
