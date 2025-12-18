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
 *     verticalPositionPercent: 0.0,
 *     themeData: scene.themeData
 * });
 */

import FontUtils from '../media/FontUtils.js';

export default class TextAreaFactory {
    /**
     * Create a text area with title and value fields
     * @param {Phaser.Scene} scene - Phaser scene instance
     * @param {Object} config - TextArea configuration
     * @param {string} config.titleText - Title text (e.g., 'Bet:')
     * @param {string} config.valueText - Value text (e.g., '5.00')
     * @param {number} config.heightPercent - Height as percentage of screen height (e.g., 0.1 = 10%)
     * @param {number} [config.titleFontSizePercent=0.2] - Title font size as % of textArea height (default: 0.2 = 20%)
     * @param {number} [config.valueFontSizePercent=0.5] - Value font size as % of textArea height (default: 0.5 = 50%)
     * @param {number} [config.verticalPositionPercent=0.0] - Vertical offset as % of textArea height (default: 0.0 = centered)
     * @param {Object} config.themeData - Theme data object for styling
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
            heightPercent,
            titleFontSizePercent = 0.2,
            valueFontSizePercent = 0.5,
            verticalPositionPercent = 0.0,
            themeData
        } = config;

        if (heightPercent === undefined) {
            console.error('[TextAreaFactory] heightPercent is required');
            return null;
        }

        // Calculate textArea height
        const textAreaHeight = scene.scale.height * heightPercent;

        // Get theme styling for title and value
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

        // Calculate spacing between title and value
        // Position title above center, value below center
        const spacing = textAreaHeight * 0.15; // 15% of height between fields
        titleField.y = -spacing / 2 + (textAreaHeight * verticalPositionPercent);
        valueField.y = spacing / 2 + (textAreaHeight * verticalPositionPercent);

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

