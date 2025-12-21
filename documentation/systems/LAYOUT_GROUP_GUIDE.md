# Layout Group System

## Overview

The Layout Group System provides a flexible solution for arranging UI elements (buttons, widgets, textAreas) with consistent spacing and positioning. It automatically calculates spacing based on element heights and supports multiple alignment options.

The system consists of one core component:

- **LayoutGroupFactory**: Creates layout groups that arrange UI elements horizontally with even spacing

The system integrates seamlessly with ButtonFactory, WidgetFactory, and TextAreaFactory to create cohesive UI layouts.

## System Architecture

### Component Overview

The layout group system follows a clear workflow from creation to display:

```mermaid
flowchart TD
    A[SceneCreate] --> B[CreateUIElements]
    B --> C[ButtonFactoryCreateButton]
    B --> D[WidgetFactoryCreateWidget]
    B --> E[TextAreaFactoryCreateTextArea]
    C --> F[LayoutGroupFactoryCreateLayoutGroup]
    D --> F
    E --> F
    F --> G[ExtractElementContainers]
    G --> H[GetElementDimensions]
    H --> I[CalculateLargestHeight]
    I --> J[CalculateSpacing]
    J --> K[CalculateTotalGroupWidth]
    K --> L[CalculateContainerPosition]
    L --> M[CreateLayoutContainer]
    M --> N[AddElementsToContainer]
    N --> O[PositionElements]
    O --> P[LayoutGroupReady]
```

### Component Responsibilities

**LayoutGroupFactory**:
- Arranges UI elements horizontally with consistent spacing
- Calculates spacing based on largest element height (not width)
- Supports flexible positioning (anchor, verticalPosition, insetY)
- Supports nested arrays for multiple groups with different anchors (1, 2, or 3 groups)
- Handles multiple element types (buttons, widgets, textAreas)
- Automatically extracts containers and dimensions from element result objects
- Creates a container that groups all elements together

### Layout Group Structure

Layout groups are composed of a container with all UI elements as children. For nested arrays, elements are grouped into sub-containers:

**Flat Array Structure** (single group):
```
Container (layoutGroup container)
├── Container (element 1 - e.g., soundButton)
├── Container (element 2 - e.g., infoButton)
├── Container (element 3 - e.g., dealButton)
└── Container (element 4 - e.g., betWidget)
```

**Nested Array Structure** (multiple groups):
```
Container (layoutGroup container)
├── Container (left group container)
│   ├── Container (element 1 - e.g., soundButton)
│   └── Container (element 2 - e.g., infoButton)
├── Container (center group container)
│   └── Container (element 3 - e.g., betWidget)
└── Container (right group container)
    ├── Container (element 4 - e.g., dealButton)
    └── Container (element 5 - e.g., balanceTextArea)
```

**Element Positioning**:
- All elements are positioned horizontally with consistent spacing within their sub-group
- Spacing is calculated as a percentage of the largest element's height (across all elements)
- Elements maintain their individual origins (typically 0.5, 0.5 for center)
- Sub-groups are positioned at their assigned anchors (left, center, or right)
- For flat arrays, the layout container's center represents the group's position

## Component Details

### LayoutGroupFactory

**Location**: `src/utils/ui/factory/LayoutGroupFactory.js`

**Purpose**: Creates layout groups that arrange UI elements with even spacing and flexible positioning.

**Key Features**:
- Automatic spacing calculation based on largest element height
- Supports buttons, widgets, and textAreas
- Flexible horizontal alignment (center, left, right) via `anchor` property
- Supports nested arrays for multiple groups with different anchors (1, 2, or 3 groups)
- Flexible vertical positioning (top, center, bottom)
- Configurable spacing percentage
- Automatic dimension extraction from element result objects

**Main Method**: `createLayoutGroup(scene, elements, layoutOptions)`

**Returns**: `{container, elements, width, height}`
- `container`: Phaser Container holding all elements
- `elements`: Original element result objects (for reference)
- `width`: Total width of the layout group
- `height`: Height of the largest element

## Spacing Calculation

### How Spacing Works

Spacing is calculated based on the **height** of the largest element, not width:

```
spacing = largestHeight * spacingPercent
```

**Why height-based spacing?**
- All UI elements (buttons, widgets, textAreas) share the same height when using shared defaults
- Height-based spacing ensures visual consistency regardless of element width
- Wide elements (like widgets) won't create larger gaps than narrow elements (like icon buttons)

**Example**:
- Largest element height: 192px (10% of 1920px screen)
- `spacingPercent`: 0.1 (10%)
- **Spacing**: 192 * 0.1 = **19.2px** between all elements

### Element Dimension Extraction

LayoutGroupFactory automatically extracts dimensions from different element types:

1. **Widgets**: Uses `element.width` and `element.height` properties (stored calculated dimensions)
2. **TextAreas**: Uses `element.width` and `element.height` properties
3. **Buttons**: Extracts from `element.background` or `element.nineslice` (Sprite or NineSlice)

**Important**: For widgets, stored width/height are used (not `getBounds()`) to avoid including visual artifacts like stroke width.

## Complete Workflow

### Step 1: Create UI Elements

Create the UI elements you want to arrange:

```javascript
import ButtonFactory from '../utils/ui/factory/ButtonFactory.js';
import WidgetFactory from '../utils/ui/factory/WidgetFactory.js';

// Create buttons
const soundButtonResult = ButtonFactory.createButton(this, {
    label: 'soundButton',
    buttonType: 'icon',
    icon: 'icon_sound_on_128',
    aspectRatio: 1.0
});

const infoButtonResult = ButtonFactory.createButton(this, {
    label: 'infoButton',
    buttonType: 'icon',
    icon: 'icon_info_128',
    aspectRatio: 1.0
});

const dealButtonResult = ButtonFactory.createButton(this, {
    label: 'dealButton',
    buttonType: 'text',
    text: 'Deal',
    aspectRatio: 2.0
});

// Create widget
const betWidget = this.widgetFactory.createWidget({
    widgetType: 'bet',
    textArea: {
        titleText: 'Bet:',
        valueText: '5.00',
        titleFontSizePercent: 0.2,
        valueFontSizePercent: 0.5
    },
    buttons: {
        left: { text: '-', onClick: () => {} },
        right: { text: '+', onClick: () => {} }
    },
    themeData: this.themeData
});
```

### Step 2: Create Layout Group

Use `LayoutGroupFactory.createLayoutGroup()` to arrange all elements. You can use either a flat array or nested arrays:

#### Option A: Flat Array (Single Group)

```javascript
import LayoutGroupFactory from '../utils/ui/factory/LayoutGroupFactory.js';

const layoutGroup = LayoutGroupFactory.createLayoutGroup(this, [
    soundButtonResult,
    infoButtonResult,
    dealButtonResult,
    betWidget
], {
    anchor: 'center',           // Horizontal alignment: 'center' | 'left' | 'right'
    verticalPosition: 'bottom',  // Vertical position: 'top' | 'center' | 'bottom'
    insetY: 20,                 // Vertical inset from edge (in pixels)
    spacingPercent: 0.1         // Spacing as 10% of largest element height
});
```

#### Option B: Nested Arrays (Multiple Groups with Different Anchors)

```javascript
import LayoutGroupFactory from '../utils/ui/factory/LayoutGroupFactory.js';

// Three groups: left, center, right (anchor is ignored - automatically assigned)
const layoutGroup = LayoutGroupFactory.createLayoutGroup(this, [
    [soundButtonResult, infoButtonResult],  // Left group
    [betWidget],                             // Center group
    [dealButtonResult, balanceTextArea]     // Right group
], {
    verticalPosition: 'bottom',  // Vertical position: 'top' | 'center' | 'bottom'
    insetY: 20,                 // Vertical inset from edge (in pixels)
    spacingPercent: 0.1         // Spacing as 10% of largest element height
    // anchor is ignored when using nested arrays (2 or 3 sub-arrays)
});
```

### Step 3: Add Layout Group to Scene

Add the layout group container to the scene:

```javascript
if (layoutGroup && layoutGroup.container) {
    this.add.existing(layoutGroup.container);
}
```

## Configuration Options

### LayoutGroupFactory Configuration

#### Required Parameters
- **`scene`** (Phaser.Scene): Phaser scene instance
- **`elements`** (Array<Object> | Array<Array<Object>>): 
  - **Flat array**: Single array of UI element result objects (buttons, widgets, textAreas)
  - **Nested array**: Array of 1-3 sub-arrays, each containing UI element result objects

#### Optional Parameters (layoutOptions)
- **`orientation`** (string): Orientation mode. Default: `'horizontal'`
  - `'horizontal'`: Sub-arrays positioned horizontally (current behavior)
  - `'vertical'`: Sub-arrays form horizontal rows that stack vertically
- **`anchor`** (string): Horizontal alignment. Default: `'center'`
  - `'center'`: Center the group horizontally
  - `'left'`: Align group to the left
  - `'right'`: Align group to the right
  - **Note**: `anchor` is **ignored** when using nested arrays in horizontal mode (2 or 3 sub-arrays). Anchor assignments are automatic:
    - 2 sub-arrays: first = left, second = right
    - 3 sub-arrays: first = left, second = center, third = right
  - **Vertical mode**: `anchor` applies to all rows (all rows use the same horizontal alignment)
- **`verticalPosition`** (string): Vertical position. Default: `'bottom'`
  - `'top'`: Position at top of screen
  - `'center'`: Position at center of screen
  - `'bottom'`: Position at bottom of screen
- **`insetY`** (number): Vertical inset from edge (in pixels). Default: `0`
  - For `'top'`: Distance from top edge
  - For `'bottom'`: Distance from bottom edge
  - For `'center'`: Not used (centered vertically)
  - Also used as horizontal inset for left/right anchors
- **`spacingPercent`** (number): Spacing between elements/rows as percentage of largest element height. Default: `0.1` (10%)
  - **Horizontal mode**: Spacing between elements within sub-arrays
  - **Vertical mode**: Spacing between rows (vertical) and between elements within rows (horizontal)
  - Example: `0.1` = spacing is 10% of largest element height
  - Scales proportionally with element size

## Nested Arrays: Multiple Groups with Different Anchors

LayoutGroupFactory supports nested arrays to create multiple groups with different anchor positions:

### When to Use Nested Arrays

- **1 sub-array**: Use `anchor` property as normal (same as flat array)
- **2 sub-arrays**: Left and right groups (anchor ignored)
- **3 sub-arrays**: Left, center, and right groups (anchor ignored)

### Anchor Assignments

When using nested arrays, anchor assignments are automatic:

- **2 sub-arrays**: 
  - First sub-array → **left** anchor
  - Second sub-array → **right** anchor
- **3 sub-arrays**:
  - First sub-array → **left** anchor
  - Second sub-array → **center** anchor
  - Third sub-array → **right** anchor

### Example: Three Groups (Left, Center, Right)

```javascript
const layoutGroup = LayoutGroupFactory.createLayoutGroup(this, [
    [soundButtonResult, infoButtonResult],  // Left group
    [betWidget],                             // Center group
    [dealButtonResult, balanceTextArea]     // Right group
], {
    verticalPosition: 'bottom',
    insetY: 20,
    spacingPercent: 0.1
    // anchor is ignored - automatically: left, center, right
});
```

### Example: Two Groups (Left, Right)

```javascript
const layoutGroup = LayoutGroupFactory.createLayoutGroup(this, [
    [soundButtonResult, infoButtonResult],  // Left group
    [dealButtonResult, betWidget]          // Right group
], {
    verticalPosition: 'bottom',
    insetY: 20,
    spacingPercent: 0.1
    // anchor is ignored - automatically: left, right
});
```

### Example: Single Group (Uses anchor Property)

```javascript
const layoutGroup = LayoutGroupFactory.createLayoutGroup(this, [
    [soundButtonResult, infoButtonResult, dealButtonResult]  // Single group
], {
    anchor: 'center',  // Uses anchor property as normal
    verticalPosition: 'bottom',
    insetY: 20,
    spacingPercent: 0.1
});
```

**Note**: Flat arrays (non-nested) also work and are treated as a single group, using the `anchor` property as normal for backward compatibility.

## Positioning Details

### Horizontal Alignment (anchor)

The `anchor` option controls how the layout group is positioned horizontally (for flat arrays or single sub-array):

#### `'center'` (Default)
- Layout group is centered horizontally on screen
- Container X position: `scene.scale.width / 2`
- Elements are arranged symmetrically around the center

#### `'left'`
- Layout group is aligned to the left
- Container X position: `totalGroupWidth / 2 + insetY`
- Note: `insetY` is used as horizontal inset for left/right anchors

#### `'right'`
- Layout group is aligned to the right
- Container X position: `scene.scale.width - (totalGroupWidth / 2) - insetY`
- Note: `insetY` is used as horizontal inset for left/right anchors

### Vertical Positioning (verticalPosition)

The `verticalPosition` option controls how the layout group is positioned vertically:

#### `'bottom'` (Default)
- Layout group is positioned at the bottom of the screen
- Container Y position: `scene.scale.height - insetY`
- Elements are arranged above the bottom edge by `insetY` pixels

#### `'top'`
- Layout group is positioned at the top of the screen
- Container Y position: `insetY`
- Elements are arranged below the top edge by `insetY` pixels

#### `'center'`
- Layout group is centered vertically on screen
- Container Y position: `scene.scale.height / 2`
- `insetY` is not used for center positioning

### Element Positioning Within Group

Elements are positioned within the layout container using their centers:

1. **Start Position**: Left edge of group at `-totalGroupWidth / 2`
2. **Element Center**: Each element's center is positioned at `currentX + (elementWidth / 2)`
3. **Spacing**: Move to next position: `currentX += elementWidth + spacing`
4. **Vertical Alignment**: All elements are vertically centered (`y = 0` in container space)

## Real-World Example: Complete Layout Setup

From `src/scenes/Level.js` (using nested arrays for multiple groups):

```javascript
import ButtonFactory from '../utils/ui/factory/ButtonFactory.js';
import WidgetFactory from '../utils/ui/factory/WidgetFactory.js';
import TextAreaFactory from '../utils/ui/factory/TextAreaFactory.js';
import LayoutGroupFactory from '../utils/ui/factory/LayoutGroupFactory.js';

create() {
    // UI factories use shared defaults from GameConfig.ui
    // DEFAULT_HEIGHT_PERCENT = 0.1 (10% of screen height)
    // DEFAULT_CORNER_RADIUS = 0.3 (30% of height)

    // Create buttons (uses ButtonFactory defaults)
    const soundButtonResult = ButtonFactory.createButton(this, {
        label: 'soundButton',
        buttonType: 'icon',
        icon: 'icon_sound_on_128',
        iconLabel: 'soundIcon',
        aspectRatio: 1.0
    });

    const infoButtonResult = ButtonFactory.createButton(this, {
        label: 'infoButton',
        buttonType: 'icon',
        icon: 'icon_info_128',
        iconLabel: 'infoIcon',
        aspectRatio: 1.0
    });

    const dealButtonResult = ButtonFactory.createButton(this, {
        label: 'dealButton',
        buttonType: 'text',
        text: 'Deal',
        aspectRatio: 2.0
    });

    // Create widget (uses WidgetFactory defaults)
    const betWidget = this.widgetFactory.createWidget({
        widgetType: 'bet',
        textArea: {
            titleText: 'Bet:',
            valueText: '5.00',
            titleFontSizePercent: 0.2,
            valueFontSizePercent: 0.5
        },
        buttons: {
            left: { text: '-', onClick: () => {} },
            right: { text: '+', onClick: () => {} }
        },
        paddingPercent: 0.1,
        themeData: this.themeData
    });

    // Create balance textArea
    // TextAreaFactory accesses themeData from scene.themeData automatically (consistent with ButtonFactory)
    const balanceTextArea = TextAreaFactory.createTextArea(this, {
        titleText: 'Balance:',
        valueText: '2000.00'
    });

    // Create layout group with all elements (buttons + widget + textArea)
    // Using nested arrays: left group, center group, right group
    const layoutGroup = LayoutGroupFactory.createLayoutGroup(this, [
        [soundButtonResult, infoButtonResult],  // Left group
        [betWidget],                             // Center group
        [dealButtonResult, balanceTextArea]     // Right group
    ], {
        verticalPosition: 'bottom',
        insetY: 20,
        spacingPercent: 0.1
        // anchor is ignored when using nested arrays (automatically: left, center, right)
    });

    // Add layout group container to scene
    if (layoutGroup && layoutGroup.container) {
        this.add.existing(layoutGroup.container);
    }
}
```

## Advanced Usage

### Multiple Groups with Different Anchors

Create layouts with groups positioned at different horizontal anchors:

```javascript
// Left and right groups
const twoGroupLayout = LayoutGroupFactory.createLayoutGroup(this, [
    [soundButtonResult, infoButtonResult],  // Left-aligned
    [dealButtonResult, betWidget]          // Right-aligned
], {
    verticalPosition: 'bottom',
    insetY: 20,
    spacingPercent: 0.1
});

// Left, center, and right groups
const threeGroupLayout = LayoutGroupFactory.createLayoutGroup(this, [
    [soundButtonResult],                    // Left-aligned
    [betWidget],                            // Center-aligned
    [dealButtonResult, balanceTextArea]    // Right-aligned
], {
    verticalPosition: 'bottom',
    insetY: 20,
    spacingPercent: 0.1
});
```

### Mixed Element Types

Layout groups can contain any combination of buttons, widgets, and textAreas:

```javascript
const layoutGroup = LayoutGroupFactory.createLayoutGroup(this, [
    soundButtonResult,      // Button
    infoButtonResult,       // Button
    betWidget,              // Widget
    balanceTextArea         // TextArea
], {
    anchor: 'center',
    verticalPosition: 'bottom',
    spacingPercent: 0.1
});
```

### Vertical Stack Layout

Create a vertical stack of rows using the `orientation: 'vertical'` option:

```javascript
// Sub-arrays form horizontal rows that stack vertically
const verticalLayout = LayoutGroupFactory.createLayoutGroup(this, [
    [soundButtonResult, infoButtonResult],  // Row 1 (horizontal)
    [betWidget],                             // Row 2 (horizontal)
    [dealButtonResult, balanceTextArea]     // Row 3 (horizontal)
], {
    orientation: 'vertical',  // Stack rows vertically
    anchor: 'center',          // All rows centered horizontally
    verticalPosition: 'center',
    spacingPercent: 0.1        // Vertical spacing between rows
});
```

### Custom Spacing

Adjust spacing for different visual effects:

```javascript
// Tight spacing (5% of height)
const tightLayout = LayoutGroupFactory.createLayoutGroup(this, elements, {
    spacingPercent: 0.05
});

// Loose spacing (20% of height)
const looseLayout = LayoutGroupFactory.createLayoutGroup(this, elements, {
    spacingPercent: 0.2
});
```

### Top-Aligned Layout

Position elements at the top of the screen:

```javascript
const topLayout = LayoutGroupFactory.createLayoutGroup(this, elements, {
    anchor: 'center',
    verticalPosition: 'top',
    insetY: 50  // 50px from top edge
});
```

### Left-Aligned Layout

Position elements on the left side:

```javascript
const leftLayout = LayoutGroupFactory.createLayoutGroup(this, elements, {
    anchor: 'left',
    verticalPosition: 'bottom',
    insetY: 20  // 20px from left and bottom
});
```

### Accessing Individual Elements

Access elements from the layout group result:

```javascript
const layoutGroup = LayoutGroupFactory.createLayoutGroup(this, [
    soundButtonResult,
    infoButtonResult,
    betWidget
], layoutOptions);

// Access original elements
const soundButton = layoutGroup.elements[0];
const betWidget = layoutGroup.elements[2];

// Access layout container
const container = layoutGroup.container;

// Access dimensions
const totalWidth = layoutGroup.width;
const totalHeight = layoutGroup.height;
```

### Dynamic Element Updates

Update element values after layout creation:

```javascript
// Update widget value
betWidget.textArea.valueField.text = '10.00';

// Note: Layout group doesn't auto-update positions
// If element sizes change significantly, recreate the layout group
```

## Best Practices

1. **Use consistent heights**: Ensure all elements use the same `heightPercent` (via shared defaults) for consistent spacing
2. **Height-based spacing**: Spacing is calculated from height, not width - this ensures visual consistency
3. **Shared defaults**: Use `GameConfig.ui` for consistent sizing across all UI elements
4. **Position after creation**: Layout group positions elements automatically - don't manually position elements before adding to layout
5. **Single layout per group**: Don't add elements to multiple layout groups
6. **Container management**: LayoutGroupFactory handles container hierarchy - don't manually move elements between containers
7. **Spacing percentage**: Use `spacingPercent` (0.05 to 0.2) for responsive spacing that scales with element size
8. **Inset values**: Use `insetY` for consistent margins from screen edges
9. **Element order**: Order elements in the array in the order you want them displayed (left to right within each sub-array)
10. **Access elements**: Use `layoutGroup.elements` to access original element result objects for updates
11. **Nested arrays for multiple groups**: Use nested arrays when you need groups at different horizontal positions (left/center/right)
12. **Flat arrays for single group**: Use flat arrays when all elements should be in one group with a single anchor
13. **Anchor property**: Remember that `anchor` is ignored when using 2 or 3 nested sub-arrays - anchors are automatically assigned

## Common Patterns

### Bottom Button Bar

Create a horizontal button bar at the bottom of the screen:

```javascript
const buttonBar = LayoutGroupFactory.createLayoutGroup(this, buttonResults, {
    anchor: 'center',
    verticalPosition: 'bottom',
    insetY: 20,
    spacingPercent: 0.1
});
```

### Top Status Bar

Create a status bar at the top with widgets and textAreas:

```javascript
const statusBar = LayoutGroupFactory.createLayoutGroup(this, [
    balanceWidget,
    scoreTextArea,
    levelTextArea
], {
    anchor: 'center',
    verticalPosition: 'top',
    insetY: 30,
    spacingPercent: 0.15
});
```

### Side Panel

Create a vertical-aligned panel on the left or right:

```javascript
// Note: LayoutGroupFactory arranges horizontally
// For vertical layouts, use multiple layout groups or manual positioning
const leftPanel = LayoutGroupFactory.createLayoutGroup(this, elements, {
    anchor: 'left',
    verticalPosition: 'center',
    insetY: 50
});
```

## API Reference

### LayoutGroupFactory

#### `LayoutGroupFactory.createLayoutGroup(scene, elements, layoutOptions)`

Creates a layout group that arranges UI elements with even spacing.

**Parameters:**
- `scene` (Phaser.Scene): Phaser scene instance
- `elements` (Array<Object> | Array<Array<Object>>): 
  - **Flat array**: Single array of UI element result objects
  - **Nested array**: Array of 1-3 sub-arrays, each containing UI element result objects
  - Buttons: Result from `ButtonFactory.createButton()`
  - Widgets: Result from `WidgetFactory.createWidget()`
  - TextAreas: Result from `TextAreaFactory.createTextArea()`
- `layoutOptions` (Object, optional): Layout configuration
  - `orientation` (string, optional): Orientation mode. Default: `'horizontal'`
    - `'horizontal'`: Sub-arrays positioned horizontally
    - `'vertical'`: Sub-arrays form rows that stack vertically
  - `anchor` (string, optional): Horizontal alignment. Default: `'center'`
    - **Note**: Ignored when using nested arrays (2 or 3 sub-arrays) in horizontal mode - anchors are automatically assigned
    - In vertical mode, applies to all rows
  - `verticalPosition` (string, optional): Vertical position. Default: `'bottom'`
  - `insetY` (number, optional): Vertical inset from edge (also horizontal inset for left/right anchors). Default: `0`
  - `spacingPercent` (number, optional): Spacing as % of largest height. Default: `0.1`
    - Horizontal mode: spacing between elements within sub-arrays
    - Vertical mode: spacing between rows (vertical) and elements within rows (horizontal)

**Returns:** `{container, elements, width, height} | null`
- `container` (Phaser.GameObjects.Container): Container holding all elements
- `elements` (Array<Object>): Original element result objects (for reference)
- `width` (number): Total width of the layout group
- `height` (number): Height of the largest element

**Returns `null` if:**
- Scene is invalid
- Elements array is empty or invalid
- No valid elements found (missing containers or dimensions)

## Return Object Properties

### Container
- **Type**: `Phaser.GameObjects.Container`
- **Label**: `'layoutGroup'`
- **Children**: All element containers (buttons, widgets, textAreas)
- **Position**: Calculated based on `anchor` and `verticalPosition`
- **Origin**: `(0.5, 0.5)` (center)
- **Dimensions**: `width` and `height` properties set for reference

### Elements
- **Type**: `Array<Object>`
- **Content**: Original element result objects passed to `createLayoutGroup()`
- **Purpose**: Reference to original elements for updates or access

### Width
- **Type**: `number`
- **Calculation**: Sum of all element widths + spacing between elements
- **Formula**: `width1 + spacing + width2 + spacing + ... + widthN`

### Height
- **Type**: `number`
- **Calculation**: Height of the largest element
- **Purpose**: Used for spacing calculation and container height

## Element Dimension Extraction

LayoutGroupFactory automatically extracts dimensions from different element types:

### Widgets
- Uses `element.width` and `element.height` properties
- These are stored calculated dimensions (not visual bounds)
- Avoids including visual artifacts like stroke width

### TextAreas
- Uses `element.width` and `element.height` properties
- These are calculated based on text content + padding

### Buttons
- Extracts from `element.background` (Sprite for programmatic buttons)
- Or `element.nineslice` (NineSlice for 9-slice buttons)
- Falls back to container's display list if needed

## Troubleshooting

### Elements Not Spacing Correctly

**Problem**: Spacing looks inconsistent between elements.

**Solutions**:
- Ensure all elements use the same `heightPercent` (via shared defaults)
- Check that element heights are actually the same (check console logs)
- Verify `spacingPercent` is appropriate (0.05 to 0.2 recommended)

### Elements Overlapping

**Problem**: Elements are overlapping instead of spacing.

**Solutions**:
- Check that element dimensions are being extracted correctly
- Verify elements have valid containers
- Check console logs for dimension extraction warnings

### Layout Group Not Visible

**Problem**: Layout group container is created but not visible.

**Solutions**:
- Ensure you call `this.add.existing(layoutGroup.container)`
- Check that element containers are visible
- Verify layout group container position is within screen bounds

### Wrong Position

**Problem**: Layout group is positioned incorrectly.

**Solutions**:
- Check `anchor` and `verticalPosition` values
- Verify `insetY` is appropriate for your use case
- For left/right anchors, `insetY` is used as horizontal inset

## See Also

- [Button System](./BUTTON_SYSTEM_GUIDE.md) - How buttons are created and used in layouts
- [Widget System](./WIDGET_SYSTEM_GUIDE.md) - How widgets are created and used in layouts
- [TextArea System](./TEXTAREA_SYSTEM_GUIDE.md) - How textAreas are created and used in layouts
- [Game Config](../src/utils/game/GameConfig.js) - Shared default values for UI factories and game configuration

