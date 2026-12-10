/** API configuration. Live mode is the default; demo mode is an explicit login choice. */
(function (window) {
  'use strict';

  window.APP_CONFIG = Object.freeze({
    API_BASE: '/api/v1',
    DEFAULT_MODE: 'live'
  });
})(window);
