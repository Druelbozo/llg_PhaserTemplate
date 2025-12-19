/**
 * Widget Factory Service
 * Creates widgets with fill layers, text areas, buttons, and stroke layers
 * Styled by the theme system with auto-sizing width
 * 
 * @example
 * const widget = WidgetFactory.createWidget(scene, {
 *     textArea: {
 *         titleText: 'Bet:',
 *         valueText: '5.00',
 *         titleFontSizePercent: 0.2,
 *         valueFontSizePercent: 0.5
 *     },
 *     buttons: {
 *         left: { text: '-', onClick: () => {} },
 *         right: { text: '+', onClick: () => {} }
 *     },
 *     paddingPercent: 0.1,
 *     cornerRadius: 0.3,
 *     heightPercent: 0.1,
 *     themeData: scene.themeData
 * });
 */

import TextAreaFactory from '../../utils/ui/TextAreaFactory.js';
import ButtonFactory from '../../utils/ui/ButtonFactory.js';
import { GameConfig } from '../../utils/game/GameConfig.js';

export default class WidgetFactory {
    // Default configuration constants (can be overridden in createWidget config)
    static DEFAULT_PADDING_PERCENT = 0.1;  // Default padding as 10% of widget height

    constructor(scene, cornerRadius = GameConfig.ui.DEFAULT_CORNER_RADIUS) {
        this.scene = scene;
        this.cornerRadius = cornerRadius;
    }

    /**
     * Create a widget with fill layer, textArea, buttons, and stroke layer
     * @param {Object} config - Widget configuration
     * @param {Object} config.textArea - TextArea configuration
     * @param {string} config.textArea.titleText - Title text
     * @param {string} config.textArea.valueText - Value text
     * @param {number} [config.textArea.titleFontSizePercent=0.2] - Title font size as % of textArea height
     * @param {number} [config.textArea.valueFontSizePercent=0.5] - Value font size as % of textArea height
     * @param {Object} [config.buttons] - Button configuration
     * @param {Object} [config.buttons.left] - Left button config {text, onClick}
     * @param {Object} [config.buttons.right] - Right button config {text, onClick}
     * @param {number} [config.paddingPercent] - Padding as % of widget height (defaults to WidgetFactory.DEFAULT_PADDING_PERCENT = 0.1 = 10%)
     * @param {number} [config.cornerRadius] - Corner radius for all layers (defaults to DEFAULT_CORNER_RADIUS = 0.3)
     * @param {number} [config.heightPercent] - Height as % of screen height (defaults to DEFAULT_HEIGHT_PERCENT = 0.1)
     * @returns {Object} Object with {widget, bgFill, bgStroke, textArea, leftButton, rightButton, width, height}
     */
    createWidget(config) {
        if (!this.scene) {
            console.error('[WidgetFactory] Scene is required');
            return null;
        }

        const {
            textArea: textAreaConfig,
            buttons: buttonsConfig,
            paddingPercent = WidgetFactory.DEFAULT_PADDING_PERCENT,
            cornerRadius = this.cornerRadius || GameConfig.ui.DEFAULT_CORNER_RADIUS,
            heightPercent = GameConfig.ui.DEFAULT_HEIGHT_PERCENT
        } = config;

        // Access themeData from scene (consistent with ButtonFactory and TextAreaFactory)
        const themeData = this.scene.themeData;

        if (!textAreaConfig) {
            console.error('[WidgetFactory] textArea configuration is required');
            return null;
        }

        // Calculate widget height
        const widgetHeight = this.scene.scale.height * heightPercent;

        // Create widget container
        // Note: Containers don't have setOrigin, but we'll draw graphics centered
        const widget = this.scene.add.container(0, 0);
        widget.label = 'widget';
        widget.setVisible(false); // Hide until positioned

        // Create textArea first (needed for width calculation)
        // TextAreaFactory accesses themeData from scene directly (consistent with ButtonFactory)
        const textArea = TextAreaFactory.createTextArea(this.scene, {
            ...textAreaConfig,
            heightPercent: heightPercent
        });

        if (!textArea) {
            console.error('[WidgetFactory] Failed to create textArea');
            return null;
        }

        // Create buttons if configured
        let leftButton = null;
        let rightButton = null;
        let leftButtonWidth = 0;
        let rightButtonWidth = 0;

        if (buttonsConfig) {
            // Create left button
            if (buttonsConfig.left) {
                const leftButtonResult = ButtonFactory.createButton(this.scene, {
                    label: 'widget_leftButton',
                    buttonType: 'text',
                    text: buttonsConfig.left.text,
                    aspectRatio: 1.0, // Square buttons
                    heightPercent: heightPercent,
                    cornerRadius: cornerRadius,
                    position: { x: 0, y: 0 },
                    origin: { x: 0.5, y: 0.5 }
                    // ButtonFactory accesses themeData from scene automatically
                });

                if (leftButtonResult && leftButtonResult.container) {
                    leftButton = leftButtonResult;
                    // Get button width from background (programmatic) or nineslice
                    const bg = leftButtonResult.background || leftButtonResult.nineslice;
                    if (bg) {
                        leftButtonWidth = bg.width || widgetHeight; // Square button, width = height
                    }
                }
            }

            // Create right button
            if (buttonsConfig.right) {
                const rightButtonResult = ButtonFactory.createButton(this.scene, {
                    label: 'widget_rightButton',
                    buttonType: 'text',
                    text: buttonsConfig.right.text,
                    aspectRatio: 1.0, // Square buttons
                    heightPercent: heightPercent,
                    cornerRadius: cornerRadius,
                    position: { x: 0, y: 0 },
                    origin: { x: 0.5, y: 0.5 }
                    // ButtonFactory accesses themeData from scene automatically
                });

                if (rightButtonResult && rightButtonResult.container) {
                    rightButton = rightButtonResult;
                    // Get button width from background (programmatic) or nineslice
                    const bg = rightButtonResult.background || rightButtonResult.nineslice;
                    if (bg) {
                        rightButtonWidth = bg.width || widgetHeight; // Square button, width = height
                    }
                }
            }
        }

        // Calculate padding (as percentage of widget height)
        const padding = widgetHeight * paddingPercent;

        // Calculate widget width: button + padding + textArea + padding + button
        const widgetWidth = leftButtonWidth + padding + textArea.width + padding + rightButtonWidth;

        // Calculate actual corner radius (multiplier or absolute)
        const radius = cornerRadius < 1 ? widgetHeight * cornerRadius : cornerRadius;

        // Get theme styling for fill layer
        const fillTheme = themeData?.widgets?.fill || {};
        const fillColorHex = fillTheme.color || '#000000';
        const fillAlpha = fillTheme.alpha !== undefined ? fillTheme.alpha : 1.0;
        
        // Convert hex color to Phaser color integer
        const fillColor = Phaser.Display.Color.HexStringToColor(fillColorHex).color;

        // Create fill layer (base) - just fill, no stroke
        // Draw centered: container's x=0 represents center, so draw from -widgetWidth/2
        const bgFill = this.scene.add.graphics();
        bgFill.fillStyle(fillColor, fillAlpha);
        bgFill.fillRoundedRect(-widgetWidth / 2, -widgetHeight / 2, widgetWidth, widgetHeight, radius);
        bgFill.setDepth(0); // Base layer

        // Get theme styling for stroke layer
        const strokeTheme = themeData?.widgets?.stroke || {};
        const strokeColorHex = strokeTheme.color || '#a30c9a';
        const strokeAlpha = strokeTheme.alpha !== undefined ? strokeTheme.alpha : 0.8;
        const strokeWidth = strokeTheme.width !== undefined ? strokeTheme.width : 4;
        
        // Convert hex color to Phaser color integer
        const strokeColor = Phaser.Display.Color.HexStringToColor(strokeColorHex).color;

        // Create stroke layer (top) - just stroke, no fill
        // Draw centered: container's x=0 represents center, so draw from -widgetWidth/2
        const bgStroke = this.scene.add.graphics();
        bgStroke.lineStyle(strokeWidth, strokeColor, strokeAlpha);
        bgStroke.strokeRoundedRect(-widgetWidth / 2, -widgetHeight / 2, widgetWidth, widgetHeight, radius);
        bgStroke.setDepth(20); // Top layer

        // Position elements within widget
        // With origin (0.5, 0.5), widget extends from -widgetWidth/2 to +widgetWidth/2
        // Position left button (if exists) at left edge
        if (leftButton && leftButton.container) {
            leftButton.container.x = -widgetWidth / 2 + (leftButtonWidth / 2);
            leftButton.container.y = 0; // Vertically centered
        }

        // Position textArea (centered horizontally in remaining space between buttons)
        // TextArea x position: from left edge, go past left button and padding
        textArea.container.x = -widgetWidth / 2 + leftButtonWidth + padding + (textArea.width / 2);
        textArea.container.y = 0; // Vertically centered

        // Position right button (if exists) at right edge
        if (rightButton && rightButton.container) {
            rightButton.container.x = widgetWidth / 2 - (rightButtonWidth / 2);
            rightButton.container.y = 0; // Vertically centered
        }

        // Add all elements to widget container in correct order
        widget.addAt(bgFill, 0); // Fill layer at base

        if (leftButton && leftButton.container) {
            widget.add(leftButton.container);
        }

        widget.add(textArea.container);

        if (rightButton && rightButton.container) {
            widget.add(rightButton.container);
        }

        widget.add(bgStroke); // Stroke layer on top of all content

        return {
            widget,
            bgFill,
            bgStroke,
            textArea,
            leftButton,
            rightButton,
            width: widgetWidth,
            height: widgetHeight
        };
    }
}

