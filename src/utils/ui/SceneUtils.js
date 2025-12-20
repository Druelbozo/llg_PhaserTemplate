/**
 * Scene Utility Functions
 * Provides helper functions for accessing screen dimensions and scene properties
 * 
 * Uses ViewportHelper (which uses visualViewport API when available) for accurate
 * viewport dimensions that account for mobile browser UI overlays.
 */

import { warn } from '../core/LoggerUtils.js';
import { getDeviceType, isMobile, isDesktop, getDPR, isTouchSupported } from '../browser/DeviceUtils.js';
import ViewportHelper from '../browser/ViewportHelper.js';

/**
 * Get screen width
 * Uses ViewportHelper which uses visualViewport API when available for accurate mobile viewport.
 * Falls back to Phaser scene scale width if ViewportHelper is unavailable.
 * @param {Phaser.Scene} scene - Phaser scene object
 * @returns {number} Screen width in pixels
 */
export function getScreenWidth(scene) {
    // Use ViewportHelper for accurate viewport dimensions (uses visualViewport when available)
    // This ensures layout calculations account for mobile browser UI overlays
    const viewportWidth = ViewportHelper.getWidth();
    
    // Fallback to scene scale width if scene is available (for safety)
    if (scene && scene.sys && scene.sys.game && scene.sys.game.scale) {
        const scaleWidth = scene.sys.game.scale.width;
        // If ViewportHelper and scale differ significantly, log a warning but trust ViewportHelper
        if (Math.abs(viewportWidth - scaleWidth) > 10) {
            // Large difference might indicate ResizeHandler hasn't synced yet, but trust ViewportHelper
            // The ResizeHandler will sync Phaser canvas to visualViewport on next resize
        }
        return viewportWidth;
    }
    
    // If scene is invalid, still return ViewportHelper value (better than hardcoded fallback)
    if (viewportWidth > 0) {
        return viewportWidth;
    }
    
    warn('SceneUtils: Invalid scene object and ViewportHelper unavailable');
    return 1920; // Default fallback only if everything fails
}

/**
 * Get screen height
 * Uses ViewportHelper which uses visualViewport API when available for accurate mobile viewport.
 * Falls back to Phaser scene scale height if ViewportHelper is unavailable.
 * @param {Phaser.Scene} scene - Phaser scene object
 * @returns {number} Screen height in pixels
 */
export function getScreenHeight(scene) {
    // Use ViewportHelper for accurate viewport dimensions (uses visualViewport when available)
    // This ensures layout calculations account for mobile browser UI overlays
    const viewportHeight = ViewportHelper.getHeight();
    
    // Fallback to scene scale height if scene is available (for safety)
    if (scene && scene.sys && scene.sys.game && scene.sys.game.scale) {
        const scaleHeight = scene.sys.game.scale.height;
        // If ViewportHelper and scale differ significantly, log a warning but trust ViewportHelper
        if (Math.abs(viewportHeight - scaleHeight) > 10) {
            // Large difference might indicate ResizeHandler hasn't synced yet, but trust ViewportHelper
            // The ResizeHandler will sync Phaser canvas to visualViewport on next resize
        }
        return viewportHeight;
    }
    
    // If scene is invalid, still return ViewportHelper value (better than hardcoded fallback)
    if (viewportHeight > 0) {
        return viewportHeight;
    }
    
    warn('SceneUtils: Invalid scene object and ViewportHelper unavailable');
    return 1080; // Default fallback only if everything fails
}

/**
 * Get screen center coordinates
 * @param {Phaser.Scene} scene - Phaser scene object
 * @returns {Object} Object with x and y center coordinates
 */
export function getScreenCenter(scene) {
    return {
        x: getScreenWidth(scene) / 2,
        y: getScreenHeight(scene) / 2
    };
}

/**
 * Check if screen is in portrait orientation
 * @param {Phaser.Scene} scene - Phaser scene object
 * @returns {boolean} True if portrait, false if landscape
 */
export function isPortrait(scene) {
    const height = getScreenHeight(scene);
    const width = getScreenWidth(scene);
    return height > width;
}

/**
 * Check if screen is in landscape orientation
 * @param {Phaser.Scene} scene - Phaser scene object
 * @returns {boolean} True if landscape, false if portrait
 */
export function isLandscape(scene) {
    return !isPortrait(scene);
}

/**
 * Get screen orientation as string
 * @param {Phaser.Scene} scene - Phaser scene object
 * @returns {string} 'portrait', 'landscape', or 'square'
 */
export function getOrientation(scene) {
    const height = getScreenHeight(scene);
    const width = getScreenWidth(scene);
    
    if (height > width) {
        return 'portrait';
    } else if (width > height) {
        return 'landscape';
    } else {
        return 'square';
    }
}

/**
 * Get device type from scene
 * @param {Phaser.Scene} scene - Phaser scene object
 * @returns {string} Device type: 'mobile' or 'desktop'
 */
export function getDeviceTypeFromScene(scene) {
    const width = getScreenWidth(scene);
    const height = getScreenHeight(scene);
    const orientation = getOrientation(scene);
    return getDeviceType(width, height, orientation);
}

/**
 * Check if device is mobile from scene
 * @param {Phaser.Scene} scene - Phaser scene object
 * @returns {boolean} True if mobile device
 */
export function isMobileFromScene(scene) {
    const width = getScreenWidth(scene);
    const height = getScreenHeight(scene);
    const orientation = getOrientation(scene);
    return isMobile(width, height, orientation);
}

/**
 * Check if device is desktop from scene
 * @param {Phaser.Scene} scene - Phaser scene object
 * @returns {boolean} True if desktop device
 */
export function isDesktopFromScene(scene) {
    const width = getScreenWidth(scene);
    const height = getScreenHeight(scene);
    const orientation = getOrientation(scene);
    return isDesktop(width, height, orientation);
}

/**
 * Get device pixel ratio
 * @returns {number} Device pixel ratio (clamped between 1 and 3)
 */
export function getSceneDPR() {
    return getDPR();
}

/**
 * Check if touch is supported
 * @returns {boolean} True if touch is supported
 */
export function isSceneTouchSupported() {
    return isTouchSupported();
}

