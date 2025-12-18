/**
 * Sync Scene File from Code
 * 
 * Extracts button and background configurations from Level.js and syncs them
 * to Level.scene file, preserving all manual Phaser Editor edits (script nodes, IDs, etc.)
 * 
 * Usage: node scripts/sync-scene-from-code.js
 */

const fs = require('fs');
const path = require('path');

// Paths
const LEVEL_JS_PATH = path.join(__dirname, '../src/scenes/Level.js');
const LEVEL_SCENE_PATH = path.join(__dirname, '../src/scenes/Level.scene');
const BUTTON_FACTORY_PATH = path.join(__dirname, '../src/utils/ui/ButtonFactory.js');

/**
 * Extract JavaScript object from code string
 * Handles nested objects, arrays, and comments
 */
function extractObjectFromCode(code, startIndex) {
    let depth = 0;
    let inString = false;
    let stringChar = null;
    let escapeNext = false;
    let i = startIndex;
    
    // Skip opening brace
    if (code[i] === '{') {
        i++;
        depth = 1;
    } else {
        return null;
    }
    
    const start = i;
    
    while (i < code.length && depth > 0) {
        const char = code[i];
        
        if (escapeNext) {
            escapeNext = false;
            i++;
            continue;
        }
        
        if (char === '\\') {
            escapeNext = true;
            i++;
            continue;
        }
        
        if (!inString && (char === '"' || char === "'" || char === '`')) {
            inString = true;
            stringChar = char;
        } else if (inString && char === stringChar) {
            inString = false;
            stringChar = null;
        } else if (!inString) {
            if (char === '{') depth++;
            else if (char === '}') depth--;
        }
        
        i++;
    }
    
    if (depth === 0) {
        const objectCode = code.substring(start - 1, i);
        return { code: objectCode, endIndex: i };
    }
    
    return null;
}

/**
 * Parse JavaScript object literal to extract properties
 * Enhanced parser that handles comments, nested objects, and expressions
 */
function parseObjectLiteral(objCode) {
    const obj = {};
    
    // Remove outer braces and trim
    let content = objCode.trim();
    if (content.startsWith('{')) {
        content = content.slice(1, -1).trim();
    }
    
    // Remove single-line comments
    content = content.replace(/\/\/.*$/gm, '');
    
    // Split by commas, but respect nested objects, arrays, and strings
    const properties = [];
    let current = '';
    let depth = 0;
    let inString = false;
    let stringChar = null;
    let escapeNext = false;
    
    for (let i = 0; i < content.length; i++) {
        const char = content[i];
        
        if (escapeNext) {
            current += char;
            escapeNext = false;
            continue;
        }
        
        if (char === '\\') {
            escapeNext = true;
            current += char;
            continue;
        }
        
        if (!inString && (char === '"' || char === "'" || char === '`')) {
            inString = true;
            stringChar = char;
            current += char;
        } else if (inString && char === stringChar) {
            inString = false;
            stringChar = null;
            current += char;
        } else if (!inString) {
            if (char === '{' || char === '[') {
                depth++;
                current += char;
            } else if (char === '}' || char === ']') {
                depth--;
                current += char;
            } else if (char === ',' && depth === 0) {
                const trimmed = current.trim();
                if (trimmed) {
                    properties.push(trimmed);
                }
                current = '';
            } else {
                current += char;
            }
        } else {
            current += char;
        }
    }
    
    if (current.trim()) {
        properties.push(current.trim());
    }
    
    // Parse each property
    for (const prop of properties) {
        if (!prop) continue;
        
        // Skip empty or comment-only properties
        if (prop.trim().startsWith('//') || !prop.includes(':')) continue;
        
        // Find the colon (key: value separator)
        let colonIndex = -1;
        let searchDepth = 0;
        let searchInString = false;
        let searchStringChar = null;
        
        for (let i = 0; i < prop.length; i++) {
            const char = prop[i];
            if (!searchInString && (char === '"' || char === "'" || char === '`')) {
                searchInString = true;
                searchStringChar = char;
            } else if (searchInString && char === searchStringChar) {
                searchInString = false;
                searchStringChar = null;
            } else if (!searchInString) {
                if (char === '{' || char === '[') searchDepth++;
                else if (char === '}' || char === ']') searchDepth--;
                else if (char === ':' && searchDepth === 0) {
                    colonIndex = i;
                    break;
                }
            }
        }
        
        if (colonIndex === -1) continue;
        
        const key = prop.substring(0, colonIndex).trim();
        let value = prop.substring(colonIndex + 1).trim();
        
        // Remove quotes from key if present
        const cleanKey = key.replace(/^["']|["']$/g, '');
        
        // Parse value
        value = value.trim();
        
        if (value.startsWith('"') || value.startsWith("'")) {
            // String value
            obj[cleanKey] = value.slice(1, -1);
        } else if (value === 'true') {
            obj[cleanKey] = true;
        } else if (value === 'false') {
            obj[cleanKey] = false;
        } else if (value === 'null' || value === 'undefined') {
            obj[cleanKey] = null;
        } else if (/^-?\d+\.?\d*$/.test(value)) {
            // Number (integer or float)
            obj[cleanKey] = parseFloat(value);
        } else if (value.startsWith('{')) {
            // Nested object
            const nested = extractObjectFromCode(value, 0);
            if (nested) {
                obj[cleanKey] = parseObjectLiteral(nested.code);
            } else {
                // Try to parse as simple object
                obj[cleanKey] = parseSimpleObject(value);
            }
        } else if (value.startsWith('[')) {
            // Array
            const arrayContent = value.slice(1, -1).trim();
            if (arrayContent) {
                obj[cleanKey] = arrayContent.split(',').map(v => {
                    const trimmed = v.trim();
                    if (trimmed.startsWith('"') || trimmed.startsWith("'")) {
                        return trimmed.slice(1, -1);
                    }
                    const num = parseFloat(trimmed);
                    return isNaN(num) ? trimmed : num;
                });
            } else {
                obj[cleanKey] = [];
            }
        } else {
            // Expression or variable reference - try to extract if it's a simple expression
            // For position: { x: buttonX, y: buttonY }, we'll need to handle this differently
            // For now, store as string and let the caller handle it
            obj[cleanKey] = value;
        }
    }
    
    return obj;
}

/**
 * Parse simple object like { x: 540, y: 960 }
 */
function parseSimpleObject(objStr) {
    const obj = {};
    const content = objStr.replace(/^\{|\}$/g, '').trim();
    const pairs = content.split(',').map(p => p.trim());
    
    for (const pair of pairs) {
        const [key, value] = pair.split(':').map(s => s.trim());
        if (key && value) {
            const cleanKey = key.replace(/^["']|["']$/g, '');
            if (value.startsWith('"') || value.startsWith("'")) {
                obj[cleanKey] = value.slice(1, -1);
            } else {
                const num = parseFloat(value);
                obj[cleanKey] = isNaN(num) ? value : num;
            }
        }
    }
    
    return obj;
}

/**
 * Extract button configurations from Level.js
 */
function extractButtonConfigs(code) {
    const buttons = [];
    
    // Find all ButtonFactory.createButton calls
    // Pattern: ButtonFactory.createButton(this, { ... })
    const buttonFactoryRegex = /ButtonFactory\.createButton\s*\(\s*this\s*,\s*\{/g;
    let match;
    
    while ((match = buttonFactoryRegex.exec(code)) !== null) {
        const startIndex = match.index + match[0].length - 1; // Start at opening brace
        const objResult = extractObjectFromCode(code, startIndex);
        
        if (objResult) {
            try {
                const config = parseObjectLiteral(objResult.code);
                
                // Handle position if it's an object with expressions like { x: buttonX, y: buttonY }
                if (config.position) {
                    // Look for position calculation before the createButton call
                    const beforeCall = code.substring(Math.max(0, match.index - 300), match.index);
                    
                    // Always try to evaluate position expressions, even if they look like numbers
                    // The parsed config might have "buttonX" as a string
                    const buttonXMatch = beforeCall.match(/const\s+buttonX\s*=\s*([^;]+);/);
                    const buttonYMatch = beforeCall.match(/const\s+buttonY\s*=\s*([^;]+);/);
                    
                    let x = null;
                    let y = null;
                    
                    // Evaluate X position
                    if (buttonXMatch) {
                        const xExpr = buttonXMatch[1].trim();
                        // Handle this.scale.width / 2 -> 540 (reference center)
                        if (xExpr.includes('scale.width') && xExpr.includes('/ 2')) {
                            x = 540; // Reference center
                        } else if (xExpr.includes('scale.width') && xExpr.includes('/')) {
                            // Handle division by other numbers
                            const divMatch = xExpr.match(/scale\.width\s*\/\s*(\d+)/);
                            if (divMatch) {
                                x = 1080 / parseInt(divMatch[1]); // Reference width / divisor
                            }
                        } else if (/^\d+$/.test(xExpr)) {
                            x = parseInt(xExpr);
                        }
                    }
                    
                    // If X wasn't evaluated from buttonX, try from config.position.x
                    if (x === null && config.position.x) {
                        if (typeof config.position.x === 'number') {
                            x = config.position.x;
                        } else if (/^\d+$/.test(String(config.position.x))) {
                            x = parseInt(config.position.x);
                        }
                    }
                    
                    // Default X if still null
                    if (x === null) {
                        x = 540; // Default to center
                    }
                    
                    // Evaluate Y position
                        if (buttonYMatch) {
                            const yExpr = buttonYMatch[1].trim();
                            // Handle this.scale.height - insetY
                            if (yExpr.includes('scale.height') && yExpr.includes('-')) {
                                // Look for insetY variable definition before the buttonY line
                                const insetMatch = beforeCall.match(/const\s+insetY\s*=\s*(\d+)/);
                                const inset = insetMatch ? parseInt(insetMatch[1]) : 80;
                                y = 1920 - inset; // Reference height - inset
                            } else if (yExpr.includes('scale.height') && yExpr.includes('+')) {
                                // Handle addition
                                const addMatch = yExpr.match(/scale\.height\s*\+\s*(\d+)/);
                                if (addMatch) {
                                    y = 1920 + parseInt(addMatch[1]);
                                }
                            } else if (yExpr === 'this.scale.height' || yExpr.trim() === 'scale.height') {
                                // Just scale.height without operation
                                y = 1920;
                            } else if (/^\d+$/.test(yExpr)) {
                                y = parseInt(yExpr);
                            } else {
                                console.warn(`[DEBUG] Could not evaluate buttonY expression: ${yExpr}`);
                            }
                        }
                    
                    // If Y wasn't evaluated from buttonY, try from config.position.y
                    if (y === null && config.position.y) {
                        if (typeof config.position.y === 'number') {
                            y = config.position.y;
                        } else if (/^\d+$/.test(String(config.position.y))) {
                            y = parseInt(config.position.y);
                        }
                    }
                    
                    // Default Y if still null
                    if (y === null) {
                        y = 1840; // Default position (1920 - 80)
                    }
                    
                    config.position = { x, y };
                }
                
                // Extract and process origin property
                // ButtonFactory applies origin offset to position, so we need to account for it
                if (config.origin) {
                    // Origin is already parsed as an object from parseObjectLiteral
                    // Default to center if not provided
                    const originX = config.origin.x !== undefined ? parseFloat(config.origin.x) : 0.5;
                    const originY = config.origin.y !== undefined ? parseFloat(config.origin.y) : 0.5;
                    config.origin = { x: originX, y: originY };
                } else {
                    // Default origin is center
                    config.origin = { x: 0.5, y: 0.5 };
                }
                
                // Extract startScale if present
                if (config.startScale === undefined) {
                    config.startScale = 1.0;
                } else {
                    config.startScale = parseFloat(config.startScale);
                }
                
                if (config.label) {
                    buttons.push(config);
                }
            } catch (e) {
                console.warn(`Failed to parse button config at index ${match.index}:`, e.message);
            }
        }
    }
    
    return buttons;
}

/**
 * Extract background configuration from Level.js
 */
function extractBackgroundConfig(code) {
    // Look for background image creation
    // Pattern: this.background = this.add.image(centerX, centerY, 'background');
    const backgroundRegex = /this\.background\s*=\s*this\.add\.image\s*\(\s*([^,]+)\s*,\s*([^,]+)\s*,\s*['"]([^'"]+)['"]\s*\)/;
    const match = code.match(backgroundRegex);
    
    if (match) {
        // Try to evaluate position (might be variables like centerX, centerY)
        // For now, we'll use reference center (540, 960) as default
        // This could be enhanced to parse the actual values
        return {
            texture: match[3],
            x: 540, // Reference center X
            y: 960, // Reference center Y
            originX: 0.5,
            originY: 0.5
        };
    }
    
    return null;
}

/**
 * Extract game object positions from Level.js
 * Finds objects created with this.add.image() or this.add.text() in editorCreate()
 */
function extractGameObjectPositions(code) {
    const objects = [];
    
    // Extract reference center values
    const refCenterXMatch = code.match(/const\s+refCenterX\s*=\s*(\d+)\s*\/\s*(\d+)/);
    const refCenterYMatch = code.match(/const\s+refCenterY\s*=\s*(\d+)\s*\/\s*(\d+)/);
    let refCenterX = 540; // Default
    let refCenterY = 960; // Default
    
    if (refCenterXMatch) {
        refCenterX = parseInt(refCenterXMatch[1]) / parseInt(refCenterXMatch[2]);
    }
    if (refCenterYMatch) {
        refCenterY = parseInt(refCenterYMatch[1]) / parseInt(refCenterYMatch[2]);
    }
    
    // Find dino: const dino = this.add.image(refCenterX, refCenterY, "dino");
    const dinoMatch = code.match(/const\s+dino\s*=\s*this\.add\.image\s*\(\s*([^,]+)\s*,\s*([^,]+)\s*,\s*["']dino["']\s*\)/);
    if (dinoMatch) {
        let x = refCenterX;
        let y = refCenterY;
        
        // Check if it uses refCenterX/refCenterY
        if (dinoMatch[1].trim() === 'refCenterX' || dinoMatch[1].includes('refCenterX')) {
            x = refCenterX;
        } else if (/^\d+$/.test(dinoMatch[1].trim())) {
            x = parseInt(dinoMatch[1].trim());
        }
        
        if (dinoMatch[2].trim() === 'refCenterY' || dinoMatch[2].includes('refCenterY')) {
            y = refCenterY;
        } else if (/^\d+$/.test(dinoMatch[2].trim())) {
            y = parseInt(dinoMatch[2].trim());
        }
        
        objects.push({
            label: 'dino',
            type: 'Image',
            x: x,
            y: y
        });
    }
    
    // Extract textSpacing and dinoBottom calculations
    const textSpacingMatch = code.match(/const\s+textSpacing\s*=\s*(\d+)/);
    const textSpacing = textSpacingMatch ? parseInt(textSpacingMatch[1]) : 60;
    
    // Extract dinoBottom calculation: refCenterY + (dino.height / 2)
    // Estimate dino height as 250 (or extract if possible)
    const dinoHeightMatch = code.match(/dino\.height/);
    const dinoHeight = 250; // Default estimate, could be extracted from texture if needed
    const dinoBottom = refCenterY + (dinoHeight / 2); // 960 + 125 = 1085
    
    // Find welcome text: const welcome = this.add.text(refCenterX, dinoBottom + textSpacing, "", {});
    const welcomeMatch = code.match(/const\s+welcome\s*=\s*this\.add\.text\s*\(\s*([^,]+)\s*,\s*([^,]+)\s*,\s*[""][""]\s*,\s*\{\}\s*\)/);
    if (welcomeMatch) {
        let x = refCenterX;
        let y = dinoBottom + textSpacing; // Default calculation
        
        if (welcomeMatch[1].trim() === 'refCenterX' || welcomeMatch[1].includes('refCenterX')) {
            x = refCenterX;
        } else if (/^\d+$/.test(welcomeMatch[1].trim())) {
            x = parseInt(welcomeMatch[1].trim());
        }
        
        // Calculate welcome position: dinoBottom + textSpacing
        if (welcomeMatch[2].includes('dinoBottom') && welcomeMatch[2].includes('textSpacing')) {
            y = dinoBottom + textSpacing; // 1085 + 60 = 1145
        } else if (welcomeMatch[2].includes('dinoBottom') && welcomeMatch[2].includes('+')) {
            // Handle dinoBottom + textSpacing
            y = dinoBottom + textSpacing;
        } else if (/^\d+$/.test(welcomeMatch[2].trim())) {
            y = parseInt(welcomeMatch[2].trim());
        }
        
        objects.push({
            label: 'welcome',
            type: 'Text',
            x: x,
            y: y
        });
    }
    
    // Find DOM text: const text = new Text(this, refCenterX, dinoBottom + textSpacing * 2);
    const textMatch = code.match(/const\s+text\s*=\s*new\s+Text\s*\(\s*this\s*,\s*([^,]+)\s*,\s*([^,]+)\s*\)/);
    if (textMatch) {
        let x = refCenterX;
        let y = dinoBottom + (textSpacing * 2); // Default calculation
        
        if (textMatch[1].trim() === 'refCenterX' || textMatch[1].includes('refCenterX')) {
            x = refCenterX;
        } else if (/^\d+$/.test(textMatch[1].trim())) {
            x = parseInt(textMatch[1].trim());
        }
        
        // Calculate text position: dinoBottom + textSpacing * 2
        if (textMatch[2].includes('dinoBottom') && textMatch[2].includes('textSpacing') && textMatch[2].includes('* 2')) {
            y = dinoBottom + (textSpacing * 2); // 1085 + 120 = 1205
        } else if (textMatch[2].includes('dinoBottom') && textMatch[2].includes('+')) {
            // Try to extract multiplier
            const multMatch = textMatch[2].match(/\*\s*(\d+)/);
            const multiplier = multMatch ? parseInt(multMatch[1]) : 2;
            y = dinoBottom + (textSpacing * multiplier);
        } else if (/^\d+$/.test(textMatch[2].trim())) {
            y = parseInt(textMatch[2].trim());
        }
        
        objects.push({
            label: 'text',
            type: 'Text', // DOM text is also a Text type in scene file
            x: x,
            y: y
        });
    }
    
    return objects;
}

/**
 * Find object in scene file by label
 */
function findObjectByLabel(sceneData, label) {
    function searchInList(list) {
        for (const item of list) {
            if (item.label === label) {
                return item;
            }
            if (item.list && Array.isArray(item.list)) {
                const found = searchInList(item.list);
                if (found) return found;
            }
        }
        return null;
    }
    
    return searchInList(sceneData.displayList || []);
}

/**
 * Deep merge two objects, preserving target's structure
 */
function deepMerge(target, source) {
    const result = { ...target };
    
    for (const key in source) {
        if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
            if (target[key] && typeof target[key] === 'object' && !Array.isArray(target[key])) {
                result[key] = deepMerge(target[key], source[key]);
            } else {
                result[key] = { ...source[key] };
            }
        } else {
            result[key] = source[key];
        }
    }
    
    return result;
}

/**
 * Merge button definition with existing scene object
 */
function mergeButtonDefinition(existing, newDef) {
    // Preserve ID and scope, but explicitly update position from newDef
    const merged = {
        ...newDef,
        id: existing.id,
        scope: existing.scope || newDef.scope,
        // Explicitly set position to ensure it's updated
        x: newDef.x !== undefined ? newDef.x : existing.x,
        y: newDef.y !== undefined ? newDef.y : existing.y
    };
    
    
    // Preserve script nodes from existing object
    if (existing.list && Array.isArray(existing.list)) {
        // Find script nodes (prefabId items)
        const scriptNodes = existing.list.filter(item => item.prefabId);
        
        // Find nineslice in existing
        const existingNineslice = existing.list.find(item => item.type === 'NineSlice');
        const newNineslice = newDef.list.find(item => item.type === 'NineSlice');
        
        if (existingNineslice && newNineslice) {
            // Merge nineslice, preserving its script nodes (avoid duplicates)
            const ninesliceScriptNodes = existingNineslice.list ? existingNineslice.list.filter(item => item.prefabId) : [];
            // Remove duplicates by checking prefabId and label
            const uniqueScriptNodes = [];
            const seen = new Set();
            for (const node of ninesliceScriptNodes) {
                const key = `${node.prefabId}-${node.label || ''}`;
                if (!seen.has(key)) {
                    seen.add(key);
                    uniqueScriptNodes.push(node);
                }
            }
            
            const mergedNineslice = {
                ...newNineslice,
                id: existingNineslice.id,
                list: [...uniqueScriptNodes] // Only keep existing script nodes, new ones come from newDef
            };
            
            // Replace nineslice in merged list
            merged.list = newDef.list.map(item => {
                if (item.type === 'NineSlice') {
                    return mergedNineslice;
                }
                return item;
            });
        } else {
            // Keep existing list structure, update properties
            merged.list = existing.list.map(item => {
                if (item.type === 'NineSlice') {
                    const mergedNineslice = deepMerge(item, newNineslice || {});
                    // Preserve existing script nodes
                    if (item.list && newNineslice && newNineslice.list) {
                        const existingScriptNodes = item.list.filter(i => i.prefabId);
                        const newScriptNodes = newNineslice.list.filter(i => i.prefabId);
                        // Combine, avoiding duplicates
                        const allScriptNodes = [...existingScriptNodes];
                        for (const newNode of newScriptNodes) {
                            const exists = allScriptNodes.some(ex => 
                                ex.prefabId === newNode.prefabId && ex.label === newNode.label
                            );
                            if (!exists) {
                                allScriptNodes.push(newNode);
                            }
                        }
                        mergedNineslice.list = [...allScriptNodes];
                    }
                    return mergedNineslice;
                }
                if (item.type === 'Image' && newDef.list.find(ni => ni.type === 'Image')) {
                    const newImage = newDef.list.find(ni => ni.type === 'Image');
                    return deepMerge(item, newImage);
                }
                return item; // Preserve script nodes and other items
            });
        }
    } else {
        merged.list = newDef.list;
    }
    
    return merged;
}

/**
 * Generate button scene definition using ButtonFactory logic
 * (We can't import ES6 modules in Node.js easily, so we'll replicate the logic)
 */
function generateButtonSceneDefinition(config) {
    // Replicate ButtonFactory.createSceneDefinition logic
    const generateUUID = () => {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
            const r = Math.random() * 16 | 0;
            const v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    };
    
    const {
        label,
        buttonType = 'icon',
        aspectRatio = 1.0,
        position = { x: 0, y: 0 },
        origin = { x: 0.5, y: 0.5 },
        startScale = 1.0,
        hitArea,
        themeSupport = true,
        icon,
        iconScale = 0.8,
        iconLabel,
        text,
        textStyle
    } = config;
    
    // Calculate preset using same logic as ButtonFactory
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
    
    // Calculate origin offset (same logic as ButtonFactory)
    const baseButtonWidth = calculatedWidth;
    const baseButtonHeight = baseHeight;
    const buttonWidth = baseButtonWidth * startScale;
    const buttonHeight = baseButtonHeight * startScale;
    const offsetX = (0.5 - origin.x) * buttonWidth;
    const offsetY = (0.5 - origin.y) * buttonHeight;
    
    // Apply origin offset to position (ButtonFactory does this)
    const finalX = (position.x || 0) + offsetX;
    const finalY = (position.y || 0) + offsetY;
    
    
    const definition = {
        type: "Container",
        id: generateUUID(),
        label: label,
        scope: "CLASS",
        "hitArea.shape": "RECTANGLE",
        "hitArea.x": containerHitArea.x,
        "hitArea.y": containerHitArea.y,
        "hitArea.width": containerHitArea.width,
        "hitArea.height": containerHitArea.height,
        x: finalX,
        y: finalY,
        list: []
    };
    
    // Add NineSlice background
    const ninesliceDef = {
        type: "NineSlice",
        id: generateUUID(),
        label: `${label.replace('Button', 'Btn')}_Main`,
        "hitArea.shape": "RECTANGLE",
        "hitArea.width": hitAreaWidth,
        "hitArea.height": hitAreaHeight,
        texture: {
            key: "Btn_Main"
        },
        leftWidth: leftWidth,
        rightWidth: rightWidth,
        topHeight: topHeight,
        bottomHeight: bottomHeight,
        width: calculatedWidth,
        height: baseHeight,
        list: []
    };
    
    // Add theme support script nodes if enabled
    if (themeSupport) {
        const setThemeColorDef = {
            prefabId: "959d638e-478d-449d-859a-6dfc5cb9288e",
            id: generateUUID(),
            label: "setThemeColor"
        };
        
        const onEventDef = {
            prefabId: "c0625a56-ee9d-4d1e-bd39-1293f2a0cadb",
            id: generateUUID(),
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
            id: generateUUID(),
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
            id: generateUUID(),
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

/**
 * Main sync function
 */
function syncSceneFromCode() {
    console.log('🔄 Syncing scene file from code...\n');
    
    // Read Level.js
    if (!fs.existsSync(LEVEL_JS_PATH)) {
        console.error(`❌ Level.js not found at: ${LEVEL_JS_PATH}`);
        process.exit(1);
    }
    
    const levelJsCode = fs.readFileSync(LEVEL_JS_PATH, 'utf8');
    
    // Read existing scene file
    if (!fs.existsSync(LEVEL_SCENE_PATH)) {
        console.error(`❌ Level.scene not found at: ${LEVEL_SCENE_PATH}`);
        process.exit(1);
    }
    
    const sceneData = JSON.parse(fs.readFileSync(LEVEL_SCENE_PATH, 'utf8'));
    
    // Extract button configurations
    const buttonConfigs = extractButtonConfigs(levelJsCode);
    console.log(`📦 Found ${buttonConfigs.length} button(s) in code`);
    
    // Extract background configuration
    const backgroundConfig = extractBackgroundConfig(levelJsCode);
    if (backgroundConfig) {
        console.log(`🖼️  Found background configuration`);
    }
    
    // Extract game object positions (dino, welcome text, etc.)
    const gameObjectPositions = extractGameObjectPositions(levelJsCode);
    if (gameObjectPositions.length > 0) {
        console.log(`📍 Found ${gameObjectPositions.length} game object position(s) in code`);
    }
    
    // Update game object positions in scene file
    for (const objPos of gameObjectPositions) {
        console.log(`\n  Processing ${objPos.type}: ${objPos.label}`);
        
        const existing = findObjectByLabel(sceneData, objPos.label);
        
        if (existing) {
            console.log(`    ✓ Found existing ${objPos.label}, updating position from (${existing.x}, ${existing.y}) to (${objPos.x}, ${objPos.y})...`);
            // Update position but preserve everything else
            const index = sceneData.displayList.findIndex(item => item.id === existing.id);
            if (index !== -1) {
                // Deep clone to avoid reference issues
                const updated = JSON.parse(JSON.stringify(existing));
                updated.x = objPos.x;
                updated.y = objPos.y;
                sceneData.displayList[index] = updated;
            } else {
                console.warn(`    ⚠ Could not find index for ${objPos.label}`);
            }
        } else {
            console.log(`    ⚠ ${objPos.label} not found in scene file (may be created dynamically)`);
        }
    }
    
    // Update buttons in scene file
    for (const buttonConfig of buttonConfigs) {
        console.log(`\n  Processing button: ${buttonConfig.label}`);
        
        // Generate new definition
        const newDef = generateButtonSceneDefinition(buttonConfig);
        
        // Find existing button in scene file
        const existing = findObjectByLabel(sceneData, buttonConfig.label);
        
        if (existing) {
            console.log(`    ✓ Found existing button, merging...`);
            // Merge preserving ID and script nodes
            const merged = mergeButtonDefinition(existing, newDef);
            
            // Replace in displayList
            const index = sceneData.displayList.findIndex(item => item.id === existing.id);
            if (index !== -1) {
                sceneData.displayList[index] = merged;
            }
        } else {
            console.log(`    + Adding new button to scene file`);
            // Add new button to displayList (before dino, after background)
            const backgroundIndex = sceneData.displayList.findIndex(item => item.label === 'background');
            const insertIndex = backgroundIndex !== -1 ? backgroundIndex + 1 : 0;
            sceneData.displayList.splice(insertIndex, 0, newDef);
        }
    }
    
    // Update background in scene file
    if (backgroundConfig) {
        const existingBackground = findObjectByLabel(sceneData, 'background');
        
        if (existingBackground) {
            console.log(`\n  Updating background...`);
            // Update properties but preserve ID
            const index = sceneData.displayList.findIndex(item => item.id === existingBackground.id);
            if (index !== -1) {
                sceneData.displayList[index] = {
                    ...existingBackground,
                    texture: { key: backgroundConfig.texture },
                    x: backgroundConfig.x,
                    y: backgroundConfig.y,
                    originX: backgroundConfig.originX,
                    originY: backgroundConfig.originY
                };
            }
        } else {
            console.log(`\n  Adding background to scene file...`);
            // Add background at the beginning
            const backgroundDef = {
                type: "Image",
                id: 'a1b2c3d4-e5f6-4789-a012-3456789abcde',
                label: "background",
                scope: "CLASS",
                texture: {
                    key: backgroundConfig.texture
                },
                x: backgroundConfig.x,
                y: backgroundConfig.y,
                originX: backgroundConfig.originX,
                originY: backgroundConfig.originY
            };
            sceneData.displayList.unshift(backgroundDef);
        }
    }
    
    // Write updated scene file
    fs.writeFileSync(LEVEL_SCENE_PATH, JSON.stringify(sceneData, null, 4) + '\n', 'utf8');
    
    console.log(`\n✅ Scene file synced successfully!`);
    console.log(`   Updated: ${LEVEL_SCENE_PATH}`);
}

// Run if called directly
if (require.main === module) {
    try {
        syncSceneFromCode();
    } catch (error) {
        console.error('❌ Error syncing scene file:', error);
        process.exit(1);
    }
}

module.exports = { syncSceneFromCode };

