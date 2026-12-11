<<<<<<< HEAD
/**
 * Application Configuration
 * Set USE_MOCK = false to use the live FastAPI + MySQL + ML backend.
 */
const API_BASE = "/api/v1";
const USE_MOCK = false;

window.APP_CONFIG = {
  API_BASE,
  USE_MOCK
};
=======
/** API configuration. Live mode is the default; demo mode is an explicit login choice. */
(function (window) {
  'use strict';

  window.APP_CONFIG = Object.freeze({
    API_BASE: '/api/v1',
    DEFAULT_MODE: 'live'
  });
})(window);
>>>>>>> 30fe354d4d9d61e17c7478d8850ed92ce9151705
