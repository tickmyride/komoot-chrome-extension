(function(global) {
  'use strict';

  const MESSAGE = Object.freeze({
    // content-script.js -> background.js
    FETCH: 'ZALICZGMINE_FETCH',

    // page <-> content-script.js
    FETCH_REQUEST: 'ZALICZGMINE_FETCH_REQUEST',
    FETCH_RESPONSE: 'ZALICZGMINE_FETCH_RESPONSE',

    STORAGE_GET: 'ZALICZGMINE_STORAGE_GET',
    STORAGE_SET: 'ZALICZGMINE_STORAGE_SET',
    STORAGE_RESPONSE: 'ZALICZGMINE_STORAGE_RESPONSE',

    // popup.js <-> content-script.js <-> map-app.js
    COMMAND: 'ZALICZGMINE_COMMAND',
    COMMAND_RESPONSE: 'ZALICZGMINE_COMMAND_RESPONSE'
  });

  // command actions
  const ACTION = Object.freeze({
    GET_STATUS: 'getStatus',
    TOGGLE_COMMUNES: 'toggleCommunes',
    RELOAD_COMMUNES: 'reloadVisitedCommunes',
    IMPORT_GPX: 'importGpx',
    REMOVE_GPX: 'removeGpx'
  });

  // Page-context bridge may only call TickMyRide / ZaliczGmine APIs.
  const ALLOWED_API_ORIGINS = Object.freeze([
    'https://zaliczgmine.pl',
    'https://tickmyride.com'
  ]);

  const ALLOWED_FETCH_RESPONSE_TYPES = Object.freeze(['json', 'text']);

  // Keys the injected page scripts may read / write via postMessage.
  const STORAGE_READ_KEYS = Object.freeze([
    'language',
    'zaliczGmineUserId',
    'zaliczGmineUsername',
    'zaliczGmineGpxList',
    'visitedCommunesCount'
  ]);

  const STORAGE_WRITE_KEYS = Object.freeze([
    'zaliczGmineUsername',
    'visitedCommunesCount'
  ]);

  function isAllowedFetchUrl(url) {
    if (typeof url !== 'string' || url.length > 2048) return false;

    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      return false;
    }

    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    if (!ALLOWED_API_ORIGINS.includes(parsed.origin)) return false;
    if (!parsed.pathname.startsWith('/api/')) return false;

    return true;
  }

  function isAllowedFetchResponseType(responseType) {
    return ALLOWED_FETCH_RESPONSE_TYPES.includes(responseType || 'json');
  }

  function filterStorageReadKeys(keys) {
    if (keys == null) return [...STORAGE_READ_KEYS];
    const list = Array.isArray(keys) ? keys : [keys];
    return list.filter(key => typeof key === 'string' && STORAGE_READ_KEYS.includes(key));
  }

  function filterStorageWriteData(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null;

    const filtered = {};
    for (const key of STORAGE_WRITE_KEYS) {
      if (Object.prototype.hasOwnProperty.call(data, key)) {
        filtered[key] = data[key];
      }
    }

    return Object.keys(filtered).length ? filtered : null;
  }

  global.ZaliczGmineMessageProtocol = Object.freeze({
    MESSAGE,
    ACTION,
    ALLOWED_API_ORIGINS,
    STORAGE_READ_KEYS,
    STORAGE_WRITE_KEYS,
    isAllowedFetchUrl,
    isAllowedFetchResponseType,
    filterStorageReadKeys,
    filterStorageWriteData
  });
})(globalThis);
