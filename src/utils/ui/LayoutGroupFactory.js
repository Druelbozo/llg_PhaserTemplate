/**
 * LayoutGroup Factory
 * 
 * Creates layout groups that can arrange any UI elements (buttons, widgets, textAreas)
 * with even spacing and flexible positioning options.
 * 
 * @example
 * const layoutGroup = LayoutGroupFactory.createLayoutGroup(scene, [
 *     soundButtonResult,
 *     infoButtonResult,
 *     dealButtonResult,
 *     betWidget
 * ], {
 *     anchor: 'center',
 *     verticalPosition: 'bottom',
 *     insetY: 20,
 *     spacingPercent: 0.1
 * });
 */

export default class LayoutGroupFactory {
    /**
     * Get the container for an element (handles buttons, widgets, textAreas)
     * @private
     * @param {Object} element - UI element result object
     * @returns {Phaser.GameObjects.Container|null} Element container or null
     */
    static _getElementContainer(element) {
        if (!element) {
            return null;
        }
        
        // Widgets have a 'widget' property
        if (element.widget) {
            return element.widget;
        }
        
        // Buttons and textAreas have a 'container' property
        if (element.container) {
            return element.container;
        }
        
        return null;
    }

    /**
     * Get dimensions for an element
     * @private
     * @param {Object} element - UI element result object
     * @returns {Object|null} Object with {width, height} or null
     */
    static _getElementDimensions(element) {
        if (!element) {
            return null;
        }

        // Widgets have explicit width and height properties
        // Use stored width/height for layout (these are the calculated dimensions)
        // Don't use getBounds() as it may include visual artifacts like stroke width
        if (element.widget && element.width !== undefined && element.height !== undefined) {
            const dims = {
                width: element.width,
                height: element.height
            };
            console.log('[LayoutGroupFactory] Widget dimensions:', {
                widgetType: element.widgetType || 'unknown',
                width: dims.width,
                height: dims.height,
                storedWidth: element.width,
                storedHeight: element.height
            });
            return dims;
        }

        // TextAreas have explicit width and height properties
        if (element.container && element.width !== undefined && element.height !== undefined) {
            return {
                width: element.width,
                height: element.height
            };
        }

        // Buttons: try to get dimensions from container or background
        if (element.container) {
            const container = element.container;
            
            // For buttons, try to get dimensions from background (sprite or nineslice) first
            const background = element.background || element.nineslice;
            if (background && background.width && background.height) {
                return {
                    width: background.width,
                    height: background.height
                };
            }

            // Fallback: try to calculate from container's display list
            if (container.list && container.list.length > 0) {
                // Find the largest child (likely the background sprite)
                let maxWidth = 0;
                let maxHeight = 0;
                
                container.list.forEach(child => {
                    // Check for Sprite (programmatic buttons) or NineSlice
                    if ((child.type === 'Sprite' || child.type === 'NineSlice') && child.width && child.height) {
                        if (child.width > maxWidth) {
                            maxWidth = child.width;
                        }
                        if (child.height > maxHeight) {
                            maxHeight = child.height;
                        }
                    }
                });
                
                if (maxWidth > 0 && maxHeight > 0) {
                    return {
                        width: maxWidth,
                        height: maxHeight
                    };
                }
            }

            // Last resort: check if container has explicit width/height
            if (container.width !== undefined && container.height !== undefined && container.width > 0 && container.height > 0) {
                return {
                    width: container.width,
                    height: container.height
                };
            }
        }

        return null;
    }

    /**
     * Create a layout group that arranges UI elements with even spacing
     * @param {Phaser.Scene} scene - Phaser scene instance
     * @param {Array<Object>} elements - Array of UI element result objects (buttons, widgets, textAreas)
     * @param {Object} layoutOptions - Layout configuration
     * @param {string} [layoutOptions.anchor='center'] - Horizontal alignment: 'center' | 'left' | 'right'
     * @param {string} [layoutOptions.verticalPosition='bottom'] - Vertical position: 'top' | 'center' | 'bottom'
     * @param {number} [layoutOptions.insetY=0] - Vertical inset from edge
     * @param {number} [layoutOptions.spacingPercent=0.1] - Horizontal spacing between elements as percentage of largest element height (e.g., 0.1 = 10%)
     * @returns {Object|null} Layout group result object {container, elements, width, height} or null
     */
    static createLayoutGroup(scene, elements, layoutOptions = {}) {
        if (!scene || !Array.isArray(elements) || elements.length === 0) {
            console.error('[LayoutGroupFactory] Invalid parameters for createLayoutGroup');
            return null;
        }

        const {
            anchor = 'center',
            verticalPosition = 'bottom',
            insetY = 0,
            spacingPercent = 0.1
        } = layoutOptions;

        // Extract containers and dimensions for all elements
        const elementData = [];
        let largestHeight = 0;

        for (const element of elements) {
            const container = LayoutGroupFactory._getElementContainer(element);
            const dimensions = LayoutGroupFactory._getElementDimensions(element);

            if (!container) {
                console.warn('[LayoutGroupFactory] Element missing container/widget:', element);
                continue;
            }

            if (!dimensions) {
                console.warn('[LayoutGroupFactory] Could not determine dimensions for element:', element);
                continue;
            }

            console.log('[LayoutGroupFactory] Element:', {
                label: element.label || element.widgetType || 'unknown',
                container: container ? 'found' : 'missing',
                width: dimensions.width,
                height: dimensions.height,
                containerX: container.x,
                containerY: container.y,
                hasBackground: !!(element.background || element.nineslice),
                backgroundType: element.background ? element.background.type : (element.nineslice ? 'NineSlice' : 'none'),
                containerListLength: container.list ? container.list.length : 0
            });

            elementData.push({
                element,
                container,
                width: dimensions.width,
                height: dimensions.height
            });

            // Track largest height for spacing calculation
            if (dimensions.height > largestHeight) {
                largestHeight = dimensions.height;
            }
        }

        if (elementData.length === 0) {
            console.error('[LayoutGroupFactory] No valid elements found');
            return null;
        }

        // Calculate spacing based on largest element HEIGHT (not width)
        // All elements should be the same height, so spacing will be consistent
        const spacing = largestHeight * spacingPercent;
        
        console.log('[LayoutGroupFactory] Spacing calculation:', {
            largestHeight: largestHeight,
            spacingPercent: spacingPercent,
            calculatedSpacing: spacing,
            elementHeights: elementData.map(e => ({ label: e.element.label || e.element.widgetType || 'unknown', height: e.height }))
        });

        // Calculate vertical position
        let groupY;
        if (verticalPosition === 'top') {
            groupY = insetY;
        } else if (verticalPosition === 'center') {
            groupY = scene.scale.height / 2;
        } else { // 'bottom'
            groupY = scene.scale.height - insetY;
        }

        // Pre-calculate total group width for centering
        let totalGroupWidth = 0;
        for (let i = 0; i < elementData.length; i++) {
            totalGroupWidth += elementData[i].width;
            if (i < elementData.length - 1) {
                totalGroupWidth += spacing;
            }
        }

        // Calculate container X position based on anchor
        let containerX = 0;
        if (anchor === 'left') {
            containerX = totalGroupWidth / 2 + insetY; // Use insetY as horizontal inset too
        } else if (anchor === 'right') {
            containerX = scene.scale.width - (totalGroupWidth / 2) - insetY;
        } else { // 'center'
            containerX = scene.scale.width / 2;
        }

        // Adjust container Y position for origin (0.5, 1.0) - bottom-center
        // Container's default origin is (0.5, 0.5), so we need to shift down by half the height
        const containerY = groupY - (largestHeight / 2);

        // Create layout group container at calculated position
        const layoutContainer = scene.add.container(containerX, containerY);
        layoutContainer.label = 'layoutGroup';

        // Add all element containers to the layout group container FIRST
        // This ensures they're in the container's coordinate space before positioning
        elementData.forEach((elementInfo, index) => {
            const container = elementInfo.container;
            
            // Make sure container is not already in another container
            if (container.parentContainer) {
                container.parentContainer.remove(container);
            }
            
            // Add to layout container (Phaser will automatically remove from scene if needed)
            layoutContainer.add(container);
        });

        // Position elements relative to container (container center is at 0,0 in local space)
        // Since elements have origin (0.5, 0.5), their position represents their center
        let currentX = -totalGroupWidth / 2; // Start at left edge of group
        for (let i = 0; i < elementData.length; i++) {
            const elementInfo = elementData[i];
            const elementWidth = elementInfo.width;

            // Position element center at currentX + half width
            // Reset any previous position offset from ButtonFactory origin calculation
            const newX = currentX + (elementWidth / 2);
            elementInfo.container.x = newX;
            elementInfo.container.y = 0; // Elements are vertically centered in container

            const spacingBefore = i === 0 ? 0 : spacing;
            const spacingAfter = i < elementData.length - 1 ? spacing : 0;
            
            // Calculate actual visual edges for debugging
            const leftEdge = newX - (elementWidth / 2);
            const rightEdge = newX + (elementWidth / 2);
            const nextLeftEdge = i < elementData.length - 1 ? (currentX + elementWidth + spacing) : null;
            const actualGap = nextLeftEdge !== null ? (nextLeftEdge - rightEdge) : null;
            
            console.log('[LayoutGroupFactory] Positioning element:', {
                index: i,
                label: elementInfo.element.label || elementInfo.element.widgetType || 'unknown',
                width: elementWidth,
                height: elementInfo.height,
                centerX: newX,
                leftEdge: leftEdge,
                rightEdge: rightEdge,
                spacing: spacing,
                nextLeftEdge: nextLeftEdge,
                actualGap: actualGap
            });

            // Move to next position
            currentX += elementWidth + spacing;
        }

        // Set container dimensions for reference
        layoutContainer.width = totalGroupWidth;
        layoutContainer.height = largestHeight;

        return {
            container: layoutContainer,
            elements: elements, // Original elements for reference
            width: totalGroupWidth,
            height: largestHeight
        };
    }
}

