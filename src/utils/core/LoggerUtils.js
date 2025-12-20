/**
 * Logger Utility Functions
 * Provides centralized, configurable logging utilities
 */

// Logging configuration
let config = {
    enabled: true,
    debugEnabled: false, // Set to true to enable debug logs
    logLevel: 'info' // 'debug', 'info', 'warn', 'error', 'none'
};

/**
 * Configure logger settings
 * @param {Object} options - Configuration options
 * @param {boolean} options.enabled - Enable/disable all logging
 * @param {boolean} options.debugEnabled - Enable/disable debug logs
 * @param {string} options.logLevel - Minimum log level ('debug', 'info', 'warn', 'error', 'none')
 */
export function configureLogger(options = {}) {
    config = { ...config, ...options };
}

/**
 * Log an info message
 * @param {string} message - Log message
 * @param {...*} args - Additional arguments to log
 */
export function log(message, ...args) {
    if (!config.enabled || config.logLevel === 'none') return;
    if (config.logLevel === 'error' || config.logLevel === 'warn') return;
    
    if (args.length > 0) {
        console.log(message, ...args);
    } else {
        console.log(message);
    }
}

/**
 * Log a warning message
 * @param {string} message - Warning message
 * @param {...*} args - Additional arguments to log
 */
export function warn(message, ...args) {
    if (!config.enabled || config.logLevel === 'none' || config.logLevel === 'error') return;
    
    if (args.length > 0) {
        console.warn(message, ...args);
    } else {
        console.warn(message);
    }
}

/**
 * Log an error message
 * @param {string} message - Error message
 * @param {...*} args - Additional arguments to log
 */
export function error(message, ...args) {
    if (!config.enabled || config.logLevel === 'none') return;
    
    if (args.length > 0) {
        console.error(message, ...args);
    } else {
        console.error(message);
    }
}

/**
 * Log a debug message (only if debug is enabled)
 * @param {string} message - Debug message
 * @param {...*} args - Additional arguments to log
 */
export function debug(message, ...args) {
    if (!config.enabled || !config.debugEnabled || config.logLevel === 'none') return;
    if (config.logLevel === 'error' || config.logLevel === 'warn' || config.logLevel === 'info') return;
    
    if (args.length > 0) {
        console.log(`[DEBUG] ${message}`, ...args);
    } else {
        console.log(`[DEBUG] ${message}`);
    }
}

/**
 * Start a console group
 * @param {string} label - Group label
 */
export function group(label) {
    if (config.enabled && config.logLevel !== 'none') {
        console.group(label);
    }
}

/**
 * End a console group
 */
export function groupEnd() {
    if (config.enabled && config.logLevel !== 'none') {
        console.groupEnd();
    }
}

/**
 * Check if logging is enabled
 * @returns {boolean} True if logging is enabled
 */
export function isLoggingEnabled() {
    return config.enabled && config.logLevel !== 'none';
}

