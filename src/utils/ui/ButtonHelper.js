/**
 * ButtonHelper - Utility functions for creating and managing buttons
 * 
 * Provides helper methods to simplify button creation, layout, and registration
 * with ButtonFactory and ButtonManager.
 */

import ButtonFactory from './ButtonFactory.js';

export default class ButtonHelper {
    /**
     * Find an existing button in the scene or create a new one
     * @param {Phaser.Scene} scene - Phaser scene instance
     * @param {string} label - Button label/identifier
     * @param {Object} config - Button configuration for ButtonFactory.createButton()
     * @param {number} [defaultStartScale=1.0] - Default startScale if button exists from scene file
     * @returns {Object|null} Button result object {container, nineslice, content, label} or null
     */
    static findOrCreateButton(scene, label, config, defaultStartScale = 1.0) {
        if (!scene || !label) {
            console.error('[ButtonHelper] Scene and label are required');
            return null;
        }

        // Check if button exists as class property (from scene file)
        let existingButton = scene[label];
        
        // If not found, try to find in children list
        if (!existingButton) {
            existingButton = scene.children.list.find(
                child => child.label === label && child.type === 'Container'
            );
        }

        if (existingButton) {
            // Button exists from scene file, construct result object
            const ninesliceLabel = label.replace('Button', 'Btn') + '_Main';
            const nineslice = existingButton.list.find(
                child => child.label === ninesliceLabel && child.type === 'NineSlice'
            );
            
            // Find content (Image for icon buttons, Text for text buttons)
            let content = null;
            if (config.buttonType === 'icon' && config.icon) {
                content = existingButton.list.find(
                    child => (child.label === config.iconLabel || child.texture?.key === config.icon) && child.type === 'Image'
                );
            } else if (config.buttonType === 'text') {
                content = existingButton.list.find(child => child.type === 'Text');
            }

            // Apply startScale if needed (button from scene file)
            if (existingButton.scaleX === 1 && existingButton.scaleY === 1 && defaultStartScale !== 1.0) {
                existingButton.setScale(defaultStartScale, defaultStartScale);
            }

            // Store icon reference if iconLabel provided
            if (content && config.iconLabel) {
                scene[config.iconLabel] = content;
            }

            // Construct button result object
            return {
                container: existingButton,
                nineslice: nineslice,
                content: content,
                label: label
            };
        } else {
            // Button doesn't exist, create it using ButtonFactory
            // Verify required textures exist
            const requiredTextures = ['Btn_Main'];
            if (config.buttonType === 'icon' && config.icon) {
                requiredTextures.push(config.icon);
            }

            const missingTextures = requiredTextures.filter(texture => !scene.textures.exists(texture));
            if (missingTextures.length > 0) {
                console.error(`[ButtonHelper] Required textures not found for button '${label}':`, missingTextures);
                return null;
            }

            // Create button using ButtonFactory
            const buttonResult = ButtonFactory.createButton(scene, config);
            
            if (buttonResult) {
                // Store icon reference if iconLabel provided
                if (buttonResult.content && config.iconLabel) {
                    scene[config.iconLabel] = buttonResult.content;
                }
                
                // Ensure button is added to scene
                scene.add.existing(buttonResult.container);
            } else {
                console.error(`[ButtonHelper] ButtonFactory.createButton returned null/undefined for '${label}'`);
            }

            return buttonResult;
        }
    }

    /**
     * Create multiple buttons with relative positioning
     * @param {Phaser.Scene} scene - Phaser scene instance
     * @param {Array<Object>} buttonConfigs - Array of button configurations
     * @param {Object} layoutOptions - Layout configuration
     * @param {string} [layoutOptions.anchor='center'] - Horizontal alignment: 'center' | 'left' | 'right'
     * @param {string} [layoutOptions.verticalPosition='bottom'] - Vertical position: 'top' | 'center' | 'bottom'
     * @param {number} [layoutOptions.insetY=0] - Vertical inset from edge
     * @param {number} [layoutOptions.buttonSpacing=30] - Horizontal spacing between buttons
     * @param {number} [layoutOptions.startScale=1.0] - Default scale for all buttons
     * @param {Object} [layoutOptions.origin={x: 0.5, y: 0.5}] - Default origin for all buttons
     * @param {number} [layoutOptions.iconScale=0.8] - Default icon scale for all icon buttons (relative to button size)
     * @param {number} [layoutOptions.textScale] - Default text scale for all text buttons (relative to button height, e.g., 0.4 = 40% of button height)
     * @returns {Array<Object>} Array of button result objects
     */
    static createButtonLayout(scene, buttonConfigs, layoutOptions = {}) {
        if (!scene || !Array.isArray(buttonConfigs) || buttonConfigs.length === 0) {
            console.error('[ButtonHelper] Invalid parameters for createButtonLayout');
            return [];
        }

        const {
            anchor = 'center',
            verticalPosition = 'bottom',
            insetY = 0,
            buttonSpacing = 30,
            startScale = 1.0,
            origin = { x: 0.5, y: 0.5 },
            iconScale = 0.8,
            textScale
        } = layoutOptions;

        const buttonResults = [];
        const baseHeight = 150; // Base button height from ButtonFactory

        // Calculate vertical position
        let buttonY;
        if (verticalPosition === 'top') {
            buttonY = insetY;
        } else if (verticalPosition === 'center') {
            buttonY = scene.scale.height / 2;
        } else { // 'bottom'
            buttonY = scene.scale.height - insetY;
        }

        // Process each button config
        for (let i = 0; i < buttonConfigs.length; i++) {
            const buttonConfig = buttonConfigs[i];
            const label = buttonConfig.label;
            const aspectRatio = buttonConfig.aspectRatio || 1.0;
            const buttonStartScale = buttonConfig.startScale !== undefined ? buttonConfig.startScale : startScale;
            const buttonOrigin = buttonConfig.origin || origin;
            // Use iconScale from button config if provided, otherwise use layout default
            const buttonIconScale = buttonConfig.iconScale !== undefined ? buttonConfig.iconScale : iconScale;
            // Use textScale from button config if provided, otherwise use layout default
            const buttonTextScale = buttonConfig.textScale !== undefined ? buttonConfig.textScale : textScale;

            // Calculate button width (accounting for aspectRatio and startScale)
            const buttonWidth = baseHeight * aspectRatio * buttonStartScale;

            // Calculate horizontal position
            let buttonX;
            if (i === 0) {
                // First button: position based on anchor
                if (anchor === 'left') {
                    buttonX = buttonWidth / 2 + insetY; // Use insetY as horizontal inset too
                } else if (anchor === 'right') {
                    buttonX = scene.scale.width - (buttonWidth / 2) - insetY;
                } else { // 'center'
                    buttonX = scene.scale.width / 2;
                }
            } else {
                // Subsequent buttons: position relative to previous button
                const prevButtonResult = buttonResults[i - 1];
                if (prevButtonResult && prevButtonResult.container) {
                    const prevAspectRatio = buttonConfigs[i - 1].aspectRatio || 1.0;
                    const prevStartScale = buttonConfigs[i - 1].startScale !== undefined ? buttonConfigs[i - 1].startScale : startScale;
                    const prevButtonWidth = baseHeight * prevAspectRatio * prevStartScale;
                    
                    buttonX = prevButtonResult.container.x + (prevButtonWidth / 2) + buttonSpacing + (buttonWidth / 2);
                } else {
                    // Fallback: position relative to center
                    buttonX = (scene.scale.width / 2) + buttonWidth / 2 + buttonSpacing;
                }
            }

            // Merge layout options into button config
            const fullConfig = {
                ...buttonConfig,
                startScale: buttonStartScale,
                position: { x: buttonX, y: buttonY },
                origin: buttonOrigin
            };

            // Add iconScale for icon buttons (only if not already specified in buttonConfig)
            if (buttonConfig.buttonType === 'icon' && buttonConfig.iconScale === undefined) {
                fullConfig.iconScale = buttonIconScale;
            }

            // Add textScale for text buttons (only if not already specified in buttonConfig)
            if (buttonConfig.buttonType === 'text' && buttonConfig.textScale === undefined && buttonTextScale !== undefined) {
                fullConfig.textScale = buttonTextScale;
            }

            // Find or create button
            const buttonResult = ButtonHelper.findOrCreateButton(scene, label, fullConfig, buttonStartScale);
            
            if (buttonResult) {
                buttonResults.push(buttonResult);
            } else {
                console.warn(`[ButtonHelper] Failed to create button '${label}'`);
            }
        }

        return buttonResults;
    }

    /**
     * Register multiple buttons with ButtonManager using default config
     * @param {ButtonManager} buttonManager - ButtonManager instance
     * @param {Array<Object>} buttonResults - Array of button result objects
     * @param {Object} onClickCallbacks - Map of button labels to onClick callbacks { label: onClick }
     * @param {Object} [perButtonConfigs={}] - Optional per-button config overrides { label: { hoverScale: 1.1, ... } }
     */
    static registerButtonsWithDefaults(buttonManager, buttonResults, onClickCallbacks = {}, perButtonConfigs = {}) {
        if (!buttonManager || !Array.isArray(buttonResults)) {
            console.error('[ButtonHelper] Invalid parameters for registerButtonsWithDefaults');
            return;
        }

        buttonResults.forEach(buttonResult => {
            if (!buttonResult || !buttonResult.label) {
                return;
            }

            const label = buttonResult.label;
            const onClick = onClickCallbacks[label] || (() => {});
            const perButtonConfig = perButtonConfigs[label] || {};

            // Register with ButtonManager (default config is applied automatically)
            buttonManager.registerButton(buttonResult, {
                onClick,
                ...perButtonConfig // Allow per-button overrides
            });
        });
    }
}

