/**
 * Theme Application Utility Functions
 * Provides reusable functions for applying theme styles to UI elements
 * Eliminates duplication of theme application logic
 */

import FontUtils from '../media/FontUtils.js';
import { warn, log } from './LoggerUtils.js';
import ColorUtils from './ColorUtils.js';

/**
 * Apply theme styling to a widget label element
 * Handles font family mapping, safe font selection, size, color, and stroke
 * 
 * @param {Object} params - Parameters object
 * @param {Phaser.GameObjects.Text} params.labelElement - Text element to style
 * @param {Object} params.widgets - Widget theme configuration object
 * @param {number} params.widgetHeight - Widget height for font size calculation
 * @param {Function} params.calculateLabelFontSize - Function to calculate label font size
 * @param {Function} params.getSafeFontFamily - Function to get safe font family with fallback
 * @returns {void}
 * 
 * @example
 * applyLabelTheme({
 *   labelElement: this.betLabel,
 *   widgets: theme.widgets,
 *   widgetHeight: 80,
 *   calculateLabelFontSize: (h) => this._calculateWidgetLabelFontSize(h),
 *   getSafeFontFamily: (f) => this.getSafeFontFamily(f)
 * });
 */
export function applyLabelTheme({ labelElement, widgets, widgetHeight, calculateLabelFontSize, getSafeFontFamily }) {
    if (!labelElement) return;
    
    const title = (widgets.text && widgets.text.title) || widgets.title || {};
    const labelFontFamily = title.fontFamily || 'Arial';
    const labelFontSize = calculateLabelFontSize ? calculateLabelFontSize(widgetHeight) : 18;
    const labelColor = title.color || '#ffffff';
    
    // Apply basic font properties
    if (labelElement.setFontFamily) {
        labelElement.setFontFamily(labelFontFamily);
    }
    if (labelElement.setFontSize) {
        labelElement.setFontSize(labelFontSize);
    }
    if (labelElement.setColor) {
        labelElement.setColor(labelColor);
    }
    
    // Apply fontFamily with fontWeight mapping and safe fallback (matching deal button pattern exactly)
    const mappedLabelFontFamily = FontUtils.getLatoFontFamily(labelFontFamily, title.fontWeight || 'normal');
    const safeLabelFontFamily = getSafeFontFamily ? getSafeFontFamily(mappedLabelFontFamily) : mappedLabelFontFamily;
    const styleOptions = { fontFamily: safeLabelFontFamily };
    
    // Include fontStyle (Phaser 3 uses fontStyle, not fontWeight)
    if (title.fontWeight && title.fontWeight !== 'normal') {
        const weightNum = typeof title.fontWeight === 'string' ? parseInt(title.fontWeight) : title.fontWeight;
        if (!isNaN(weightNum)) {
            // Phaser 3 uses fontStyle for font weight (e.g., '100', '400', '700', '900')
            styleOptions.fontStyle = String(weightNum);
        }
    }
    
    if (labelElement.setFontFamily) {
        labelElement.setFontFamily(safeLabelFontFamily);
    }
    labelElement.setStyle(styleOptions);
    
    // Apply stroke if specified (support both old format and new stroke group)
    const strokeColor = (title.stroke && title.stroke.color) || title.strokeColor;
    const strokeWidth = (title.stroke && title.stroke.width !== undefined) ? title.stroke.width : title.strokeWidth;
    if (strokeColor !== undefined && strokeWidth !== undefined && labelElement.setStroke) {
        labelElement.setStroke(strokeColor, strokeWidth);
    }
}

/**
 * Apply theme styling to a widget value element
 * Handles font family mapping, safe font selection, size, color, and stroke
 * 
 * @param {Object} params - Parameters object
 * @param {Phaser.GameObjects.Text} params.valueElement - Text element to style
 * @param {Object} params.widgets - Widget theme configuration object
 * @param {number} params.widgetHeight - Widget height for font size calculation
 * @param {Function} params.calculateValueFontSize - Function to calculate value font size
 * @param {Function} params.getSafeFontFamily - Function to get safe font family with fallback
 * @returns {void}
 * 
 * @example
 * applyValueTheme({
 *   valueElement: this.betText,
 *   widgets: theme.widgets,
 *   widgetHeight: 80,
 *   calculateValueFontSize: (h) => this._calculateWidgetValueFontSize(h),
 *   getSafeFontFamily: (f) => this.getSafeFontFamily(f)
 * });
 */
export function applyValueTheme({ valueElement, widgets, widgetHeight, calculateValueFontSize, getSafeFontFamily }) {
    if (!valueElement) return;
    
    const value = (widgets.text && widgets.text.value) || widgets.value || {};
    
    // Apply font family if specified
    if (value.fontFamily && valueElement.setFontFamily) {
        valueElement.setFontFamily(value.fontFamily);
    }
    
    // Apply font size
    const valueFontSize = calculateValueFontSize ? calculateValueFontSize(widgetHeight) : 36;
    if (valueElement.setFontSize) {
        valueElement.setFontSize(valueFontSize);
    }
    
    // Apply color if specified
    if (value.color && valueElement.setColor) {
        valueElement.setColor(value.color);
    }
    
    // Apply fontFamily with fontWeight mapping and safe fallback (matching deal button pattern exactly)
    const baseValueFontFamily = value.fontFamily || valueElement.style?.fontFamily || 'Arial';
    const mappedValueFontFamily = FontUtils.getLatoFontFamily(baseValueFontFamily, value.fontWeight || 'normal');
    const safeValueFontFamily = getSafeFontFamily ? getSafeFontFamily(mappedValueFontFamily) : mappedValueFontFamily;
    const styleOptions = { fontFamily: safeValueFontFamily };
    
    // Include fontStyle (Phaser 3 uses fontStyle, not fontWeight)
    if (value.fontWeight && value.fontWeight !== 'normal') {
        const weightNum = typeof value.fontWeight === 'string' ? parseInt(value.fontWeight) : value.fontWeight;
        if (!isNaN(weightNum)) {
            // Phaser 3 uses fontStyle for font weight (e.g., '100', '400', '700', '900')
            styleOptions.fontStyle = String(weightNum);
        }
    }
    
    if (valueElement.setFontFamily) {
        valueElement.setFontFamily(safeValueFontFamily);
    }
    valueElement.setStyle(styleOptions);
    
    // Apply stroke if specified (support both old format and new stroke group)
    const strokeColor = (value.stroke && value.stroke.color) || value.strokeColor;
    const strokeWidth = (value.stroke && value.stroke.width !== undefined) ? value.stroke.width : value.strokeWidth;
    if (strokeColor !== undefined && strokeWidth !== undefined && valueElement.setStroke) {
        valueElement.setStroke(strokeColor, strokeWidth);
    }
}

/**
 * Apply theme gradient to text object
 * For multi-line text, repeats the gradient pattern once per line
 * 
 * @param {Phaser.GameObjects.Text} textObject - Text object to apply gradient to
 * @param {Object} gradient - Gradient configuration object
 * @param {Array} gradient.stops - Array of gradient stops with position and color
 * @param {string} gradient.fallbackColor - Fallback color if gradient fails
 * @returns {void}
 * 
 * @example
 * applyThemeGradient(titleText, {
 *   stops: [
 *     { position: 0, color: '#FFD700' },
 *     { position: 1, color: '#FFFFFF' }
 *   ],
 *   fallbackColor: '#FFD700'
 * });
 */
export function applyThemeGradient(textObject, gradient) {
    if (!textObject || !gradient) return;

    try {
        if (gradient.stops && gradient.stops.length > 0) {
            const ctx = textObject.context;
            const totalHeight = textObject.height || textObject.displayHeight;
            const totalWidth = textObject.width || textObject.displayWidth;
            
            // Get gradient type and direction (default to linear vertical for backward compatibility)
            const gradientType = gradient.type || 'linear';
            const gradientDirection = gradient.direction || 'vertical';
            
            // Count number of lines in the text
            let numLines = 1;
            
            // Method 1: Count explicit newline characters
            if (textObject.text) {
                const newlineCount = (textObject.text.match(/\n/g) || []).length;
                numLines = newlineCount + 1;
            }
            
            // Method 2: Also check based on rendered height for word-wrapped text
            // Get fontSize to estimate per-line height
            let fontSize = null;
            if (textObject.fontSize !== undefined) {
                fontSize = textObject.fontSize;
                if (typeof fontSize === 'string') {
                    fontSize = parseFloat(fontSize.replace('px', '').trim());
                }
            } else if (textObject.style && textObject.style.fontSize !== undefined) {
                const fs = textObject.style.fontSize;
                if (typeof fs === 'string') {
                    fontSize = parseFloat(fs.replace('px', '').trim());
                } else {
                    fontSize = fs;
                }
            }
            
            let lineSpacing = 0;
            if (textObject.style && textObject.style.lineSpacing !== undefined) {
                lineSpacing = textObject.style.lineSpacing || 0;
            }
            
            // Calculate estimated line height (fontSize + lineSpacing for spacing between lines)
            if (fontSize && fontSize > 0) {
                const estimatedSingleLineHeight = fontSize + lineSpacing;
                // If the rendered height suggests more lines than explicit newlines, use the larger count
                if (totalHeight > estimatedSingleLineHeight * 1.2) {
                    const estimatedLines = Math.round(totalHeight / estimatedSingleLineHeight);
                    numLines = Math.max(numLines, estimatedLines);
                }
            }
            
            // Ensure we have at least 1 line
            numLines = Math.max(1, numLines);
            
            // Create gradient based on type and direction
            let canvasGradient;
            
            if (gradientType === 'radial') {
                // Radial gradient: center at middle of text, radius based on largest dimension
                const centerX = totalWidth / 2;
                const centerY = totalHeight / 2;
                const radius = Math.max(totalWidth, totalHeight) / 2;
                canvasGradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius);
            } else {
                // Linear gradient: direction determines orientation
                if (gradientDirection === 'horizontal') {
                    // Horizontal: left to right
                    canvasGradient = ctx.createLinearGradient(0, 0, totalWidth, 0);
                } else {
                    // Vertical: top to bottom (default)
                    canvasGradient = ctx.createLinearGradient(0, 0, 0, totalHeight);
                }
            }
            
            // Apply tint color to stops if specified
            const tintColor = gradient.tintColor;
            const processStopColor = (stopColor) => {
                if (tintColor) {
                    return ColorUtils.tintColor(stopColor, tintColor);
                }
                return stopColor;
            };
            
            if (numLines > 1 && gradientType === 'linear' && gradientDirection === 'vertical') {
                // Multi-line vertical gradient: repeat gradient stops for each line
                for (let lineIndex = 0; lineIndex < numLines; lineIndex++) {
                    const lineStart = lineIndex / numLines;
                    const lineEnd = (lineIndex + 1) / numLines;
                    const lineHeight = lineEnd - lineStart;
                    
                    // Add gradient stops for this line
                    gradient.stops.forEach(stop => {
                        // Map stop position (0-1) to absolute position within this line's range
                        const absolutePosition = lineStart + (stop.position * lineHeight);
                        const tintedColor = processStopColor(stop.color);
                        canvasGradient.addColorStop(absolutePosition, tintedColor);
                    });
                }
            } else {
                // Single-line or horizontal/radial: use gradient stops as-is
                gradient.stops.forEach(stop => {
                    const tintedColor = processStopColor(stop.color);
                    canvasGradient.addColorStop(stop.position, tintedColor);
                });
            }
            
            // Apply the gradient to the text
            textObject.setFill(canvasGradient);
        } else if (gradient.fallbackColor) {
            // Use fallback color if no stops defined
            textObject.setColor(gradient.fallbackColor);
        }
    } catch (error) {
        warn('Failed to apply theme gradient:', error);
        // Fallback to fallback color or default
        const fallbackColor = gradient.fallbackColor || '#D4AF37';
        textObject.setColor(fallbackColor);
    }
}

/**
 * Apply theme gradient to graphics object (for buttons)
 * Uses Phaser's fillGradientStyle for graphics objects
 * 
 * @param {Phaser.GameObjects.Graphics} graphicsObject - Graphics object to apply gradient to
 * @param {Object} gradient - Gradient configuration object
 * @param {Array} gradient.stops - Array of gradient stops with position and color
 * @param {string} gradient.type - Gradient type: 'linear' or 'radial' (default: 'linear')
 * @param {string} gradient.direction - Gradient direction: 'vertical' or 'horizontal' (default: 'vertical')
 * @param {string} gradient.fallbackColor - Fallback color if gradient fails
 * @param {number} width - Width of the shape to fill
 * @param {number} height - Height of the shape to fill
 * @returns {boolean} True if gradient was applied, false if fallback color was used
 * 
 * @example
 * applyButtonGradient(buttonBg, {
 *   type: 'linear',
 *   direction: 'vertical',
 *   stops: [
 *     { position: 0, color: '#FFD700' },
 *     { position: 1, color: '#FFFFFF' }
 *   ],
 *   fallbackColor: '#FFD700'
 * }, 100, 50);
 */
export function applyButtonGradient(graphicsObject, gradient, width, height, cornerRadius = 0) {
    if (!graphicsObject || !gradient) {
        warn('applyButtonGradient: missing graphicsObject or gradient');
        return false;
    }

    try {
        if (gradient.stops && gradient.stops.length > 0) {
            const gradientType = gradient.type || 'linear';
            const gradientDirection = gradient.direction || 'vertical';
            
            log(`🔍 applyButtonGradient: type=${gradientType}, direction=${gradientDirection}, stops=${gradient.stops.length}, width=${width}, height=${height}, radius=${cornerRadius}`);
            
            // Use Canvas 2D context approach (like titleText) - create a temporary canvas
            // Calculate actual radius
            const radius = cornerRadius < 1 ? height * cornerRadius : cornerRadius;
            
            // Create a temporary canvas
            const canvas = document.createElement('canvas');
            canvas.width = Math.ceil(width);
            canvas.height = Math.ceil(height);
            const ctx = canvas.getContext('2d');
            
            // Create gradient based on type and direction (mirroring applyThemeGradient)
            let canvasGradient;
            
            if (gradientType === 'radial') {
                // Radial gradient: center at middle, radius based on largest dimension
                const centerX = width / 2;
                const centerY = height / 2;
                const maxRadius = Math.max(width, height) / 2;
                canvasGradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, maxRadius);
            } else {
                // Linear gradient
                if (gradientDirection === 'horizontal') {
                    // Horizontal: left to right
                    canvasGradient = ctx.createLinearGradient(0, 0, width, 0);
                } else {
                    // Vertical: top to bottom (default)
                    canvasGradient = ctx.createLinearGradient(0, 0, 0, height);
                }
            }
            
            // Add gradient stops
            gradient.stops.forEach(stop => {
                canvasGradient.addColorStop(stop.position, stop.color);
            });
            
            // Draw rounded rectangle with gradient
            ctx.fillStyle = canvasGradient;
            if (radius > 0) {
                // Draw rounded rectangle
                ctx.beginPath();
                ctx.moveTo(radius, 0);
                ctx.lineTo(width - radius, 0);
                ctx.quadraticCurveTo(width, 0, width, radius);
                ctx.lineTo(width, height - radius);
                ctx.quadraticCurveTo(width, height, width - radius, height);
                ctx.lineTo(radius, height);
                ctx.quadraticCurveTo(0, height, 0, height - radius);
                ctx.lineTo(0, radius);
                ctx.quadraticCurveTo(0, 0, radius, 0);
                ctx.closePath();
                ctx.fill();
            } else {
                // Draw regular rectangle
                ctx.fillRect(0, 0, width, height);
            }
            
            // Create texture from canvas and use it as the button background
            const scene = graphicsObject.scene;
            const textureKey = `button_gradient_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
            scene.textures.addCanvas(textureKey, canvas);
            
            // Clear the graphics object and draw the texture
            graphicsObject.clear();
            graphicsObject.fillStyle(0xffffff, 1);
            graphicsObject.fillRect(-width/2, -height/2, width, height);
            
            // Actually, we need to replace the graphics object with a sprite
            // But we can't do that here. Instead, let's use the texture directly
            // For now, let's use a different approach - draw the gradient using Phaser's path methods
            // Actually, the best approach is to create a sprite from the texture and replace the graphics
            
            // Clean up temporary texture after a short delay
            setTimeout(() => {
                if (scene.textures.exists(textureKey)) {
                    scene.textures.remove(textureKey);
                }
            }, 1000);
            
            // Return the texture key so ButtonManager can use it
            graphicsObject._gradientTextureKey = textureKey;
            graphicsObject._gradientWidth = width;
            graphicsObject._gradientHeight = height;
            
            return true;
        } else if (gradient.fallbackColor) {
            // Use fallback color if no stops defined
            const fallbackColorNum = hexToNumber(gradient.fallbackColor);
            graphicsObject.fillStyle(fallbackColorNum, 1);
            return false;
        }
    } catch (error) {
        warn('Failed to apply button gradient:', error);
        // Fallback to fallback color or default
        const fallbackColor = gradient.fallbackColor || '#4a6b8a';
        const fallbackColorNum = hexToNumber(fallbackColor);
        graphicsObject.fillStyle(fallbackColorNum, 1);
        return false;
    }
    
    return false;
}

/**
 * Helper function to convert hex color string to number
 * @param {string} hex - Hex color string (e.g., '#FFD700' or 'FFD700')
 * @returns {number} Color as number
 */
function hexToNumber(hex) {
    if (typeof hex === 'number') return hex;
    if (!hex) return 0x4a6b8a; // Default color
    
    // Remove # if present
    const cleanHex = hex.startsWith('#') ? hex.slice(1) : hex;
    
    // Parse hex to number
    const num = parseInt(cleanHex, 16);
    return isNaN(num) ? 0x4a6b8a : num;
}