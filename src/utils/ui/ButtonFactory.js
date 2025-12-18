/**
 * Button Factory
 * 
 * Creates standardized button structures that work with both Phaser Editor
 * scene files and runtime code. Supports icon buttons and text buttons.
 * 
 * @example
 * // Create an icon button
 * const soundButton = ButtonFactory.createButton(scene, {
 *     label: 'soundButton',
 *     buttonType: 'icon',
 *     icon: 'icon_sound_on_128',
 *     iconLabel: 'soundIcon',
 *     size: 'small',
 *     position: {x: 0, y: -124}
 * });
 * 
 * @example
 * // Create a text button
 * const customButton = ButtonFactory.createButton(scene, {
 *     label: 'customButton',
 *     buttonType: 'text',
 *     text: 'Click Me',
 *     size: 'large',
 *     position: {x: 0, y: -124}
 * });
 */

import OnAwake from '../../scriptNodes/basics/OnAwake.js';
import OnEvent from '../../scriptNodes/basics/OnEvent.js';
import setThemeColor from '../../scriptNodes/theme/setThemeColor.js';

export default class ButtonFactory {
    // Prefab IDs for script nodes (used in scene file definitions)
    static ON_AWAKE_PREFAB_ID = "c0625a56-ee9d-4d1e-bd39-1293f2a0cadb";
    static ON_EVENT_PREFAB_ID = "7e57dc4b-3f41-476b-8431-f03ca75083fd";
    static SET_THEME_COLOR_PREFAB_ID = "959d638e-478d-449d-859a-6dfc5cb9288e";

    // Button size presets
    static SIZE_PRESETS = {
        small: {
            containerHitArea: { x: -65, y: -50, width: 130, height: 100 },
            nineslice: { width: 150, height: 150, leftWidth: 40, rightWidth: 42, topHeight: 35, bottomHeight: 35 },
            ninesliceHitArea: { x: 0, y: 0, width: 130, height: 100 }
        },
        large: {
            containerHitArea: { x: -150, y: -75, width: 300, height: 150 },
            nineslice: { width: 300, height: 150, leftWidth: 53, rightWidth: 51, topHeight: 40, bottomHeight: 40 },
            ninesliceHitArea: { x: 0, y: 0, width: 300, height: 150 }
        }
    };

    /**
     * Create a button container with standardized structure
     * @param {Phaser.Scene} scene - Phaser scene instance
     * @param {Object} config - Button configuration
     * @param {string} config.label - Button identifier/label
     * @param {"icon"|"text"} config.buttonType - Type of button
     * @param {"small"|"large"} [config.size="small"] - Button size preset
     * @param {Object} [config.position] - Position {x, y} in parent
     * @param {Object} [config.hitArea] - Custom hitArea override
     * @param {boolean} [config.themeSupport=true] - Whether to add theme color support
     * @param {string} [config.icon] - Icon texture key (for icon buttons)
     * @param {number} [config.iconScale=0.75] - Icon scale factor
     * @param {string} [config.iconLabel] - Icon label for CLASS scope access
     * @param {string} [config.text] - Text content (for text buttons)
     * @param {Object} [config.textStyle] - Text style options
     * @param {string} [config.secondaryText] - Optional secondary text
     * @param {Object} [config.secondaryTextStyle] - Secondary text style options
     * @returns {Object} Object with {container, nineslice, content} references
     */
    static createButton(scene, config) {
        if (!scene) {
            console.error('ButtonFactory: Scene is required');
            return null;
        }

        const {
            label,
            buttonType,
            size = 'small',
            position = { x: 0, y: 0 },
            hitArea,
            themeSupport = true,
            icon,
            iconScale = 0.75,
            iconLabel,
            text,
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

        // Get size preset
        const preset = ButtonFactory.SIZE_PRESETS[size] || ButtonFactory.SIZE_PRESETS.small;

        // Create container
        const container = scene.add.container(position.x, position.y);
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

        // Create content based on button type
        if (buttonType === 'icon') {
            const iconImage = scene.add.image(0, 0, icon);
            iconImage.scaleX = iconScale;
            iconImage.scaleY = iconScale;
            container.add(iconImage);
            content = iconImage;
            
            // Store reference on scene if iconLabel provided
            if (iconLabel) {
                scene[iconLabel] = iconImage;
            }
        } else if (buttonType === 'text') {
            // Default text style
            const defaultTextStyle = {
                align: "center",
                color: "#ffffffff",
                fontFamily: "Lato-Bold",
                fontSize: size === 'large' ? "60px" : "40px",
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
                const defaultSecondaryStyle = {
                    color: "#ffffffff",
                    fontFamily: "Lato-Bold",
                    fontSize: size === 'large' ? "36px" : "28px",
                    stroke: "#000000ff",
                    ...secondaryTextStyle
                };
                const secondaryTextObj = scene.add.text(0, size === 'large' ? 30 : 20, secondaryText, {});
                secondaryTextObj.setOrigin(0.5, 0.5);
                secondaryTextObj.setStyle(defaultSecondaryStyle);
                container.add(secondaryTextObj);
                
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

        return {
            container,
            nineslice,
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
            size = 'small',
            position = { x: 0, y: 0 },
            hitArea,
            themeSupport = true,
            icon,
            iconScale = 0.75,
            iconLabel,
            text,
            textStyle
        } = config;

        const preset = ButtonFactory.SIZE_PRESETS[size] || ButtonFactory.SIZE_PRESETS.small;
        const containerHitArea = hitArea || preset.containerHitArea;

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
            const defaultTextStyle = {
                align: "center",
                color: "#ffffffff",
                fontFamily: "Lato-Bold",
                fontSize: size === 'large' ? "60px" : "40px",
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

