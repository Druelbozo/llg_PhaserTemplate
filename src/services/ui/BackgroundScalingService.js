/**
 * Background Scaling Service
 * 
 * Provides consistent background image scaling across Phaser projects.
 * Handles Phaser-specific operations (texture access, positioning, scaling)
 * while using BackgroundScaler utility for calculations.
 * 
 * Supports flexible viewport dimension sources:
 * - Provided parameters (if caller passes viewportWidth/Height)
 * - scene.scale.width/height (Phaser default - always available)
 * 
 * Projects that want to use ViewportHelper can pass dimensions explicitly:
 * service.startAutoScaling(bg, ViewportHelper.getWidth(), ViewportHelper.getHeight())
 * 
 * @example
 * // Initialize in scene
 * this.backgroundScalingService = new BackgroundScalingService(this);
 * 
 * // Scale once
 * this.backgroundScalingService.scaleBackground(this.bg);
 * 
 * // Auto-scale on resize
 * this.backgroundScalingService.startAutoScaling(this.bg);
 */

import { calculateCoverScale } from '../../utils/ui/graphics/BackgroundScaler.js';

export default class BackgroundScalingService {
    /**
     * Create a new BackgroundScalingService
     * @param {Phaser.Scene} scene - Phaser scene instance
     */
    constructor(scene) {
        this.scene = scene;
        this.resizeListener = null;
        this.backgroundImage = null;
        this.viewportWidth = null;
        this.viewportHeight = null;
        this.retryDelay = 100; // Delay in ms for retry attempts
    }

    /**
     * Get viewport dimensions using priority order:
     * 1. Provided parameters (if passed)
     * 2. scene.scale.width/height (Phaser default - always available)
     * 
     * Projects that want to use ViewportHelper can pass dimensions explicitly:
     * service.scaleBackground(bg, ViewportHelper.getWidth(), ViewportHelper.getHeight())
     * 
     * @param {number} [providedWidth] - Optional viewport width
     * @param {number} [providedHeight] - Optional viewport height
     * @returns {Object} Object with width and height properties
     * @private
     */
    _getViewportDimensions(providedWidth, providedHeight) {
        // Priority 1: Use provided parameters if available
        if (providedWidth !== undefined && providedHeight !== undefined) {
            return { width: providedWidth, height: providedHeight };
        }

        // Priority 2: Use scene.scale (Phaser default - always available)
        if (this.scene && this.scene.scale) {
            const width = this.scene.scale.width;
            const height = this.scene.scale.height;
            if (width > 0 && height > 0) {
                return { width, height };
            }
        }

        // Fallback: return null to indicate failure
        if (typeof console !== 'undefined' && console.warn) {
            console.warn('BackgroundScalingService: Unable to determine viewport dimensions');
        }
        return null;
    }

    /**
     * Get image dimensions from Phaser texture with robust error handling
     * @param {Phaser.GameObjects.Image} backgroundImage - Background image
     * @returns {Object|null} Object with width and height, or null if unavailable
     * @private
     */
    _getImageDimensions(backgroundImage) {
        if (!backgroundImage || !backgroundImage.texture) {
            return null;
        }

        const texture = backgroundImage.texture;

        // Check if texture is missing placeholder
        if (texture.key === "_MISSING") {
            return null;
        }

        let imageWidth, imageHeight;

        try {
            // Try getSourceImage() first (most accurate)
            const sourceImage = texture.getSourceImage();
            if (sourceImage) {
                imageWidth = sourceImage.width || sourceImage.naturalWidth;
                imageHeight = sourceImage.height || sourceImage.naturalHeight;
            } else if (texture.source && texture.source[0]) {
                // Fallback to source[0]
                imageWidth = texture.source[0].width;
                imageHeight = texture.source[0].height;
            } else {
                // Fallback to frame dimensions
                imageWidth = texture.frame.width;
                imageHeight = texture.frame.height;
            }
        } catch (error) {
            // If getSourceImage() fails, try fallback methods
            if (texture.source && texture.source[0]) {
                imageWidth = texture.source[0].width;
                imageHeight = texture.source[0].height;
            } else {
                imageWidth = texture.frame.width;
                imageHeight = texture.frame.height;
            }
        }

        if (!imageWidth || !imageHeight || imageWidth <= 0 || imageHeight <= 0) {
            return null;
        }

        return { width: imageWidth, height: imageHeight };
    }

    /**
     * Scale background image to cover viewport (one-time operation)
     * @param {Phaser.GameObjects.Image} backgroundImage - Background image to scale
     * @param {number} [viewportWidth] - Optional viewport width (uses scene.scale if not provided)
     * @param {number} [viewportHeight] - Optional viewport height (uses scene.scale if not provided)
     * @returns {boolean} True if scaling succeeded, false if retry needed
     */
    scaleBackground(backgroundImage, viewportWidth, viewportHeight) {
        if (!backgroundImage) {
            return false;
        }

        // Get viewport dimensions
        const viewport = this._getViewportDimensions(viewportWidth, viewportHeight);
        if (!viewport || viewport.width <= 0 || viewport.height <= 0) {
            return false;
        }

        // Get image dimensions
        const imageDims = this._getImageDimensions(backgroundImage);
        if (!imageDims) {
            // Texture not ready yet, will need retry
            return false;
        }

        // Calculate cover scale
        const scale = calculateCoverScale(
            imageDims.width,
            imageDims.height,
            viewport.width,
            viewport.height
        );

        if (scale > 0) {
            // Apply scale (same for both X and Y to maintain aspect ratio)
            backgroundImage.setScale(scale);
            
            // Ensure background origin is at center (0.5, 0.5) so it scales from center
            backgroundImage.setOrigin(0.5, 0.5);
            
            // Position at center of viewport
            backgroundImage.setPosition(viewport.width / 2, viewport.height / 2);
            
            return true;
        }

        return false;
    }

    /**
     * Scale background with retry logic for textures not yet loaded
     * @param {Phaser.GameObjects.Image} backgroundImage - Background image to scale
     * @param {number} [viewportWidth] - Optional viewport width
     * @param {number} [viewportHeight] - Optional viewport height
     * @param {number} [maxRetries] - Maximum number of retry attempts (default: 10)
     * @private
     */
    _scaleBackgroundWithRetry(backgroundImage, viewportWidth, viewportHeight, maxRetries = 10) {
        const success = this.scaleBackground(backgroundImage, viewportWidth, viewportHeight);
        
        if (!success && maxRetries > 0) {
            // Texture not ready, retry after delay
            this.scene.time.delayedCall(this.retryDelay, () => {
                this._scaleBackgroundWithRetry(backgroundImage, viewportWidth, viewportHeight, maxRetries - 1);
            });
        }
    }

    /**
     * Start automatic scaling on resize events
     * @param {Phaser.GameObjects.Image} backgroundImage - Background image to scale
     * @param {number} [viewportWidth] - Optional viewport width (uses scene.scale if not provided)
     * @param {number} [viewportHeight] - Optional viewport height (uses scene.scale if not provided)
     */
    startAutoScaling(backgroundImage, viewportWidth, viewportHeight) {
        // Stop any existing auto-scaling
        this.stopAutoScaling();

        // Store references
        this.backgroundImage = backgroundImage;
        this.viewportWidth = viewportWidth;
        this.viewportHeight = viewportHeight;

        // Scale immediately
        this._scaleBackgroundWithRetry(backgroundImage, viewportWidth, viewportHeight);

        // Set up resize listener
        this.resizeListener = () => {
            this._scaleBackgroundWithRetry(backgroundImage, viewportWidth, viewportHeight);
        };

        // Listen to Phaser scale resize events
        if (this.scene && this.scene.scale) {
            this.scene.scale.on('resize', this.resizeListener);
        }
    }

    /**
     * Stop automatic scaling
     */
    stopAutoScaling() {
        if (this.resizeListener && this.scene && this.scene.scale) {
            this.scene.scale.off('resize', this.resizeListener);
        }
        
        this.resizeListener = null;
        this.backgroundImage = null;
        this.viewportWidth = null;
        this.viewportHeight = null;
    }

    /**
     * Clean up service (call when scene is destroyed)
     */
    destroy() {
        this.stopAutoScaling();
        this.scene = null;
    }
}

