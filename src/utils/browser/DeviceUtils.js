/**
 * Device Utility Functions
 * Provides utilities for device type detection and device characteristics
 */

import { clamp } from '../core/MathUtils.js';

/**
 * Get device type based on screen dimensions and orientation
 * @param {number} width - Screen width in pixels
 * @param {number} height - Screen height in pixels
 * @param {string} orientation - Screen orientation: 'portrait', 'landscape', or 'square'
 * @returns {string} Device type: 'mobile' or 'desktop'
 */
export function getDeviceType(width, height, orientation) {
    // If orientation is portrait, always return mobile
    if (orientation === 'portrait') {
        return 'mobile';
    }
    
    // If orientation is landscape, use width threshold (768px)
    // Mobile if width < 768, otherwise desktop
    if (orientation === 'landscape') {
        return width < 768 ? 'mobile' : 'desktop';
    }
    
    // For square orientation, use width threshold
    return width < 768 ? 'mobile' : 'desktop';
}

/**
 * Check if device is mobile
 * @param {number} width - Screen width in pixels
 * @param {number} height - Screen height in pixels
 * @param {string} orientation - Screen orientation: 'portrait', 'landscape', or 'square'
 * @returns {boolean} True if mobile device
 */
export function isMobile(width, height, orientation) {
    return getDeviceType(width, height, orientation) === 'mobile';
}

/**
 * Check if device is desktop
 * @param {number} width - Screen width in pixels
 * @param {number} height - Screen height in pixels
 * @param {string} orientation - Screen orientation: 'portrait', 'landscape', or 'square'
 * @returns {boolean} True if desktop device
 */
export function isDesktop(width, height, orientation) {
    return getDeviceType(width, height, orientation) === 'desktop';
}

/**
 * Get device pixel ratio
 * @returns {number} Device pixel ratio (clamped between 1 and 3)
 */
export function getDPR() {
    return clamp(Math.round(window.devicePixelRatio || 1), 1, 3);
}

/**
 * Check if touch is supported
 * @returns {boolean} True if touch is supported
 */
export function isTouchSupported() {
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
}

