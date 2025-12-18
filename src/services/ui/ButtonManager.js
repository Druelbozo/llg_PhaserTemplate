/**
 * ButtonManager - Manages button interactions for ButtonFactory buttons
 * 
 * Provides hover, press, and disabled state management with robust hit detection
 * that works with nested containers. Uses tinting effects for visual feedback.
 */

export default class ButtonManager {
    constructor(scene, defaultConfig = {}) {
        this.scene = scene;
        this.buttons = new Map(); // Track all managed buttons
        this.isMouseTracking = false;
        
        // Set default configuration for all buttons
        this.defaultConfig = {
            hoverBrightness: 0.2,
            pressDarkness: 0.2,
            hoverScale: 1.05,
            clickScale: 0.95,
            disabledOpacity: 0.4,
            hoverDuration: 200,
            clickDuration: 100,
            ...defaultConfig // Allow override of defaults
        };
        
        // Bind methods to preserve context
        this.handlePointerMove = this.handlePointerMove.bind(this);
        this.handlePointerDown = this.handlePointerDown.bind(this);
        this.handlePointerUp = this.handlePointerUp.bind(this);
    }

    /**
     * Register a button created by ButtonFactory
     * @param {Object} buttonResult - Result from ButtonFactory.createButton()
     * @param {Object} config - Button configuration
     * @param {Function} config.onClick - Click callback
     * @param {number} [config.hoverBrightness=0.2] - Brightness increase on hover (0-1)
     * @param {number} [config.pressDarkness=0.2] - Darkness increase on press (0-1)
     * @param {number} [config.hoverScale=1.05] - Scale on hover
     * @param {number} [config.clickScale=0.95] - Scale on press
     * @param {number} [config.disabledOpacity=0.4] - Opacity when disabled
     * @param {number} [config.hoverDuration=200] - Hover animation duration (ms)
     * @param {number} [config.clickDuration=100] - Press animation duration (ms)
     * @param {string} [config.id] - Optional button ID (uses label if not provided)
     * @returns {string} Button ID
     */
    registerButton(buttonResult, config = {}) {
        console.log('[ButtonManager] registerButton called with:', {
            hasButtonResult: !!buttonResult,
            hasContainer: !!(buttonResult && buttonResult.container),
            hasNineslice: !!(buttonResult && buttonResult.nineslice),
            hasBackground: !!(buttonResult && buttonResult.background),
            config: config
        });
        
        if (!buttonResult || !buttonResult.container) {
            console.error('[ButtonManager] Invalid buttonResult provided:', buttonResult);
            return null;
        }

        // Support both nineslice (9-slice) and background (programmatic) button types
        const nineslice = buttonResult.nineslice;
        const background = buttonResult.background;
        const bg = background || nineslice; // Fallback for validation and operations
        
        if (!bg) {
            console.error('[ButtonManager] ButtonResult must have either background (programmatic) or nineslice (9-slice):', buttonResult);
            return null;
        }
        
        if (!this.scene) {
            console.error('[ButtonManager] Scene is not set');
            return null;
        }
        
        if (!this.scene.input) {
            console.error('[ButtonManager] Scene.input is not available');
            return null;
        }

        // Merge provided config with defaults
        const mergedConfig = Object.assign({}, this.defaultConfig, config);
        
        const {
            onClick,
            hoverBrightness,
            pressDarkness,
            hoverScale,
            clickScale,
            disabledOpacity,
            hoverDuration,
            clickDuration,
            id
        } = mergedConfig;

        const buttonId = id || buttonResult.label || `button_${Date.now()}`;
        const container = buttonResult.container;
        const content = buttonResult.content;

        // Get button dimensions from background (nineslice or sprite)
        const width = bg.width || 150;
        const height = bg.height || 150;

        // Get original tint values (if any)
        const originalBackgroundTint = bg.tint || 0xffffff;
        const originalContentTint = content ? (content.tint || 0xffffff) : null;

        // Capture initial scale (respects any scale set before registration)
        // Read scale directly from the container - ensure we get the actual current value
        // Phaser containers have scaleX and scaleY properties that default to 1.0
        let initialScaleX = 1.0;
        let initialScaleY = 1.0;
        
        if (container && typeof container.scaleX === 'number') {
            initialScaleX = container.scaleX;
        }
        if (container && typeof container.scaleY === 'number') {
            initialScaleY = container.scaleY;
        }
        
        // Debug logging to verify scale is captured correctly
        console.log(`[ButtonManager] Registered button '${buttonId}' with initial scale:`, initialScaleX, initialScaleY, '(container.scaleX/Y:', container.scaleX, container.scaleY, ')');

        // Disable Phaser's built-in interactivity (we handle it ourselves)
        container.disableInteractive();
        if (background) {
            background.disableInteractive();
        }

        // Store button data
        const buttonData = {
            id: buttonId,
            container,
            nineslice,
            background,
            content,
            width,
            height,
            onClick: onClick || (() => {}),
            isHovered: false,
            isPressed: false,
            enabled: true,
            initialScaleX,
            initialScaleY,
            originalBackgroundTint,
            originalContentTint,
            currentBackgroundTint: originalBackgroundTint,
            currentContentTint: originalContentTint,
            animations: {
                hoverBrightness,
                pressDarkness,
                hoverScale,
                clickScale,
                hoverDuration,
                clickDuration
            },
            disabledOpacity
        };

        this.buttons.set(buttonId, buttonData);
        console.log(`[ButtonManager] Button '${buttonId}' registered successfully. Total buttons: ${this.buttons.size}`);

        // Start mouse tracking if not already active
        if (!this.isMouseTracking) {
            console.log('[ButtonManager] Starting mouse tracking');
            this.startMouseTracking();
        } else {
            console.log('[ButtonManager] Mouse tracking already active');
        }

        return buttonId;
    }

    /**
     * Start global mouse tracking
     */
    startMouseTracking() {
        if (this.isMouseTracking) {
            console.log('[ButtonManager] Mouse tracking already active, skipping');
            return;
        }
        
        if (!this.scene || !this.scene.input) {
            console.error('[ButtonManager] Cannot start mouse tracking - scene or scene.input not available');
            return;
        }
        
        console.log('[ButtonManager] Setting up pointer event listeners');
        this.scene.input.on('pointermove', this.handlePointerMove);
        this.scene.input.on('pointerdown', this.handlePointerDown);
        this.scene.input.on('pointerup', this.handlePointerUp);
        
        this.isMouseTracking = true;
        console.log('[ButtonManager] Mouse tracking started successfully');
    }

    /**
     * Stop global mouse tracking
     */
    stopMouseTracking() {
        if (!this.isMouseTracking) return;
        
        this.scene.input.off('pointermove', this.handlePointerMove);
        this.scene.input.off('pointerdown', this.handlePointerDown);
        this.scene.input.off('pointerup', this.handlePointerUp);
        
        this.isMouseTracking = false;
    }

    /**
     * Handle mouse movement
     */
    handlePointerMove(pointer) {
        const mouseX = pointer.x;
        const mouseY = pointer.y;
        
        // Debug: log first few moves to verify it's working
        if (!this._moveLogCount) this._moveLogCount = 0;
        if (this._moveLogCount < 3) {
            console.log(`[ButtonManager] handlePointerMove called (${this._moveLogCount + 1}/3), mouse:`, mouseX, mouseY, 'buttons:', this.buttons.size);
            this._moveLogCount++;
        }
        
        this.buttons.forEach((buttonData) => {
            const { container, width, height, isHovered, isPressed, enabled } = buttonData;
            
            // Skip if button is disabled
            if (!enabled) return;
            
            // Skip if button is currently pressed down
            if (isPressed) return;
            
            // Get button's world position (accounts for parent container positions)
            const worldPosition = this._getWorldPosition(container);
            const x = worldPosition.x;
            const y = worldPosition.y;
            
            // Calculate button bounds
            const left = x - width / 2;
            const right = x + width / 2;
            const top = y - height / 2;
            const bottom = y + height / 2;
            
            // Check if mouse is within button bounds
            const isMouseOverButton = mouseX >= left && mouseX <= right && 
                                     mouseY >= top && mouseY <= bottom;
            
            if (isMouseOverButton && !isHovered) {
                this.handleHoverIn(buttonData);
            } else if (!isMouseOverButton && isHovered) {
                this.handleHoverOut(buttonData);
            }
        });
    }

    /**
     * Handle mouse down
     */
    handlePointerDown(pointer) {
        const mouseX = pointer.x;
        const mouseY = pointer.y;
        
        this.buttons.forEach((buttonData) => {
            const { container, width, height, enabled } = buttonData;
            
            // Skip if button is disabled
            if (!enabled) return;
            
            // Get button's world position (accounts for parent container positions)
            const worldPosition = this._getWorldPosition(container);
            const x = worldPosition.x;
            const y = worldPosition.y;
            
            // Calculate button bounds
            const left = x - width / 2;
            const right = x + width / 2;
            const top = y - height / 2;
            const bottom = y + height / 2;
            
            // Check if mouse is within button bounds
            const isMouseOverButton = mouseX >= left && mouseX <= right && 
                                     mouseY >= top && mouseY <= bottom;
            
            if (isMouseOverButton) {
                this.handlePressDown(buttonData);
            }
        });
    }

    /**
     * Handle mouse up - execute click callback if button was pressed and mouse is still over it
     */
    handlePointerUp(pointer) {
        const mouseX = pointer.x;
        const mouseY = pointer.y;
        
        this.buttons.forEach((buttonData) => {
            const { container, width, height, isHovered, isPressed, animations, onClick, enabled } = buttonData;
            
            // Skip if button is disabled
            if (!enabled) return;
            
            // Only process if button was pressed
            if (!isPressed) return;
            
            // Get button's world position (accounts for parent container positions)
            const worldPosition = this._getWorldPosition(container);
            const x = worldPosition.x;
            const y = worldPosition.y;
            
            // Calculate button bounds
            const left = x - width / 2;
            const right = x + width / 2;
            const top = y - height / 2;
            const bottom = y + height / 2;
            
            // Check if mouse is still within button bounds
            const isMouseOverButton = mouseX >= left && mouseX <= right && 
                                     mouseY >= top && mouseY <= bottom;
            
            // Mark button as no longer pressed
            buttonData.isPressed = false;
            
            // Kill existing tweens
            this.scene.tweens.killTweensOf(container);
            
            // Execute click callback only if mouse is still over the button (proper click/tap)
            if (isMouseOverButton && onClick) {
                onClick();
            }
            
            // Restore visual state
            const { initialScaleX, initialScaleY } = buttonData;
            if (isMouseOverButton && isHovered) {
                // Mouse is still hovering - return to hover state (relative to initial scale)
                const targetScaleX = initialScaleX * animations.hoverScale;
                const targetScaleY = initialScaleY * animations.hoverScale;
                this.scene.tweens.add({
                    targets: container,
                    scaleX: targetScaleX,
                    scaleY: targetScaleY,
                    duration: animations.clickDuration,
                    ease: 'Power2.easeOut'
                });
                // Restore hover effects
                this.applyPressEffects(buttonData, false);
                this.applyHoverEffects(buttonData, true);
            } else {
                // Mouse is no longer hovering - return to initial scale (not hardcoded 1.0)
                this.scene.tweens.add({
                    targets: container,
                    scaleX: initialScaleX,
                    scaleY: initialScaleY,
                    duration: animations.clickDuration,
                    ease: 'Power2.easeOut'
                });
                // Restore original colors
                this.applyPressEffects(buttonData, false);
            }
        });
    }

    /**
     * Handle hover in
     */
    handleHoverIn(buttonData) {
        // Skip if button is disabled
        if (!buttonData.enabled) return;
        
        const { container, animations, initialScaleX, initialScaleY } = buttonData;
        buttonData.isHovered = true;
        
        // Kill existing tweens
        this.scene.tweens.killTweensOf(container);
        
        // Apply scale animation if hoverScale is not 1.0
        // Calculate target scale relative to initial scale
        if (animations.hoverScale !== 1.0) {
            const targetScaleX = initialScaleX * animations.hoverScale;
            const targetScaleY = initialScaleY * animations.hoverScale;
            console.log(`[ButtonManager] Hover in - scaling from ${container.scaleX}/${container.scaleY} to ${targetScaleX}/${targetScaleY} (initial: ${initialScaleX}/${initialScaleY}, hoverScale: ${animations.hoverScale})`);
            this.scene.tweens.add({
                targets: container,
                scaleX: targetScaleX,
                scaleY: targetScaleY,
                duration: animations.hoverDuration,
                ease: 'Power2.easeOut'
            });
        }
        
        // Apply hover effects (brighten tint)
        this.applyHoverEffects(buttonData, true);
    }

    /**
     * Handle hover out
     */
    handleHoverOut(buttonData) {
        // Skip if button is disabled
        if (!buttonData.enabled) return;
        
        const { container, animations, initialScaleX, initialScaleY } = buttonData;
        
        // Prevent duplicate calls if already processing hover out
        if (!buttonData.isHovered) {
            return;
        }
        
        buttonData.isHovered = false;
        
        // Kill existing tweens
        this.scene.tweens.killTweensOf(container);
        
        // Return scale to initial scale (not hardcoded 1.0)
        if (container.scaleX !== initialScaleX || container.scaleY !== initialScaleY) {
            this.scene.tweens.add({
                targets: container,
                scaleX: initialScaleX,
                scaleY: initialScaleY,
                duration: animations.hoverDuration,
                ease: 'Power2.easeOut'
            });
        }
        
        // Reset hover effects (restore original tint)
        this.applyHoverEffects(buttonData, false);
    }

    /**
     * Apply hover effects (brighten tint)
     * @param {Object} buttonData - Button data object
     * @param {boolean} isHover - True for hover in, false for hover out
     */
    applyHoverEffects(buttonData, isHover) {
        const { nineslice, background, content, originalBackgroundTint, originalContentTint, animations } = buttonData;
        const bg = background || nineslice; // Support both types
        
        if (isHover) {
            // Brighten tints
            const brighterBackgroundTint = this._brightenTint(originalBackgroundTint, animations.hoverBrightness);
            if (bg) {
                bg.setTint(brighterBackgroundTint);
            }
            buttonData.currentBackgroundTint = brighterBackgroundTint;
            
            if (content && originalContentTint) {
                const brighterContentTint = this._brightenTint(originalContentTint, animations.hoverBrightness);
                content.setTint(brighterContentTint);
                buttonData.currentContentTint = brighterContentTint;
            }
        } else {
            // Restore original tints
            if (bg) {
                bg.setTint(originalBackgroundTint);
            }
            buttonData.currentBackgroundTint = originalBackgroundTint;
            
            if (content && originalContentTint) {
                content.setTint(originalContentTint);
                buttonData.currentContentTint = originalContentTint;
            }
        }
    }

    /**
     * Handle button press down - set visual pressed state without executing callback
     */
    handlePressDown(buttonData) {
        const { container, animations, initialScaleX, initialScaleY } = buttonData;
        
        // Set button as being pressed down
        buttonData.isPressed = true;
        
        // Kill existing tweens
        this.scene.tweens.killTweensOf(container);
        
        // Click animation - scale down relative to initial scale
        const targetScaleX = initialScaleX * animations.clickScale;
        const targetScaleY = initialScaleY * animations.clickScale;
        this.scene.tweens.add({
            targets: container,
            scaleX: targetScaleX,
            scaleY: targetScaleY,
            duration: animations.clickDuration,
            ease: 'Power2.easeIn'
        });
        
        // Apply darker colors when the button is pressed
        this.applyPressEffects(buttonData, true);
    }

    /**
     * Apply press effects (darken tint)
     * @param {Object} buttonData - Button data object
     * @param {boolean} isPressed - True for pressed, false to restore
     */
    applyPressEffects(buttonData, isPressed) {
        const { nineslice, background, content, originalBackgroundTint, originalContentTint, animations } = buttonData;
        const bg = background || nineslice; // Support both types
        
        if (isPressed) {
            // Darken tints
            const darkerBackgroundTint = this._darkenTint(originalBackgroundTint, animations.pressDarkness);
            if (bg) {
                bg.setTint(darkerBackgroundTint);
            }
            buttonData.currentBackgroundTint = darkerBackgroundTint;
            
            if (content && originalContentTint) {
                const darkerContentTint = this._darkenTint(originalContentTint, animations.pressDarkness);
                content.setTint(darkerContentTint);
                buttonData.currentContentTint = darkerContentTint;
            }
        } else {
            // Restore to current state (hovered or original)
            if (buttonData.isHovered) {
                // If hovering, restore to hovered tint
                const brighterBackgroundTint = this._brightenTint(originalBackgroundTint, animations.hoverBrightness);
                if (bg) {
                    bg.setTint(brighterBackgroundTint);
                }
                buttonData.currentBackgroundTint = brighterBackgroundTint;
                
                if (content && originalContentTint) {
                    const brighterContentTint = this._brightenTint(originalContentTint, animations.hoverBrightness);
                    content.setTint(brighterContentTint);
                    buttonData.currentContentTint = brighterContentTint;
                }
            } else {
                // Restore to original tints
                if (bg) {
                    bg.setTint(originalBackgroundTint);
                }
                buttonData.currentBackgroundTint = originalBackgroundTint;
                
                if (content && originalContentTint) {
                    content.setTint(originalContentTint);
                    buttonData.currentContentTint = originalContentTint;
                }
            }
        }
    }

    /**
     * Enable/disable button
     * @param {string} buttonId - Button ID
     * @param {boolean} enabled - Enable or disable
     */
    setButtonEnabled(buttonId, enabled) {
        const buttonData = this.buttons.get(buttonId);
        if (!buttonData) {
            console.warn(`[ButtonManager] Button '${buttonId}' not found`);
            return;
        }
        
        const { container, background, nineslice, disabledOpacity, originalBackgroundTint, originalContentTint, animations } = buttonData;
        const bg = background || nineslice; // Support both types
        
        buttonData.enabled = enabled;
        
        // Kill any active tweens
        this.scene.tweens.killTweensOf(container);
        
        // Set opacity
        const opacity = enabled ? 1.0 : disabledOpacity;
        container.setAlpha(opacity);
        
        // If button is being enabled, restore original tints and scale
        if (enabled) {
            // Reset hover/pressed states
            buttonData.isHovered = false;
            buttonData.isPressed = false;
            
            // Restore original tints
            if (bg) {
                bg.setTint(originalBackgroundTint);
            }
            buttonData.currentBackgroundTint = originalBackgroundTint;
            
            if (buttonData.content && originalContentTint) {
                buttonData.content.setTint(originalContentTint);
                buttonData.currentContentTint = originalContentTint;
            }
            
            // Reset scale to initial scale (not hardcoded 1.0)
            container.setScale(buttonData.initialScaleX, buttonData.initialScaleY);
        }
    }

    /**
     * Remove a button
     * @param {string} buttonId - Button ID
     */
    removeButton(buttonId) {
        const buttonData = this.buttons.get(buttonId);
        if (buttonData) {
            // Kill any active tweens
            this.scene.tweens.killTweensOf(buttonData.container);
            
            this.buttons.delete(buttonId);
            
            // Stop tracking if no buttons left
            if (this.buttons.size === 0) {
                this.stopMouseTracking();
            }
        }
    }

    /**
     * Remove all buttons
     */
    removeAllButtons() {
        this.buttons.forEach((buttonData) => {
            this.scene.tweens.killTweensOf(buttonData.container);
        });
        this.buttons.clear();
        this.stopMouseTracking();
    }

    /**
     * Get world position of a game object (accounts for parent container positions)
     * @private
     */
    _getWorldPosition(gameObject) {
        let x = gameObject.x || 0;
        let y = gameObject.y || 0;
        let parent = gameObject.parentContainer;
        
        // Traverse up the parent chain to accumulate world position
        while (parent) {
            x += parent.x || 0;
            y += parent.y || 0;
            parent = parent.parentContainer;
        }
        
        return { x, y };
    }

    /**
     * Brighten a tint color by a percentage
     * @private
     * @param {number} tint - Original tint value (0xRRGGBB)
     * @param {number} brightness - Brightness factor (0-1, e.g., 0.2 = 20% brighter)
     * @returns {number} Brightened tint value
     */
    _brightenTint(tint, brightness) {
        // Extract RGB components
        const r = (tint >> 16) & 0xff;
        const g = (tint >> 8) & 0xff;
        const b = tint & 0xff;
        
        // Brighten each component
        const newR = Math.min(255, Math.round(r * (1 + brightness)));
        const newG = Math.min(255, Math.round(g * (1 + brightness)));
        const newB = Math.min(255, Math.round(b * (1 + brightness)));
        
        // Reconstruct tint value
        return (newR << 16) | (newG << 8) | newB;
    }

    /**
     * Darken a tint color by a percentage
     * @private
     * @param {number} tint - Original tint value (0xRRGGBB)
     * @param {number} darkness - Darkness factor (0-1, e.g., 0.2 = 20% darker)
     * @returns {number} Darkened tint value
     */
    _darkenTint(tint, darkness) {
        // Extract RGB components
        const r = (tint >> 16) & 0xff;
        const g = (tint >> 8) & 0xff;
        const b = tint & 0xff;
        
        // Darken each component
        const newR = Math.max(0, Math.round(r * (1 - darkness)));
        const newG = Math.max(0, Math.round(g * (1 - darkness)));
        const newB = Math.max(0, Math.round(b * (1 - darkness)));
        
        // Reconstruct tint value
        return (newR << 16) | (newG << 8) | newB;
    }

    /**
     * Clean up service (call when scene is destroyed)
     */
    destroy() {
        this.removeAllButtons();
        this.scene = null;
    }
}

