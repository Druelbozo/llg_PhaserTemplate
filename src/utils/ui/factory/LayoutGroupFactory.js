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

import { getScreenWidth, getScreenHeight } from '../../viewport/ViewportUtils.js';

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
     * Process a single sub-array of elements and return their layout data
     * @private
     * @param {Array<Object>} subArrayElements - Array of UI element result objects
     * @param {number} spacingPercent - Spacing percentage for calculations
     * @returns {Object|null} Object with {elementData, totalWidth, largestHeight, spacing} or null
     */
    static _processSubArray(subArrayElements, spacingPercent) {
        if (!Array.isArray(subArrayElements) || subArrayElements.length === 0) {
            return null;
        }

        const elementData = [];
        let largestHeight = 0;

        for (const element of subArrayElements) {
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

            elementData.push({
                element,
                container,
                width: dimensions.width,
                height: dimensions.height
            });

            if (dimensions.height > largestHeight) {
                largestHeight = dimensions.height;
            }
        }

        if (elementData.length === 0) {
            return null;
        }

        const spacing = largestHeight * spacingPercent;
        
        // Calculate total width of this sub-array
        let totalWidth = 0;
        for (let i = 0; i < elementData.length; i++) {
            totalWidth += elementData[i].width;
            if (i < elementData.length - 1) {
                totalWidth += spacing;
            }
        }

        return {
            elementData,
            totalWidth,
            largestHeight,
            spacing
        };
    }

    /**
     * Create a layout group that arranges UI elements with even spacing
     * @param {Phaser.Scene} scene - Phaser scene instance
     * @param {Array<Object>|Array<Array<Object>>} elements - Array of UI element result objects (buttons, widgets, textAreas) OR nested array of up to 3 sub-arrays
     * @param {Object} layoutOptions - Layout configuration
     * @param {string} [layoutOptions.orientation='horizontal'] - Orientation: 'horizontal' (sub-arrays positioned horizontally) | 'vertical' (sub-arrays stack vertically as rows)
     * @param {string} [layoutOptions.anchor='center'] - Horizontal alignment: 'center' | 'left' | 'right' (ignored if nested arrays provided in horizontal mode)
     * @param {string} [layoutOptions.verticalPosition='bottom'] - Vertical position: 'top' | 'center' | 'bottom'
     * @param {number} [layoutOptions.insetY=0] - Vertical inset from edge (also used as horizontal inset for left/right anchors)
     * @param {number} [layoutOptions.spacingPercent=0.1] - Spacing between elements/rows as percentage of largest element height (e.g., 0.1 = 10%)
     * @returns {Object|null} Layout group result object {container, elements, width, height} or null
     */
    static createLayoutGroup(scene, elements, layoutOptions = {}) {
        if (!scene || !Array.isArray(elements) || elements.length === 0) {
            console.error('[LayoutGroupFactory] Invalid parameters for createLayoutGroup');
            return null;
        }

        const {
            orientation = 'horizontal',
            anchor = 'center',
            verticalPosition = 'bottom',
            insetY = 0,
            spacingPercent = 0.1
        } = layoutOptions;

        // Detect if elements is nested (check if first element is an array)
        const isNested = Array.isArray(elements[0]);
        
        // Normalize to nested structure for consistent processing
        let subArrays;
        if (isNested) {
            subArrays = elements;
            // Validate nested structure (1, 2, or 3 sub-arrays)
            if (subArrays.length < 1 || subArrays.length > 3) {
                console.error('[LayoutGroupFactory] Nested arrays must have 1, 2, or 3 sub-arrays, got:', subArrays.length);
                return null;
            }
        } else {
            // Convert flat array to nested array for backward compatibility
            subArrays = [elements];
        }

        // Process each sub-array
        const groupData = [];
        let globalLargestHeight = 0;

        for (let groupIndex = 0; groupIndex < subArrays.length; groupIndex++) {
            const subArray = subArrays[groupIndex];
            const processed = LayoutGroupFactory._processSubArray(subArray, spacingPercent);
            
            if (!processed) {
                console.warn(`[LayoutGroupFactory] Sub-array ${groupIndex} is empty or invalid`);
                continue;
            }

            groupData.push(processed);
            
            if (processed.largestHeight > globalLargestHeight) {
                globalLargestHeight = processed.largestHeight;
            }
        }

        if (groupData.length === 0) {
            console.error('[LayoutGroupFactory] No valid elements found in any sub-array');
            return null;
        }

        // Create main layout group container (position will be set based on orientation)
        const layoutContainer = scene.add.container(0, 0);
        layoutContainer.label = 'layoutGroup';

        let totalWidth, totalHeight;

        if (orientation === 'vertical') {
            // VERTICAL ORIENTATION: Sub-arrays form horizontal rows that stack vertically
            
            // Calculate total height for vertical stack (sum of row heights + spacing between rows)
            const verticalSpacing = globalLargestHeight * spacingPercent;
            totalHeight = 0;
            for (let i = 0; i < groupData.length; i++) {
                totalHeight += groupData[i].largestHeight;
                if (i < groupData.length - 1) {
                    totalHeight += verticalSpacing;
                }
            }

            // Calculate maximum width across all rows
            totalWidth = 0;
            for (const group of groupData) {
                if (group.totalWidth > totalWidth) {
                    totalWidth = group.totalWidth;
                }
            }

            // Calculate starting Y position based on verticalPosition
            let startY;
            if (verticalPosition === 'top') {
                startY = insetY + (totalHeight / 2);
            } else if (verticalPosition === 'center') {
                startY = getScreenHeight(scene) / 2;
            } else { // 'bottom'
                startY = getScreenHeight(scene) - insetY - (totalHeight / 2);
            }

            // Position container to center the stack
            layoutContainer.y = startY;

            // Position each row (sub-array) vertically
            let currentY = -totalHeight / 2; // Start at top of stack
            for (let rowIndex = 0; rowIndex < groupData.length; rowIndex++) {
                const group = groupData[rowIndex];
                const rowHeight = group.largestHeight;

                // Calculate row X position based on anchor (all rows use same anchor)
                let rowX = 0;
                if (anchor === 'left') {
                    rowX = group.totalWidth / 2 + insetY;
                } else if (anchor === 'right') {
                    rowX = getScreenWidth(scene) - (group.totalWidth / 2) - insetY;
                } else { // 'center'
                    rowX = getScreenWidth(scene) / 2;
                }

                // Create sub-container for this row
                const rowContainer = scene.add.container(rowX, currentY + (rowHeight / 2));
                rowContainer.label = `layoutGroup_row_${rowIndex}`;

                // Add all element containers to the row container
                group.elementData.forEach((elementInfo) => {
                    const container = elementInfo.container;
                    
                    // Make sure container is not already in another container
                    if (container.parentContainer) {
                        container.parentContainer.remove(container);
                    }
                    
                    // Add to row container
                    rowContainer.add(container);
                });

                // Position elements within the row horizontally (relative to row container)
                let currentX = -group.totalWidth / 2; // Start at left edge of row
                for (let i = 0; i < group.elementData.length; i++) {
                    const elementInfo = group.elementData[i];
                    const elementWidth = elementInfo.width;

                    // Position element center at currentX + half width
                    const newX = currentX + (elementWidth / 2);
                    elementInfo.container.x = newX;
                    elementInfo.container.y = 0; // Elements are vertically centered in row

                    console.log('[LayoutGroupFactory] Positioning element in vertical row:', {
                        rowIndex: rowIndex,
                        elementIndex: i,
                        label: elementInfo.element.label || elementInfo.element.widgetType || 'unknown',
                        width: elementWidth,
                        height: elementInfo.height,
                        centerX: newX,
                        rowContainerX: rowX,
                        rowY: currentY + (rowHeight / 2)
                    });

                    // Move to next position
                    currentX += elementWidth + group.spacing;
                }

                // Add row container to main layout container
                layoutContainer.add(rowContainer);

                // Move to next row position
                currentY += rowHeight + verticalSpacing;
            }
        } else {
            // HORIZONTAL ORIENTATION: Current behavior (sub-arrays positioned horizontally)
            
            // Determine anchor assignments based on number of groups
            let groupAnchors;
            if (!isNested || groupData.length === 1) {
                // Single group: use anchor property
                groupAnchors = [anchor];
            } else if (groupData.length === 2) {
                // Two groups: left and right (ignore anchor property)
                groupAnchors = ['left', 'right'];
            } else {
                // Three groups: left, center, right (ignore anchor property)
                groupAnchors = ['left', 'center', 'right'];
            }

            // Calculate vertical position
            let groupY;
            if (verticalPosition === 'top') {
                groupY = insetY;
            } else if (verticalPosition === 'center') {
                groupY = getScreenHeight(scene) / 2;
            } else { // 'bottom'
                groupY = getScreenHeight(scene) - insetY;
            }

            // Adjust container Y position for origin (0.5, 0.5)
            const containerY = groupY - (globalLargestHeight / 2);
            layoutContainer.y = containerY;

            // Position each group according to its anchor
            for (let groupIndex = 0; groupIndex < groupData.length; groupIndex++) {
                const group = groupData[groupIndex];
                const groupAnchor = groupAnchors[groupIndex];

                // Calculate group X position based on anchor
                let groupX = 0;
                if (groupAnchor === 'left') {
                    groupX = group.totalWidth / 2 + insetY;
                } else if (groupAnchor === 'right') {
                    groupX = getScreenWidth(scene) - (group.totalWidth / 2) - insetY;
                } else { // 'center'
                    groupX = getScreenWidth(scene) / 2;
                }

                // Create sub-container for this group
                const groupContainer = scene.add.container(groupX, 0);
                groupContainer.label = `layoutGroup_${groupAnchor}`;

                // Add all element containers to the group container
                group.elementData.forEach((elementInfo) => {
                    const container = elementInfo.container;
                    
                    // Make sure container is not already in another container
                    if (container.parentContainer) {
                        container.parentContainer.remove(container);
                    }
                    
                    // Add to group container
                    groupContainer.add(container);
                });

                // Position elements within the group (relative to group container)
                let currentX = -group.totalWidth / 2; // Start at left edge of group
                for (let i = 0; i < group.elementData.length; i++) {
                    const elementInfo = group.elementData[i];
                    const elementWidth = elementInfo.width;

                    // Position element center at currentX + half width
                    const newX = currentX + (elementWidth / 2);
                    elementInfo.container.x = newX;
                    elementInfo.container.y = 0; // Elements are vertically centered

                    console.log('[LayoutGroupFactory] Positioning element in group:', {
                        groupIndex: groupIndex,
                        groupAnchor: groupAnchor,
                        elementIndex: i,
                        label: elementInfo.element.label || elementInfo.element.widgetType || 'unknown',
                        width: elementWidth,
                        height: elementInfo.height,
                        centerX: newX,
                        groupContainerX: groupX
                    });

                    // Move to next position
                    currentX += elementWidth + group.spacing;
                }

                // Add group container to main layout container
                layoutContainer.add(groupContainer);
            }

            // Calculate total width (distance from leftmost to rightmost group edges)
            if (groupData.length === 1) {
                totalWidth = groupData[0].totalWidth;
            } else {
                // Calculate span from leftmost group left edge to rightmost group right edge
                const leftGroup = groupData[0];
                const rightGroup = groupData[groupData.length - 1];
                const leftGroupX = leftGroup.totalWidth / 2 + insetY;
                const rightGroupX = getScreenWidth(scene) - (rightGroup.totalWidth / 2) - insetY;
                totalWidth = rightGroupX + (rightGroup.totalWidth / 2) - (leftGroupX - (leftGroup.totalWidth / 2));
            }
            totalHeight = globalLargestHeight;
        }

        // Set container dimensions for reference
        layoutContainer.width = totalWidth;
        layoutContainer.height = totalHeight;

        return {
            container: layoutContainer,
            elements: elements, // Original elements for reference
            width: totalWidth,
            height: totalHeight
        };
    }
}

