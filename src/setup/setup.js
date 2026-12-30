document.addEventListener('DOMContentLoaded', async () => {
  const i18n = globalThis.ZaliczGmineI18n;
  const settings = await chrome.storage.local.get(['language', 'zaliczGmineUserId']);
  i18n.setLanguage(settings.language);
  const languageSelect = document.getElementById('languageSelect');
  languageSelect.value = Object.hasOwn(i18n.messages, settings.language) ? settings.language : 'auto';
  languageSelect.addEventListener('change', async () => {
    languageSelect.disabled = true;
    try {
      await chrome.storage.local.set({ language: languageSelect.value });
      // Reinitialize translations and account search with the selected API language.
      window.location.reload();
    } catch (error) {
      languageSelect.value = Object.hasOwn(i18n.messages, settings.language) ? settings.language : 'auto';
      languageSelect.disabled = false;
      const status = document.getElementById('status');
      status.textContent = i18n.t('language.saveError');
      status.className = 'status error';
      status.style.display = 'block';
    }
  });
  document.documentElement.lang = i18n.language;
  document.title = `${i18n.t('setup.title')} — ${i18n.brand()}`;
  document.querySelectorAll('[data-i18n]').forEach(el => {
    el.textContent = i18n.t(el.dataset.i18n);
  });
  for (const attr of ['placeholder', 'aria-label']) {
    document.querySelectorAll(`[data-i18n-${attr}]`).forEach(el => {
      el.setAttribute(attr, i18n.t(el.getAttribute(`data-i18n-${attr}`)));
    });
  }
  document.querySelector('.header-title').textContent = i18n.brand();
  const logo = document.querySelector('.logo');
  logo.alt = i18n.brand();
  logo.src = i18n.language === 'pl' ? '../assets/zaliczgmine-badge.png' : '../assets/icons/icon128.png';
  document.getElementById('veloPlannerLink').href = `https://veloplanner.com/${i18n.language}/plan`;
  const nextSteps = document.getElementById('nextSteps');
  nextSteps.hidden = !settings.zaliczGmineUserId;
  globalThis.initAccountPicker({
    showStatus(message, type) {
      const status = document.getElementById('status');
      status.textContent = message;
      status.className = `status ${type}`;
      status.style.display = 'block';
    },
    onSaved() {
      nextSteps.hidden = false;
    }
  });
  document.getElementById('userIdInput').focus();
});
