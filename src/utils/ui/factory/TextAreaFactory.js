/**
 * TextArea Factory
 * 
 * Creates reusable text areas with two text fields (title and value)
 * Styled by the theme system with dynamic width calculation
 * 
 * @example
 * const textArea = TextAreaFactory.createTextArea(scene, {
 *     titleText: 'Bet:',
 *     valueText: '5.00',
 *     heightPercent: 0.1,
 *     titleFontSizePercent: 0.2,
 *     valueFontSizePercent: 0.5,
 *     titleFieldPercentY: 0.2,  // 20% from top (or use TextAreaFactory.TITLE_FIELD_PERCENT_Y)
 *     valueFieldPercentY: 0.7,  // 70% from top (or use TextAreaFactory.VALUE_FIELD_PERCENT_Y)
 *     themeData: scene.themeData
 * });
 */

import FontUtils from '../../fonts/FontUtils.js';
import { GameConfig } from '../../game/GameConfig.js';
import { getScreenHeight } from '../../viewport/ViewportUtils.js';

export default class TextAreaFactory {
    // Vertical positioning constants (0 = top edge, 0.5 = center, 1 = bottom edge)
    static TITLE_FIELD_PERCENT_Y = 0.2;  // Title field vertical position (20% from top)
    static VALUE_FIELD_PERCENT_Y = 0.6;  // Value field vertical position (70% from top)
    /**
     * Create a text area with title and value fields
     * @param {Phaser.Scene} scene - Phaser scene instance
     * @param {Object} config - TextArea configuration
     * @param {string} config.titleText - Title text (e.g., 'Bet:')
     * @param {string} config.valueText - Value text (e.g., '5.00')
     * @param {number} [config.heightPercent] - Height as percentage of screen height (defaults to GameConfig.ui.DEFAULT_HEIGHT_PERCENT = 0.1 = 10%)
     * @param {number} [config.titleFontSizePercent=0.2] - Title font size as % of textArea height (default: 0.2 = 20%)
     * @param {number} [config.valueFontSizePercent=0.5] - Value font size as % of textArea height (default: 0.5 = 50%)
     * @param {number} [config.titleFieldPercentY] - Title field Y position (0 = top, 0.5 = center, 1 = bottom). Default: TextAreaFactory.TITLE_FIELD_PERCENT_Y
     * @param {number} [config.valueFieldPercentY] - Value field Y position (0 = top, 0.5 = center, 1 = bottom). Default: TextAreaFactory.VALUE_FIELD_PERCENT_Y
     * @returns {Object} Object with {container, titleField, valueField, width, height}
     */
    static createTextArea(scene, config) {
        if (!scene) {
            console.error('[TextAreaFactory] Scene is required');
            return null;
        }

        const {
            titleText = '',
            valueText = '',
            heightPercent = GameConfig.ui.DEFAULT_HEIGHT_PERCENT,
            titleFontSizePercent = 0.2,
            valueFontSizePercent = 0.5,
            titleFieldPercentY = TextAreaFactory.TITLE_FIELD_PERCENT_Y,
            valueFieldPercentY = TextAreaFactory.VALUE_FIELD_PERCENT_Y
        } = config;

        // Access themeData from scene (consistent with ButtonFactory)
        const themeData = scene.themeData;

        // Calculate textArea height
        const textAreaHeight = getScreenHeight(scene) * heightPercent;

        // Get theme styling for title and value (from scene.themeData, consistent with ButtonFactory)
        const titleTheme = themeData?.textAreas?.title || {};
        const valueTheme = themeData?.textAreas?.value || {};

        // Get font families with fallback
        const titleFontFamily = titleTheme.fontFamily 
            ? FontUtils.getSafeFontFamilySync(titleTheme.fontFamily)
            : 'Lato-Bold';
        const valueFontFamily = valueTheme.fontFamily 
            ? FontUtils.getSafeFontFamilySync(valueTheme.fontFamily)
            : 'Lato-Bold';

        // Get colors (convert hex to Phaser color format if needed)
        const titleColor = titleTheme.color || '#b2d5ff';
        const valueColor = valueTheme.color || '#ffffff';

        // Calculate font sizes based on textArea height
        const titleFontSize = Math.round(textAreaHeight * titleFontSizePercent);
        const valueFontSize = Math.round(textAreaHeight * valueFontSizePercent);

        // Create container for text area
        const container = scene.add.container(0, 0);
        container.label = 'textArea';

        // Create title field
        const titleField = scene.add.text(0, 0, titleText, {
            fontFamily: titleFontFamily,
            fontSize: `${titleFontSize}px`,
            color: titleColor,
            align: 'center'
        });
        titleField.setOrigin(0.5, 0.5);

        // Create value field
        const valueField = scene.add.text(0, 0, valueText, {
            fontFamily: valueFontFamily,
            fontSize: `${valueFontSize}px`,
            color: valueColor,
            align: 'center'
        });
        valueField.setOrigin(0.5, 0.5);

        // Position fields independently based on percentage (0 = top, 0.5 = center, 1 = bottom)
        // Formula: y = (percentY - 0.5) * textAreaHeight
        // Maps: 0 -> -textAreaHeight/2 (top), 0.5 -> 0 (center), 1 -> textAreaHeight/2 (bottom)
        titleField.y = (titleFieldPercentY - 0.5) * textAreaHeight;
        valueField.y = (valueFieldPercentY - 0.5) * textAreaHeight;

        // Add text fields to container
        container.add(titleField);
        container.add(valueField);

        // Calculate width based on longest text field
        // Add some padding (10% of height on each side)
        const padding = textAreaHeight * 0.1;
        const titleWidth = titleField.width;
        const valueWidth = valueField.width;
        const maxTextWidth = Math.max(titleWidth, valueWidth);
        const textAreaWidth = maxTextWidth + (padding * 2);

        // Set container dimensions for reference
        container.width = textAreaWidth;
        container.height = textAreaHeight;

        return {
            container,
            titleField,
            valueField,
            width: textAreaWidth,
            height: textAreaHeight
        };
    }
}

