/**
 * Button Factory
 * 
 * Creates standardized button structures that work with both Phaser Editor
 * scene files and runtime code. Supports icon buttons and text buttons.
 * 
 * @example
 * // Create an icon button (square, aspectRatio 1.0)
 * const soundButton = ButtonFactory.createButton(scene, {
 *     label: 'soundButton',
 *     buttonType: 'icon',
 *     icon: 'icon_sound_on_128',
 *     iconLabel: 'soundIcon',
 *     aspectRatio: 1.0,
 *     position: {x: 0, y: -124}
 * });
 * 
 * @example
 * // Create a text button (rectangular, aspectRatio 2.0)
 * const customButton = ButtonFactory.createButton(scene, {
 *     label: 'customButton',
 *     buttonType: 'text',
 *     text: 'Click Me',
 *     aspectRatio: 2.0,
 *     position: {x: 0, y: -124}
 * });
 */

import OnAwake from '../../../scriptNodes/basics/OnAwake.js';
import OnEvent from '../../../scriptNodes/basics/OnEvent.js';
import setThemeColor from '../../../scriptNodes/theme/setThemeColor.js';
import FontUtils from '../../fonts/FontUtils.js';
import ColorUtils from '../theme/ColorUtils.js';
import { GameConfig } from '../../game/GameConfig.js';
import { getScreenHeight } from '../../viewport/ViewportUtils.js';

export default class ButtonFactory {
    // Prefab IDs for script nodes (used in scene file definitions)
    static ON_AWAKE_PREFAB_ID = "c0625a56-ee9d-4d1e-bd39-1293f2a0cadb";
    static ON_EVENT_PREFAB_ID = "7e57dc4b-3f41-476b-8431-f03ca75083fd";
    static SET_THEME_COLOR_PREFAB_ID = "959d638e-478d-449d-859a-6dfc5cb9288e";

    // Default configuration constants (can be overridden in createButton config)
    static DEFAULT_ORIGIN = { x: 0.5, y: 0.5 };  // Center origin (0.5, 0.5 = center, 0.5, 1.0 = bottom-center)
    static DEFAULT_ICON_SCALE = 0.8;  // Icon scale factor (relative to button size)
    static DEFAULT_TEXT_SCALE = 0.5;  // Text scale factor (relative to button height)
    static DEFAULT_POSITION = { x: 0, y: 0 };  // Default position (for LayoutGroupFactory use case)

    /**
     * Create a gradient button background using canvas
     * @private
     * @param {Phaser.Scene} scene - Phaser scene instance
     * @param {number} width - Button width
     * @param {number} height - Button height
     * @param {string} tintColor - Tint color in hex format (e.g., '#5700b9')
     * @param {number} cornerRadius - Corner radius (multiplier 0-1 or absolute >1)
     * @returns {Phaser.GameObjects.Sprite} Gradient button background sprite
     */
    static _createGradientButtonBackground(scene, width, height, tintColor, cornerRadius = 0.125) {
        // Internal gradient definition (always linear, vertical)
        const gradientStops = [
            { position: 0, color: "#c7c7c7" },  // Light gray
            { position: 1, color: "#FFFFFF" }   // White
        ];

        // Calculate actual corner radius
        const radius = cornerRadius < 1 ? height * cornerRadius : cornerRadius;

        // Create canvas
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');

        // Create linear gradient (vertical)
        const gradient = ctx.createLinearGradient(0, 0, 0, height);

        // Apply tint to each stop color
        gradientStops.forEach(stop => {
            const tintedColor = tintColor ? ColorUtils.tintColor(stop.color, tintColor) : stop.color;
            gradient.addColorStop(stop.position, tintedColor);
        });

        // Draw rounded rectangle with gradient fill
        ctx.fillStyle = gradient;
        ctx.beginPath();
        
        // Draw rounded rectangle
        const x = 0;
        const y = 0;
        const w = width;
        const h = height;
        
        ctx.moveTo(x + radius, y);
        ctx.lineTo(x + w - radius, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
        ctx.lineTo(x + w, y + h - radius);
        ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
        ctx.lineTo(x + radius, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
        ctx.lineTo(x, y + radius);
        ctx.quadraticCurveTo(x, y, x + radius, y);
        ctx.closePath();
        ctx.fill();

        // Convert canvas to Phaser texture
        // Round radius to avoid floating point precision issues in texture key
        const roundedRadius = Math.round(radius * 100) / 100;
        const textureKey = `button_gradient_${Math.round(width)}_${Math.round(height)}_${tintColor.replace('#', '')}_${roundedRadius}`;
        
        // Check if texture already exists
        if (!scene.textures.exists(textureKey)) {
            scene.textures.addCanvas(textureKey, canvas);
        }

        // Create sprite from texture
        const sprite = scene.add.sprite(0, 0, textureKey);
        sprite.setOrigin(0.5, 0.5);
        
        return sprite;
    }

    /**
     * Create a button container with standardized structure
     * @param {Phaser.Scene} scene - Phaser scene instance
     * @param {Object} config - Button configuration
     * @param {string} config.label - Button identifier/label
     * @param {"icon"|"text"} config.buttonType - Type of button
     * @param {number} [config.aspectRatio=1.0] - Button aspect ratio (width/height). 1.0 = square, 2.0 = 2x wide, etc.
     * @param {boolean} [config.useNineSlice=false] - Use 9-slice system (legacy). If false, uses programmatic gradient buttons
     * @param {number} [config.startScale=1.0] - Initial scale multiplier for the button container (9-slice only, e.g., 0.8 = 80% of base size)
     * @param {number} [config.heightPercent] - Button height as percentage of screen height (programmatic only, defaults to DEFAULT_HEIGHT_PERCENT = 0.1 = 10%)
     * @param {number} [config.cornerRadius] - Corner radius (programmatic only: multiplier 0-1 or absolute >1, defaults to DEFAULT_CORNER_RADIUS = 0.3 = 30% of height)
     * @param {Object} [config.position] - Position {x, y} in parent (defaults to ButtonFactory.DEFAULT_POSITION = {x: 0, y: 0})
     * @param {Object} [config.origin] - Origin point {x, y} for positioning (defaults to ButtonFactory.DEFAULT_ORIGIN = {x: 0.5, y: 0.5} for center). e.g., {x: 0.5, y: 1.0} for bottom-center
     * @param {Object} [config.hitArea] - Custom hitArea override
     * @param {boolean} [config.themeSupport=true] - Whether to add theme color support (9-slice only)
     * @param {string} [config.icon] - Icon texture key (for icon buttons)
     * @param {number} [config.iconScale] - Icon scale factor (relative to button size, defaults to ButtonFactory.DEFAULT_ICON_SCALE = 0.8)
     * @param {string} [config.iconLabel] - Icon label for CLASS scope access
     * @param {string} [config.text] - Text content (for text buttons)
     * @param {number} [config.textScale] - Text scale factor (relative to button height, defaults to ButtonFactory.DEFAULT_TEXT_SCALE = 0.5, e.g., 0.4 = 40% of button height)
     * @param {Object} [config.textStyle] - Text style options
     * @param {string} [config.secondaryText] - Optional secondary text
     * @param {Object} [config.secondaryTextStyle] - Secondary text style options
     * @returns {Object} Object with {container, background|nineslice, content, label} references (background for programmatic, nineslice for 9-slice)
     */
    static createButton(scene, config) {
        if (!scene) {
            console.error('ButtonFactory: Scene is required');
            return null;
        }

        const {
            label,
            buttonType,
            aspectRatio = 1.0,
            useNineSlice = false,
            startScale = 1.0,
            heightPercent = GameConfig.ui.DEFAULT_HEIGHT_PERCENT,
            cornerRadius = GameConfig.ui.DEFAULT_CORNER_RADIUS,
            position = { ...ButtonFactory.DEFAULT_POSITION },
            origin = { ...ButtonFactory.DEFAULT_ORIGIN },
            hitArea,
            themeSupport = true,
            icon,
            iconScale = ButtonFactory.DEFAULT_ICON_SCALE,
            iconLabel,
            text,
            textScale = ButtonFactory.DEFAULT_TEXT_SCALE,
            textStyle,
            secondaryText,
            secondaryTextStyle
        } = config;

        if (!label) {
            console.error('ButtonFactory: label is required');
            return null;
        }

        if (buttonType !== 'icon' && buttonType !== 'text') {
            console.error('ButtonFactory: buttonType must be "icon" or "text"');
            return null;
        }

        // Validate required fields for each button type
        if (buttonType === 'icon' && !icon) {
            console.error('ButtonFactory: icon is required for icon button type');
            return null;
        }

        if (buttonType === 'text' && !text) {
            console.error('ButtonFactory: text is required for text button type');
            return null;
        }

        // Branch based on button creation method
        if (useNineSlice) {
            return ButtonFactory._createNineSliceButton(scene, config);
        } else {
            return ButtonFactory._createProgrammaticButton(scene, config);
        }
    }

    /**
     * Create a 9-slice button (legacy method)
     * @private
     */
    static _createNineSliceButton(scene, config) {
        const {
            label,
            buttonType,
            aspectRatio = 1.0,
            startScale = 1.0,
            position = { x: 0, y: 0 },
            origin = { ...ButtonFactory.DEFAULT_ORIGIN },
            hitArea,
            themeSupport = true,
            icon,
            iconScale = ButtonFactory.DEFAULT_ICON_SCALE,
            iconLabel,
            text,
            textScale = ButtonFactory.DEFAULT_TEXT_SCALE,
            textStyle,
            secondaryText,
            secondaryTextStyle
        } = config;

        // Calculate button dimensions using aspectRatio
        // Base height: 150 (from square preset)
        const baseHeight = 150;
        const calculatedWidth = baseHeight * aspectRatio;
        
        // Calculate edge sizes based on aspectRatio
        // For aspectRatio = 1.0: leftWidth: 40, rightWidth: 42, topHeight: 35, bottomHeight: 35
        // For aspectRatio = 2.0: leftWidth: 53, rightWidth: 51, topHeight: 40, bottomHeight: 40
        // Interpolate for other values
        let leftWidth, rightWidth, topHeight, bottomHeight;
        if (aspectRatio === 1.0) {
            // Square preset values
            leftWidth = 40;
            rightWidth = 42;
            topHeight = 35;
            bottomHeight = 35;
        } else if (aspectRatio === 2.0) {
            // Rect preset values
            leftWidth = 53;
            rightWidth = 51;
            topHeight = 40;
            bottomHeight = 40;
        } else {
            // Interpolate between square and rect values
            // Linear interpolation: value = squareValue + (rectValue - squareValue) * (aspectRatio - 1.0)
            const t = (aspectRatio - 1.0) / (2.0 - 1.0); // Normalize between 1.0 and 2.0
            leftWidth = Math.round(40 + (53 - 40) * t);
            rightWidth = Math.round(42 + (51 - 42) * t);
            topHeight = Math.round(35 + (40 - 35) * t);
            bottomHeight = topHeight;
        }
        
        // Calculate hit areas (90% of button size, centered)
        const hitAreaWidth = calculatedWidth * 0.9;
        const hitAreaHeight = baseHeight * 0.9;
        const defaultContainerHitArea = {
            x: -hitAreaWidth / 2,
            y: -hitAreaHeight / 2,
            width: hitAreaWidth,
            height: hitAreaHeight
        };
        
        const preset = {
            containerHitArea: defaultContainerHitArea,
            nineslice: {
                width: calculatedWidth,
                height: baseHeight,
                leftWidth: leftWidth,
                rightWidth: rightWidth,
                topHeight: topHeight,
                bottomHeight: bottomHeight
            },
            ninesliceHitArea: {
                x: 0,
                y: 0,
                width: hitAreaWidth,
                height: hitAreaHeight
            }
        };

        // Get button dimensions for origin calculation
        const baseButtonWidth = preset.nineslice.width;
        const baseButtonHeight = preset.nineslice.height;
        // Account for startScale since the button will be scaled
        const buttonWidth = baseButtonWidth * startScale;
        const buttonHeight = baseButtonHeight * startScale;
        
        // Calculate origin offset
        // Since container position currently represents center (0.5, 0.5), we adjust based on desired origin
        // To move from center (0.5) to desired origin, we calculate: (currentOrigin - desiredOrigin) * dimension
        // For bottom-center (0.5, 1.0): offsetY = (0.5 - 1.0) * height = -0.5 * height (move up)
        // This moves the container up so its bottom-center aligns with the position
        const offsetX = (0.5 - origin.x) * buttonWidth;
        const offsetY = (0.5 - origin.y) * buttonHeight;
        
        // Debug logging
        console.log('[ButtonFactory] Origin calculation:', {
            label,
            origin: { x: origin.x, y: origin.y },
            baseDimensions: { width: baseButtonWidth, height: baseButtonHeight },
            startScale,
            scaledDimensions: { width: buttonWidth, height: buttonHeight },
            offset: { x: offsetX, y: offsetY },
            originalPosition: position,
            finalPosition: { x: position.x + offsetX, y: position.y + offsetY }
        });
        
        // Create container with origin-adjusted position
        const container = scene.add.container(position.x + offsetX, position.y + offsetY);
        container.label = label; // Set label for finding buttons later
        
        const containerHitArea = hitArea || preset.containerHitArea;
        container.setInteractive(
            new Phaser.Geom.Rectangle(containerHitArea.x, containerHitArea.y, containerHitArea.width, containerHitArea.height),
            Phaser.Geom.Rectangle.Contains
        );

        // Create NineSlice background
        const ninesliceConfig = preset.nineslice;
        const ninesliceHitArea = preset.ninesliceHitArea;
        const nineslice = scene.add.nineslice(
            0, 0,
            "Btn_Main",
            undefined,
            ninesliceConfig.width,
            ninesliceConfig.height,
            ninesliceConfig.leftWidth,
            ninesliceConfig.rightWidth,
            ninesliceConfig.topHeight,
            ninesliceConfig.bottomHeight
        );
        nineslice.setInteractive(
            new Phaser.Geom.Rectangle(ninesliceHitArea.x, ninesliceHitArea.y, ninesliceHitArea.width, ninesliceHitArea.height),
            Phaser.Geom.Rectangle.Contains
        );
        // Set label for finding nineslice later (pattern: soundButton -> soundBtn_Main, infoButton -> infoBtn_Main)
        const ninesliceLabel = label.replace('Button', 'Btn') + '_Main';
        nineslice.label = ninesliceLabel;
        container.add(nineslice);

        // Add theme support if enabled
        let content = null;
        if (themeSupport) {
            // Create OnAwake → OnEvent → setThemeColor chain
            // Pattern: OnAwake(parent=nineslice) → OnEvent(parent=OnAwake) → setThemeColor(parent=OnEvent)
            const onAwake = new OnAwake(nineslice);
            const onEvent = new OnEvent(onAwake);
            onEvent.eventName = "onGameInitalized";
            onEvent.eventEmitter = "scene.events";
            new setThemeColor(onEvent);
            
            // Manually awaken the script node chain since buttons are created after scene-awake
            // OnAwake.awake() calls executeChildren() which calls execute() on children
            // But OnEvent needs awake() to be called to set up the event listener
            try {
                // Call awake() on OnEvent to set up the listener for "onGameInitalized"
                onEvent.awake();
                console.log('[ButtonFactory] Manually awakened OnEvent script node for button:', label);
            } catch (e) {
                console.warn('[ButtonFactory] Failed to manually awaken OnEvent script node:', e);
            }
        }

        // Determine if button is "large" based on aspectRatio (for text sizing)
        // Consider large if aspectRatio >= 2.0 (equivalent to old 'rect' preset)
        const isLarge = aspectRatio >= 2.0;

        // Create content based on button type
        if (buttonType === 'icon') {
            const iconImage = scene.add.image(0, 0, icon);
            
            // Calculate icon scale relative to button dimensions
            // iconScale is now a multiplier of the button size (e.g., 1.0 = 100% of button, 0.75 = 75% of button)
            let calculatedScale = 0.75; // Default fallback
            
            if (typeof iconScale === 'number' && iconScale > 0) {
                // Get button dimensions from preset
                const buttonWidth = preset.nineslice.width;
                const buttonHeight = preset.nineslice.height;
                
                // Get icon texture dimensions
                if (scene.textures.exists(icon)) {
                    const iconTexture = scene.textures.get(icon);
                    const iconWidth = iconTexture.source[0].width || iconTexture.width || 128;
                    const iconHeight = iconTexture.source[0].height || iconTexture.height || 128;
                    
                    // Calculate target size (button size * iconScale)
                    const targetWidth = buttonWidth * iconScale;
                    const targetHeight = buttonHeight * iconScale;
                    
                    // Calculate scale needed to fit icon within target size (maintain aspect ratio)
                    const scaleX = targetWidth / iconWidth;
                    const scaleY = targetHeight / iconHeight;
                    // Use smaller scale to ensure icon fits within button
                    calculatedScale = Math.min(scaleX, scaleY);
                } else {
                    // Texture not found, use fallback
                    console.warn(`[ButtonFactory] Icon texture '${icon}' not found, using default scale`);
                    calculatedScale = iconScale;
                }
            }
            
            iconImage.scaleX = calculatedScale;
            iconImage.scaleY = calculatedScale;
            container.add(iconImage);
            content = iconImage;
            
            // Store reference on scene if iconLabel provided
            if (iconLabel) {
                scene[iconLabel] = iconImage;
            }
        } else if (buttonType === 'text') {
            // Get font from theme if available
            let themeFontFamily = "Lato-Bold";
            
            if (scene.themeData && scene.themeData.buttons && scene.themeData.buttons.fontFamily) {
                // Use fontFamily directly - no fontWeight mapping needed
                // For local fonts: use specific family name (e.g., "Lato-Bold", "Lato-Black")
                // For Google fonts: use base name (e.g., "Cinzel") - weight is determined by fonts.google[].weights array
                themeFontFamily = FontUtils.getSafeFontFamilySync(scene.themeData.buttons.fontFamily);
            }

            // Calculate fontSize based on textScale if provided, otherwise use default based on isLarge
            let fontSize;
            if (textScale !== undefined && typeof textScale === 'number' && textScale > 0) {
                // textScale is a multiplier of button height (e.g., 0.4 = 40% of button height)
                const calculatedFontSize = Math.round(baseHeight * textScale);
                fontSize = `${calculatedFontSize}px`;
            } else {
                // Fallback to default sizes based on aspectRatio
                fontSize = isLarge ? "60px" : "40px";
            }

            // Default text style with theme font
            const defaultTextStyle = {
                align: "center",
                color: "#ffffffff",
                fontFamily: themeFontFamily,
                fontSize: fontSize,
                fontStyle: "bold",
                stroke: "#000000ff",
                ...textStyle
            };

            const textObj = scene.add.text(0, 0, text, {});
            textObj.setOrigin(0.5, 0.5);
            textObj.setStyle(defaultTextStyle);
            container.add(textObj);
            content = textObj;

            // Add secondary text if provided
            if (secondaryText) {
                // Calculate secondary fontSize (typically 60% of primary text size)
                let secondaryFontSize;
                if (textScale !== undefined && typeof textScale === 'number' && textScale > 0) {
                    const calculatedSecondaryFontSize = Math.round(baseHeight * textScale * 0.6);
                    secondaryFontSize = `${calculatedSecondaryFontSize}px`;
                } else {
                    secondaryFontSize = isLarge ? "36px" : "28px";
                }

                const defaultSecondaryStyle = {
                    color: "#ffffffff",
                    fontFamily: themeFontFamily,
                    fontSize: secondaryFontSize,
                    stroke: "#000000ff",
                    ...secondaryTextStyle
                };

                const secondaryTextObj = scene.add.text(0, isLarge ? 30 : 20, secondaryText, {});
                secondaryTextObj.setOrigin(0.5, 0.5);
                secondaryTextObj.setStyle(defaultSecondaryStyle);
                container.add(secondaryTextObj);
                
                // Apply startScale to container if provided (after all content is added)
                if (startScale !== undefined && startScale !== 1.0) {
                    container.setScale(startScale, startScale);
                }
                
                // Return secondary text reference as well
                return {
                    container,
                    nineslice,
                    content,
                    secondaryContent: secondaryTextObj,
                    label
                };
            }
        }

        // Apply startScale to container if provided (after all content is added)
        if (startScale !== undefined && startScale !== 1.0) {
            container.setScale(startScale, startScale);
        }

        return {
            container,
            nineslice,
            content,
            label
        };
    }

    /**
     * Create a programmatic gradient button
     * @private
     */
    static _createProgrammaticButton(scene, config) {
        const {
            label,
            buttonType,
            aspectRatio = 1.0,
            heightPercent = GameConfig.ui.DEFAULT_HEIGHT_PERCENT,
            cornerRadius = GameConfig.ui.DEFAULT_CORNER_RADIUS,
            position = { ...ButtonFactory.DEFAULT_POSITION },
            origin = { ...ButtonFactory.DEFAULT_ORIGIN },
            hitArea,
            icon,
            iconScale = ButtonFactory.DEFAULT_ICON_SCALE,
            iconLabel,
            text,
            textScale = ButtonFactory.DEFAULT_TEXT_SCALE,
            textStyle,
            secondaryText,
            secondaryTextStyle
        } = config;

        // Calculate button dimensions from heightPercent
        const buttonHeight = getScreenHeight(scene) * heightPercent;
        const buttonWidth = buttonHeight * aspectRatio;

        // Calculate origin offset (no startScale for programmatic buttons)
        const offsetX = (0.5 - origin.x) * buttonWidth;
        const offsetY = (0.5 - origin.y) * buttonHeight;

        // Create container with origin-adjusted position
        const container = scene.add.container(position.x + offsetX, position.y + offsetY);
        container.label = label;

        // Calculate hit area (90% of button size, centered)
        const hitAreaWidth = buttonWidth * 0.9;
        const hitAreaHeight = buttonHeight * 0.9;
        const containerHitArea = hitArea || {
            x: -hitAreaWidth / 2,
            y: -hitAreaHeight / 2,
            width: hitAreaWidth,
            height: hitAreaHeight
        };
        container.setInteractive(
            new Phaser.Geom.Rectangle(containerHitArea.x, containerHitArea.y, containerHitArea.width, containerHitArea.height),
            Phaser.Geom.Rectangle.Contains
        );

        // Get tint color from theme
        let tintColor = "#5700b9"; // Default fallback
        if (scene.themeData && scene.themeData.buttons && scene.themeData.buttons.color) {
            tintColor = scene.themeData.buttons.color;
        }

        // Create gradient background
        const background = ButtonFactory._createGradientButtonBackground(scene, buttonWidth, buttonHeight, tintColor, cornerRadius);
        background.disableInteractive();
        container.add(background);

        // Determine if button is "large" based on aspectRatio (for text sizing)
        const isLarge = aspectRatio >= 2.0;

        // Create content based on button type
        let content = null;
        if (buttonType === 'icon') {
            const iconImage = scene.add.image(0, 0, icon);
            
            // Calculate icon scale relative to button dimensions
            let calculatedScale = 0.75; // Default fallback
            
            if (typeof iconScale === 'number' && iconScale > 0) {
                // Get icon texture dimensions
                if (scene.textures.exists(icon)) {
                    const iconTexture = scene.textures.get(icon);
                    const iconWidth = iconTexture.source[0].width || iconTexture.width || 128;
                    const iconHeight = iconTexture.source[0].height || iconTexture.height || 128;
                    
                    // Calculate target size (button size * iconScale)
                    const targetWidth = buttonWidth * iconScale;
                    const targetHeight = buttonHeight * iconScale;
                    
                    // Calculate scale needed to fit icon within target size (maintain aspect ratio)
                    const scaleX = targetWidth / iconWidth;
                    const scaleY = targetHeight / iconHeight;
                    // Use smaller scale to ensure icon fits within button
                    calculatedScale = Math.min(scaleX, scaleY);
                } else {
                    console.warn(`[ButtonFactory] Icon texture '${icon}' not found, using default scale`);
                    calculatedScale = iconScale;
                }
            }
            
            iconImage.scaleX = calculatedScale;
            iconImage.scaleY = calculatedScale;
            container.add(iconImage);
            content = iconImage;
            
            // Store reference on scene if iconLabel provided
            if (iconLabel) {
                scene[iconLabel] = iconImage;
            }
        } else if (buttonType === 'text') {
            // Get font from theme if available
            let themeFontFamily = "Lato-Bold";
            
            if (scene.themeData && scene.themeData.buttons && scene.themeData.buttons.fontFamily) {
                themeFontFamily = FontUtils.getSafeFontFamilySync(scene.themeData.buttons.fontFamily);
            }

            // Calculate fontSize based on textScale if provided
            let fontSize;
            if (textScale !== undefined && typeof textScale === 'number' && textScale > 0) {
                const calculatedFontSize = Math.round(buttonHeight * textScale);
                fontSize = `${calculatedFontSize}px`;
            } else {
                fontSize = isLarge ? "60px" : "40px";
            }

            // Default text style with theme font
            const defaultTextStyle = {
                align: "center",
                color: "#ffffffff",
                fontFamily: themeFontFamily,
                fontSize: fontSize,
                fontStyle: "bold",
                stroke: "#000000ff",
                ...textStyle
            };

            const textObj = scene.add.text(0, 0, text, {});
            textObj.setOrigin(0.5, 0.5);
            textObj.setStyle(defaultTextStyle);
            container.add(textObj);
            content = textObj;

            // Apply contentColor if available
            if (scene.themeData && scene.themeData.buttons && scene.themeData.buttons.contentColor) {
                const contentColorHex = scene.themeData.buttons.contentColor.replace("#", "").substring(0, 6);
                const contentColorTint = parseInt(contentColorHex, 16);
                textObj.setTint(contentColorTint);
            }

            // Add secondary text if provided
            if (secondaryText) {
                let secondaryFontSize;
                if (textScale !== undefined && typeof textScale === 'number' && textScale > 0) {
                    const calculatedSecondaryFontSize = Math.round(buttonHeight * textScale * 0.6);
                    secondaryFontSize = `${calculatedSecondaryFontSize}px`;
                } else {
                    secondaryFontSize = isLarge ? "36px" : "28px";
                }

                const defaultSecondaryStyle = {
                    color: "#ffffffff",
                    fontFamily: themeFontFamily,
                    fontSize: secondaryFontSize,
                    stroke: "#000000ff",
                    ...secondaryTextStyle
                };

                const secondaryTextObj = scene.add.text(0, isLarge ? 30 : 20, secondaryText, {});
                secondaryTextObj.setOrigin(0.5, 0.5);
                secondaryTextObj.setStyle(defaultSecondaryStyle);
                container.add(secondaryTextObj);
                
                // Apply contentColor to secondary text if available
                if (scene.themeData && scene.themeData.buttons && scene.themeData.buttons.contentColor) {
                    const contentColorHex = scene.themeData.buttons.contentColor.replace("#", "").substring(0, 6);
                    const contentColorTint = parseInt(contentColorHex, 16);
                    secondaryTextObj.setTint(contentColorTint);
                }
                
                return {
                    container,
                    background,
                    content,
                    secondaryContent: secondaryTextObj,
                    label
                };
            }
        }

        return {
            container,
            background,
            content,
            label
        };
    }

    /**
     * Find a button in a parent container by label
     * @param {Phaser.GameObjects.Container} parentContainer - Parent container to search
     * @param {string} label - Button label to find
     * @returns {Phaser.GameObjects.Container|null} Button container or null if not found
     */
    static findButtonInContainer(parentContainer, label) {
        if (!parentContainer || !parentContainer.list) {
            return null;
        }
        return parentContainer.list.find(child => child.label === label && child.type === 'Container') || null;
    }

    /**
     * Generate scene file JSON definition for a button
     * This can be used to manually add button definitions to scene files
     * @param {Object} config - Button configuration (same as createButton)
     * @param {string} [buttonId] - Optional UUID for button (generated if not provided)
     * @param {string} [ninesliceId] - Optional UUID for nineslice (generated if not provided)
     * @param {string} [contentId] - Optional UUID for content (generated if not provided)
     * @param {string} [onAwakeId] - Optional UUID for OnAwake script node (generated if not provided)
     * @param {string} [onEventId] - Optional UUID for OnEvent script node (generated if not provided)
     * @param {string} [setThemeColorId] - Optional UUID for setThemeColor script node (generated if not provided)
     * @returns {Object} Scene file JSON definition
     */
    static createSceneDefinition(config, buttonId, ninesliceId, contentId, onAwakeId, onEventId, setThemeColorId) {
        // Generate UUIDs if not provided
        const generateUUID = () => {
            return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
                const r = Math.random() * 16 | 0;
                const v = c === 'x' ? r : (r & 0x3 | 0x8);
                return v.toString(16);
            });
        };

        const {
            label,
            buttonType,
            aspectRatio = 1.0,
            position = { x: 0, y: 0 },
            hitArea,
            themeSupport = true,
            icon,
            iconScale = 0.8,
            iconLabel,
            text,
            textStyle
        } = config;

        // Calculate preset using same logic as createButton
        const baseHeight = 150;
        const calculatedWidth = baseHeight * aspectRatio;
        let leftWidth, rightWidth, topHeight, bottomHeight;
        if (aspectRatio === 1.0) {
            leftWidth = 40;
            rightWidth = 42;
            topHeight = 35;
            bottomHeight = 35;
        } else if (aspectRatio === 2.0) {
            leftWidth = 53;
            rightWidth = 51;
            topHeight = 40;
            bottomHeight = 40;
        } else {
            const t = (aspectRatio - 1.0) / (2.0 - 1.0);
            leftWidth = Math.round(40 + (53 - 40) * t);
            rightWidth = Math.round(42 + (51 - 42) * t);
            topHeight = Math.round(35 + (40 - 35) * t);
            bottomHeight = topHeight;
        }
        const hitAreaWidth = calculatedWidth * 0.9;
        const hitAreaHeight = baseHeight * 0.9;
        const containerHitArea = hitArea || {
            x: -hitAreaWidth / 2,
            y: -hitAreaHeight / 2,
            width: hitAreaWidth,
            height: hitAreaHeight
        };
        
        const preset = {
            containerHitArea: containerHitArea,
            nineslice: {
                width: calculatedWidth,
                height: baseHeight,
                leftWidth: leftWidth,
                rightWidth: rightWidth,
                topHeight: topHeight,
                bottomHeight: bottomHeight
            },
            ninesliceHitArea: {
                x: 0,
                y: 0,
                width: hitAreaWidth,
                height: hitAreaHeight
            }
        };

        const definition = {
            type: "Container",
            id: buttonId || generateUUID(),
            label: label,
            "hitArea.shape": "RECTANGLE",
            "hitArea.x": containerHitArea.x,
            "hitArea.y": containerHitArea.y,
            "hitArea.width": containerHitArea.width,
            "hitArea.height": containerHitArea.height,
            x: position.x,
            y: position.y,
            list: []
        };

        // Add NineSlice background
        const ninesliceConfig = preset.nineslice;
        const ninesliceHitArea = preset.ninesliceHitArea;
        const ninesliceDef = {
            type: "NineSlice",
            id: ninesliceId || generateUUID(),
            label: `${label}_Main`,
            "hitArea.shape": "RECTANGLE",
            "hitArea.width": ninesliceHitArea.width,
            "hitArea.height": ninesliceHitArea.height,
            texture: {
                key: "Btn_Main"
            },
            leftWidth: ninesliceConfig.leftWidth,
            rightWidth: ninesliceConfig.rightWidth,
            topHeight: ninesliceConfig.topHeight,
            bottomHeight: ninesliceConfig.bottomHeight,
            width: ninesliceConfig.width,
            height: ninesliceConfig.height,
            list: []
        };

        // Add theme support script nodes if enabled
        if (themeSupport) {
            const setThemeColorDef = {
                prefabId: ButtonFactory.SET_THEME_COLOR_PREFAB_ID,
                id: setThemeColorId || generateUUID(),
                label: "setThemeColor"
            };

            // Scene file structure: OnAwake prefab with OnEvent properties, containing setThemeColor
            // Note: Phaser Editor uses OnAwake prefab ID but with OnEvent configuration
            const onEventDef = {
                prefabId: ButtonFactory.ON_AWAKE_PREFAB_ID,
                id: onEventId || generateUUID(),
                label: `onEvent_${label}`,
                unlock: ["eventName", "eventEmitter"],
                eventName: "onGameInitalized",
                eventEmitter: "scene.events",
                list: [setThemeColorDef]
            };

            ninesliceDef.list.push(onEventDef);
        }

        definition.list.push(ninesliceDef);

        // Add content based on button type
        if (buttonType === 'icon' && icon) {
            const iconDef = {
                type: "Image",
                id: contentId || generateUUID(),
                texture: {
                    key: icon
                },
                scaleX: iconScale,
                scaleY: iconScale
            };
            if (iconLabel) {
                iconDef.label = iconLabel;
                iconDef.scope = "CLASS";
            }
            definition.list.push(iconDef);
        } else if (buttonType === 'text' && text) {
            const isLarge = aspectRatio >= 2.0;
            const defaultTextStyle = {
                align: "center",
                color: "#ffffffff",
                fontFamily: "Lato-Bold",
                fontSize: isLarge ? "60px" : "40px",
                fontStyle: "bold",
                stroke: "#000000ff",
                ...textStyle
            };

            const textDef = {
                type: "Text",
                id: contentId || generateUUID(),
                label: `${label}Text`,
                originX: 0.5,
                originY: 0.5,
                text: text,
                ...defaultTextStyle
            };
            definition.list.push(textDef);
        }

        return definition;
    }
}

