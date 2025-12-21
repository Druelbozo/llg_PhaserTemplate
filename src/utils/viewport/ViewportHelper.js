/**
 * ViewportHelper - Utility for getting accurate viewport dimensions
 * 
 * Handles browser UI overlays (like Safari iOS bottom bar) by using the visualViewport API
 * when available, which provides the actual visible viewport excluding browser UI elements.
 * 
 * @example
 * // Get effective viewport dimensions
 * const width = ViewportHelper.getWidth();
 * const height = ViewportHelper.getHeight();
 * 
 * // Get bottom safe area inset (for positioning bottom elements)
 * const bottomInset = ViewportHelper.getBottomSafeAreaInset(scene);
 */
import DeviceDetector from '../device/DeviceDetector.js';

export default class ViewportHelper {
    
    /**
     * Get the effective viewport width
     * Uses visualViewport when available, falls back to window.innerWidth
     * @returns {number} Viewport width in pixels
     */
    static getWidth() {
        if (window.visualViewport && window.visualViewport.width) {
            return window.visualViewport.width;
        }
        return window.innerWidth;
    }

    /**
     * Get the effective viewport height
     * Uses visualViewport when available, which excludes browser UI overlays.
     * The visualViewport API automatically accounts for toolbar show/hide state.
     * Falls back to window.innerHeight for browsers without visualViewport support.
     * @returns {number} Viewport height in pixels
     */
    static getHeight() {
        if (window.visualViewport && window.visualViewport.height) {
            const visualHeight = window.visualViewport.height;
            const innerHeight = window.innerHeight;
            
            // Trust visualViewport - it accounts for all browser UI overlays
            // In landscape mode when Safari hides bars, visualViewport.height will be close to innerHeight
            // In portrait mode when Safari shows bars, visualViewport.height will be smaller
            // The API handles this dynamically, so we just use what it reports
            return visualHeight;
        }
        
        return window.innerHeight;
    }

    /**
     * Get the bottom safe area inset
     * This accounts for browser UI elements that overlay the bottom of the viewport.
     * Uses a simple lookup table based on browser, OS, and orientation.
     * @param {Phaser.Scene} [scene] - Optional Phaser scene for accurate orientation detection
     * @returns {number} Bottom safe area inset in pixels (0 if no inset)
     */
    static getBottomSafeAreaInset(scene = null) {
        const browser = DeviceDetector.getBrowser();
        const os = DeviceDetector.getOS();
        
        // Get orientation - use ViewportUtils if scene provided, otherwise use window dimensions
        let orientation = 'Portrait';
        if (scene) {
            // Use scene dimensions to determine orientation (avoids circular dependency with ViewportUtils)
            try {
                // Use dynamic import to avoid circular dependency issues
                // For now, use scene dimensions directly
                const sceneWidth = scene.sys?.game?.scale?.width || ViewportHelper.getWidth();
                const sceneHeight = scene.sys?.game?.scale?.height || ViewportHelper.getHeight();
                const orientationLower = sceneHeight > sceneWidth ? 'portrait' : 'landscape';
                orientation = orientationLower === 'portrait' ? 'Portrait' : 'Landscape';
            } catch (e) {
                // Fallback to window dimensions
                orientation = ViewportHelper.getHeight() > ViewportHelper.getWidth() ? 'Portrait' : 'Landscape';
            }
        } else {
            orientation = DeviceDetector.getOrientation();
        }
        
        // Check if iOS
        const isIOS = DeviceDetector.isIOS();
        
        // iOS Chrome Portrait: 112
        if (browser === 'Chrome iOS' && isIOS && orientation === 'Portrait') {
            return 112;
        }
        
        // iOS Chrome Landscape: 40
        if (browser === 'Chrome iOS' && isIOS && orientation === 'Landscape') {
            return 40;
        }
        
        // iOS Safari Portrait: 89
        if (browser === 'Safari iOS' && isIOS && orientation === 'Portrait') {
            return 89;
        }
        
        // iOS Safari Landscape: 89
        if (browser === 'Safari iOS' && isIOS && orientation === 'Landscape') {
            return 89;
        }
        
        // All other combinations: 0
        return 0;
    }

    /**
     * Check if visualViewport API is available
     * @returns {boolean} True if visualViewport is supported
     */
    static isVisualViewportSupported() {
        return !!(window.visualViewport && window.visualViewport.height);
    }
}

