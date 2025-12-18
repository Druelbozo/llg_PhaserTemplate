/**
 * Dynamic Game Configuration Selector
 *
 * Selects a configuration module from /src/config at runtime based on:
 * 1) URL query parameter: ?config=piggy
 * 2) Fallback: default
 *
 * All config files must share the same schema.
 */

import defaultConfig from './default.js';
import testConfig from './test.js';


const AVAILABLE_CONFIGS = {
    'default': defaultConfig,
    'test': testConfig,
};

function getSelectedConfigName() {
    try {
        // Read from current window, then parent/top (Phaser Editor external runner may iframe the game)
        const readParam = (win) => {
            try {
                return new URLSearchParams(win.location.search).get('config');
            } catch (_) { return null; }
        };

        const fromQuery = readParam(window) || readParam(window.parent) || readParam(window.top);
        if (fromQuery && AVAILABLE_CONFIGS[fromQuery]) {
            return fromQuery;
        }
    } catch (_) {
        // In non-browser contexts, fall through to default
    }
    return 'test';
}

const selectedName = getSelectedConfigName();
const gameConfig = AVAILABLE_CONFIGS[selectedName];

// Export configName for use in index.html title generation
export const configName = selectedName;

export default gameConfig;

