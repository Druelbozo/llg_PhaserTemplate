# Button System

## Overview

The Button System is a comprehensive, DRY (Don't Repeat Yourself) solution for creating, managing, and styling buttons in Phaser games. It consists of three core components that work together seamlessly:

- **ButtonFactory**: Creates standardized button structures (containers, backgrounds, icons/text)
- **ButtonHelper**: Simplifies button creation, layout, and registration workflows
- **ButtonManager**: Manages button interactions (hover, press, disabled states) with visual feedback

The system integrates with the theme system to automatically style buttons based on theme configuration files, and supports both Phaser Editor scene files and runtime code creation.

## System Architecture

### Component Overview

The button system follows a clear workflow from creation to interaction:

```mermaid
flowchart TD
    A[SceneCreate] --> B[InitializeButtonManager]
    B --> C[DefineButtonConfigs]
    C --> D[ButtonHelperCreateButtonLayout]
    D --> E{ButtonExists?}
    E -->|Yes| F[FindInScene]
    E -->|No| G[ButtonFactoryCreateButton]
    G --> H[CreateStructure]
    H --> I[AttachThemeScriptNodes]
    I --> J[OnAwakeOnEventSetThemeColor]
    F --> K[ConstructResultObject]
    J --> K
    K --> L[CalculatePositions]
    L --> M[ReturnButtonResults]
    M --> N[EmitOnGameInitalized]
    N --> O[SetThemeColorExecutes]
    O --> P[ApplyButtonColor]
    O --> Q[ApplyButtonContentColor]
    P --> R[RegisterWithButtonManager]
    Q --> R
    R --> S[SetupPointerListeners]
    S --> T[ButtonReady]
```

### Component Responsibilities

**ButtonFactory**:
- Creates physical button structure (Container, Background, Content)
- Supports two button creation methods:
  - **Programmatic** (default): Creates gradient buttons with rounded corners using HTML5 Canvas
  - **9-Slice** (legacy): Uses `Btn_Main` texture with theme script nodes
- Handles sizing via `aspectRatio` and `heightPercent` (programmatic) or `startScale` (9-slice)
- Returns standardized result object with either `background` (programmatic) or `nineslice` (9-slice)

**ButtonHelper**:
- Simplifies find-or-create pattern
- Manages button layouts and positioning
- Batch registration with ButtonManager
- Reduces repetitive code

**ButtonManager**:
- Manages button interactions globally
- Custom hit detection for nested containers
- Applies visual feedback (hover, press, disabled)
- Uses default config system for consistency

### Button Structure

Buttons can be created using two methods:

#### Programmatic Buttons (Default)
Programmatic buttons use HTML5 Canvas to create gradient backgrounds with rounded corners:

```
Container (button container)
├── Sprite (gradient background - tinted by theme)
└── Content
    ├── Image (for icon buttons)
    └── OR Text (for text buttons)
```

#### 9-Slice Buttons (Legacy)
9-slice buttons use a texture with theme script nodes:

```
Container (button container)
├── NineSlice (Btn_Main texture - tintable background)
│   └── Script Nodes (theme support)
│       └── OnAwake → OnEvent → setThemeColor
└── Content
    ├── Image (for icon buttons)
    └── OR Text (for text buttons)
```

## Component Details

### ButtonFactory

**Location**: `src/utils/ui/factory/ButtonFactory.js`

**Purpose**: Creates the physical button structure with standardized components.

**Key Features**:
- Creates Container, Background (programmatic Sprite or 9-slice NineSlice), and content (icon/text)
- **Programmatic buttons** (default): Gradient backgrounds with rounded corners, tinted by theme
- **9-slice buttons** (legacy): `Btn_Main` texture with theme script nodes
- Supports `aspectRatio` for flexible sizing (1.0 = square, 2.0 = 2x wide, etc.)
- Supports `heightPercent` for programmatic buttons (percentage of screen height, defaults to `GameConfig.ui.DEFAULT_HEIGHT_PERCENT`)
- Supports `cornerRadius` for programmatic buttons (rounded corners, defaults to `GameConfig.ui.DEFAULT_CORNER_RADIUS`)
- Supports `iconScale` and `textScale` for content sizing (with static defaults)
- Default `position` for LayoutGroupFactory use case
- Phaser Editor compatible (can generate scene file definitions)

**Static Constants** (configurable defaults):
- `DEFAULT_ORIGIN` = `{ x: 0.5, y: 0.5 }` - Default origin point
- `DEFAULT_ICON_SCALE` = `0.8` - Default icon scale factor
- `DEFAULT_TEXT_SCALE` = `0.5` - Default text scale factor
- `DEFAULT_POSITION` = `{ x: 0, y: 0 }` - Default position (for LayoutGroupFactory)

**Main Method**: `createButton(scene, config)`

**Returns**: `{container, background|nineslice, content, label}` 
- `background`: Sprite (for programmatic buttons)
- `nineslice`: NineSlice (for 9-slice buttons)

### ButtonHelper

**Location**: `src/utils/ui/factory/ButtonHelper.js`

**Purpose**: Simplifies button creation workflows and reduces repetitive code.

**Key Features**:
- `findOrCreateButton()`: Handles find-or-create pattern for scene file compatibility
- `createButtonLayout()`: Creates multiple buttons with relative positioning
- `registerButtonsWithDefaults()`: Batch registers buttons with ButtonManager

**Main Methods**:
- `findOrCreateButton(scene, label, config, defaultStartScale, parentContainer)`
- `createButtonLayout(scene, buttonConfigs, layoutOptions)`
- `registerButtonsWithDefaults(buttonManager, buttonResults, onClickCallbacks, perButtonConfigs)`

### ButtonManager

**Location**: `src/services/ui/ButtonManager.js`

**Purpose**: Manages button interactions and visual feedback.

**Key Features**:
- Global pointer event tracking (works with nested containers)
- Custom hit detection (bypasses Phaser's hit area system)
- Hover effects (brighten tint, optional scale up)
- Press/click effects (darken tint, scale down)
- Disabled state (reduced opacity)
- Default config system (shared settings for all buttons)

**Main Method**: `registerButton(buttonResult, config)`

**Default Config**:
```javascript
{
    hoverBrightness: 0.2,    // 20% brighter on hover
    pressDarkness: 0.2,      // 20% darker on press
    hoverScale: 1.05,        // 5% larger on hover
    clickScale: 0.95,        // 5% smaller on press
    disabledOpacity: 0.4,    // 40% opacity when disabled
    hoverDuration: 200,      // Animation duration (ms)
    clickDuration: 100       // Animation duration (ms)
}
```

## Complete Workflow

### Step 1: Initialize ButtonManager

Create a ButtonManager instance in your scene's `create()` method:

```javascript
import ButtonManager from '../services/ui/ButtonManager.js';

create() {
    // Initialize ButtonManager with optional default config
    this.buttonManager = new ButtonManager(this, {
        // Optional: override defaults
        hoverBrightness: 0.25,
        hoverScale: 1.1
    });
}
```

### Step 2: Define Button Configurations

Create an array of button configurations:

```javascript
import ButtonHelper from '../utils/ui/factory/ButtonHelper.js';
import ButtonFactory from '../utils/ui/factory/ButtonFactory.js';

const buttonConfigs = [
    {
        label: 'soundButton',
        buttonType: 'icon',
        icon: 'icon_sound_on_128',
        iconLabel: 'soundIcon',
        aspectRatio: 1.0  // Square button
    },
    {
        label: 'infoButton',
        buttonType: 'icon',
        icon: 'icon_info_128',
        iconLabel: 'infoIcon',
        aspectRatio: 1.0
    },
    {
        label: 'dealButton',
        buttonType: 'text',
        text: 'Deal',
        aspectRatio: 2.0  // 2x wide button
    }
];
```

### Step 3: Create Buttons with Layout

Use `ButtonHelper.createButtonLayout()` to create all buttons with relative positioning:

```javascript
const buttonResults = ButtonHelper.createButtonLayout(this, buttonConfigs, {
    anchor: 'center',           // Horizontal alignment: 'center' | 'left' | 'right'
    verticalPosition: 'bottom',  // Vertical position: 'top' | 'center' | 'bottom'
    insetY: 20,                 // Vertical inset from edge
    buttonSpacingPercent: 0.1,  // Horizontal spacing as 10% of button height
    heightPercent: 0.1,         // Button height as 10% of screen height (programmatic only)
    cornerRadius: 0.125,        // Corner radius (12.5% of height for programmatic)
    useNineSlice: false,        // Use programmatic buttons (default) or 9-slice (legacy)
    origin: { x: 0.5, y: 1.0 }, // Bottom-center origin for positioning
    iconScale: 0.8,             // Icon scale relative to button size
    textScale: 0.5              // Text scale relative to button height
});
```

### Step 4: Emit Theme Event (9-Slice Only)

For 9-slice buttons, emit the `onGameInitalized` event so theme script nodes can apply colors. Programmatic buttons don't need this:

```javascript
if (this.themeData) {
    this.events.emit("onGameInitalized");  // Only needed for 9-slice buttons
}
```

### Step 5: Register Buttons with ButtonManager

Register buttons with ButtonManager. For 9-slice buttons, use a short delay to ensure theme colors are applied first:

```javascript
// Define onClick callbacks
const onClickCallbacks = {
    soundButton: () => {
        console.log('Sound button clicked!');
        this.audioService.toggleMute();
    },
    infoButton: () => {
        console.log('Info button clicked!');
        this.showInfoModal();
    },
    dealButton: () => {
        console.log('Deal button clicked!');
        this.dealCards();
    }
};

// Register all buttons with ButtonManager
// For 9-slice buttons, use delayedCall to ensure theme applies first
// For programmatic buttons, can register immediately
if (useNineSlice) {
    this.time.delayedCall(50, () => {
        ButtonHelper.registerButtonsWithDefaults(
            this.buttonManager,
            buttonResults,
            onClickCallbacks
        );
    });
} else {
    // Programmatic buttons - no delay needed
    ButtonHelper.registerButtonsWithDefaults(
        this.buttonManager,
        buttonResults,
        onClickCallbacks
    );
}
```

## Theme System Integration

### How Theme Styling Works

The button system integrates seamlessly with the theme system through different mechanisms depending on button type:

#### 9-Slice Buttons (Legacy)
1. **ButtonFactory** attaches `OnAwake` → `OnEvent` → `setThemeColor` script node chain to the button's NineSlice
2. **OnEvent** listens for `"onGameInitalized"` event from `scene.events`
3. **setThemeColor** executes when the event fires and applies theme colors via `setTint()`

#### Programmatic Buttons (Default)
1. **ButtonFactory** creates gradient background using HTML5 Canvas
2. Gradient stops are tinted with `themeColors.buttonColor` during creation
3. No script nodes needed - tinting is applied directly to the gradient

### Theme Color Application Flow

#### Programmatic Buttons (Default)
```
Theme JSON File
    └─> themeColors.buttonColor (#5700b9)
        └─> Tints gradient stops during Canvas creation
            └─> Creates purple gradient button background

    └─> themeColors.buttonContentColor (#ffffff)
        └─> Applied to Image children via setTint()
            └─> Creates white icons
        └─> Applied to Text children via setTint()
            └─> Creates white text
```

#### 9-Slice Buttons (Legacy)
```
Theme JSON File
    └─> themeColors.buttonColor (#5700b9)
        └─> Applied to NineSlice background via setTint()
            └─> Creates purple button background

    └─> themeColors.buttonContentColor (#ffffff)
        └─> Applied to Image children via setTintFill()
            └─> Creates white icons
        └─> Applied to Text children via setStyle()
            └─> Creates white text
```

### Theme Color Properties

Buttons receive styling through two theme color properties:

#### 1. Button Background Color (`buttonColor`)

- **Programmatic buttons**: Applied to gradient stops during Canvas creation
  - **Method**: `ColorUtils.tintColor()` tints each gradient stop
  - **Purpose**: Creates the button's gradient background color
  - **Example**: `#5700b9` (purple) → Purple gradient button background
  
- **9-slice buttons**: Applied to `Btn_Main` NineSlice background
  - **Method**: `setTint(tintValue)`
  - **Purpose**: Creates the button's background color
  - **Example**: `#5700b9` (purple) → Purple button background

#### 2. Button Content Color (`buttonContentColor`)

- **Applied to**: Button content (icons and text)
- **Method**: 
  - Icons: `setTintFill(tintValue)` (replaces color completely)
  - Text: `setStyle({color: hexString})` (preserves other styles)
- **Purpose**: Styles icons and text to match theme
- **Example**: `#ffffff` (white) → White icons and text

### Theme File Structure

Theme files define button colors in `themeColors`:

```json
{
  "themeColors": {
    "buttonColor": "#5700b9",        // Background color for button backing
    "buttonContentColor": "#ffffff"   // Color for icons and text
  }
}
```

### Theme Application Timing

Theme colors are applied differently depending on button type:

#### Programmatic Buttons (Default)
1. **During creation**: `buttonColor` is applied to gradient stops when the button is created
2. **Content tinting**: `buttonContentColor` is applied to icons/text when the button is created
3. **No event needed**: Tinting happens directly, no script nodes or events required

#### 9-Slice Buttons (Legacy)
1. **Scene awakens**: `OnAwake` script node fires
2. **Event emission**: `"onGameInitalized"` event is emitted from `scene.events`
3. **Script execution**: `setThemeColor` script node executes
4. **Color application**: Colors are applied to NineSlice and content

**Important**: For 9-slice buttons, they must be created **before** `"onGameInitalized"` is emitted, so the script nodes can set up their event listeners. Programmatic buttons don't require this.

### Complete Theme Integration Example

#### Programmatic Buttons (Default)
```javascript
// 1. Create buttons (tinting applied during creation)
const buttonResults = ButtonHelper.createButtonLayout(this, buttonConfigs, {
    heightPercent: 0.1,
    cornerRadius: 0.125,
    useNineSlice: false  // Programmatic buttons
});
// buttonColor is already applied to gradient during creation
// buttonContentColor is already applied to icons/text during creation

// 2. Register with ButtonManager (no delay needed)
ButtonHelper.registerButtonsWithDefaults(
    this.buttonManager,
    buttonResults,
    onClickCallbacks
);
```

#### 9-Slice Buttons (Legacy)
```javascript
// 1. Create buttons (script nodes attached)
const buttonResults = ButtonHelper.createButtonLayout(this, buttonConfigs, {
    useNineSlice: true  // 9-slice buttons
});

// 2. Emit theme event (script nodes execute)
if (this.themeData) {
    this.events.emit("onGameInitalized");
    // setThemeColor script nodes now apply colors:
    // - buttonColor → NineSlice background (purple)
    // - buttonContentColor → Icons/text (white)
}

// 3. Register with ButtonManager (after theme applies)
this.time.delayedCall(50, () => {
    ButtonHelper.registerButtonsWithDefaults(
        this.buttonManager,
        buttonResults,
        onClickCallbacks
    );
});
```

## ButtonManager Interaction System

### How ButtonManager Works

ButtonManager uses a global pointer event system with custom hit detection:

1. **Global Listeners**: Attaches `pointermove`, `pointerdown`, `pointerup` listeners to `scene.input`
2. **Custom Hit Detection**: Manually calculates world positions to work with nested containers
3. **State Tracking**: Tracks hover/press states for each button
4. **Visual Effects**: Applies tinting and scaling based on state

### Hit Detection

ButtonManager uses custom hit detection that:
- Calculates world positions by traversing parent container chain
- Works with buttons in nested containers (unlike Phaser's default system)
- Uses button dimensions from the background (Sprite or NineSlice) for accurate bounds
- Supports both programmatic (Sprite) and 9-slice (NineSlice) button types

### Visual Effects

#### Hover State
- **Tint**: Brightens by `hoverBrightness` (default 20%)
- **Scale**: Scales up by `hoverScale` (default 1.05 = 5% larger)
- **Duration**: `hoverDuration` (default 200ms)

#### Press/Click State
- **Tint**: Darkens by `pressDarkness` (default 20%)
- **Scale**: Scales down by `clickScale` (default 0.95 = 5% smaller)
- **Duration**: `clickDuration` (default 100ms)

#### Disabled State
- **Opacity**: Reduced to `disabledOpacity` (default 0.4 = 40%)
- **Interaction**: Disabled buttons don't respond to hover/press

### ButtonManager Registration

Buttons are registered with ButtonManager after theme colors are applied:

```javascript
// Single button registration
buttonManager.registerButton(buttonResult, {
    onClick: () => console.log('Clicked!'),
    hoverScale: 1.1,  // Override default (optional)
    clickScale: 0.9   // Override default (optional)
});

// Batch registration (recommended)
ButtonHelper.registerButtonsWithDefaults(
    buttonManager,
    buttonResults,
    onClickCallbacks,
    perButtonConfigs  // Optional per-button overrides
);
```

## Configuration Options

### ButtonFactory Configuration

#### Required Parameters
- **`label`** (string): Unique identifier for the button
- **`buttonType`** (`"icon"` | `"text"`): Type of button

#### Size and Position
- **`aspectRatio`** (number): Button aspect ratio (width/height). Default: `1.0`
  - `1.0` = square
  - `2.0` = 2x wide
  - `3.0` = 3x wide
- **`useNineSlice`** (boolean): Use 9-slice system (legacy). Default: `false` (programmatic)
- **`heightPercent`** (number, optional): Button height as percentage of screen height (programmatic only). Default: `GameConfig.ui.DEFAULT_HEIGHT_PERCENT` (0.1 = 10%)
  - Example: `0.1` = 10% of screen height
  - Width is calculated as `height * aspectRatio`
- **`cornerRadius`** (number, optional): Corner radius for programmatic buttons. Default: `GameConfig.ui.DEFAULT_CORNER_RADIUS` (0.3 = 30% of height)
  - Multiplier (0-1): Percentage of button height (e.g., `0.3` = 30% of height)
  - Absolute (>1): Pixel value (e.g., `10` = 10 pixels)
- **`startScale`** (number): Initial scale multiplier (9-slice only). Default: `1.0`
  - Note: Programmatic buttons always use scale 1.0, use `heightPercent` instead
- **`position`** (object, optional): Position `{x, y}` relative to parent. Default: `ButtonFactory.DEFAULT_POSITION` = `{x: 0, y: 0}`
- **`origin`** (object, optional): Origin point `{x, y}`. Default: `ButtonFactory.DEFAULT_ORIGIN` = `{x: 0.5, y: 0.5}` (center)

#### Icon Button Options
- **`icon`** (string): Texture key for icon image (required for icon buttons)
- **`iconScale`** (number, optional): Icon scale factor relative to button size. Default: `ButtonFactory.DEFAULT_ICON_SCALE` = `0.8`
  - Example: `0.8` = icon is 80% of button size
- **`iconLabel`** (string): Label for icon (stores reference on scene for CLASS scope)

#### Text Button Options
- **`text`** (string): Text content (required for text buttons)
- **`textScale`** (number, optional): Text scale factor relative to button height. Default: `ButtonFactory.DEFAULT_TEXT_SCALE` = `0.5`
  - Example: `0.5` = font size is 50% of button height
- **`textStyle`** (object): Custom Phaser TextStyle options
- **`secondaryText`** (string): Optional second line of text
- **`secondaryTextStyle`** (object): Style for secondary text

#### Theme Support
- **`themeSupport`** (boolean): Whether to add theme color script nodes (9-slice only). Default: `true`
  - Note: Programmatic buttons don't use script nodes - tinting is applied directly

### ButtonHelper Layout Options

#### `createButtonLayout()` Options
- **`anchor`** (string): Horizontal alignment. `'center'` | `'left'` | `'right'`. Default: `'center'`
- **`verticalPosition`** (string): Vertical position. `'top'` | `'center'` | `'bottom'`. Default: `'bottom'`
- **`insetY`** (number): Vertical inset from edge. Default: `0`
- **`buttonSpacingPercent`** (number): Horizontal spacing between buttons as percentage of button height. Default: `0.1` (10%)
  - Example: `0.1` = spacing is 10% of button height
  - Scales proportionally with button size
- **`heightPercent`** (number): Button height as percentage of screen height (programmatic only). Default: `0.1`
- **`cornerRadius`** (number): Corner radius for programmatic buttons. Default: `0.125`
- **`useNineSlice`** (boolean): Use 9-slice system (legacy). Default: `false`
- **`startScale`** (number): Default scale for all buttons (9-slice only). Default: `1.0`
  - Note: Not used for programmatic buttons - use `heightPercent` instead
- **`origin`** (object): Default origin for all buttons. Default: `{x: 0.5, y: 0.5}`
- **`iconScale`** (number): Icon scale for all icon buttons. Default: `0.8`
- **`textScale`** (number): Text scale for all text buttons. Default: calculated based on `aspectRatio`

### ButtonManager Configuration

#### Default Config (Constructor)
```javascript
new ButtonManager(scene, {
    hoverBrightness: 0.2,    // Override default
    pressDarkness: 0.2,
    hoverScale: 1.05,
    clickScale: 0.95,
    disabledOpacity: 0.4,
    hoverDuration: 200,
    clickDuration: 100
});
```

#### Per-Button Config (Registration)
```javascript
buttonManager.registerButton(buttonResult, {
    onClick: () => {},        // Required: click callback
    hoverScale: 1.1,          // Optional: override default
    clickScale: 0.9,          // Optional: override default
    // ... other overrides
});
```

## Real-World Example: Complete Button Setup

From `src/scenes/Level.js`:

```javascript
import ButtonManager from '../services/ui/ButtonManager.js';
import ButtonHelper from '../utils/ui/factory/ButtonHelper.js';

create() {
    // 1. Initialize ButtonManager
    this.buttonManager = new ButtonManager(this);

    // 2. Define button configurations
    // Uses ButtonFactory defaults: heightPercent, cornerRadius, position, origin, iconScale, textScale
    const buttonConfigs = [
        {
            label: 'soundButton',
            buttonType: 'icon',
            icon: 'icon_sound_on_128',
            iconLabel: 'soundIcon',
            aspectRatio: 1.0
        },
        {
            label: 'infoButton',
            buttonType: 'icon',
            icon: 'icon_info_128',
            iconLabel: 'infoIcon',
            aspectRatio: 1.0
        },
        {
            label: 'dealButton',
            buttonType: 'text',
            text: 'Deal',
            aspectRatio: 2.0
        }
    ];

    // 3. Define onClick callbacks
    const onClickCallbacks = {
        soundButton: () => {
            console.log('Sound button clicked!');
            this.audioService.toggleMute();
        },
        infoButton: () => {
            console.log('Info button clicked!');
            this.showInfoModal();
        },
        dealButton: () => {
            console.log('Deal button clicked!');
            this.dealCards();
        }
    };

    // 4. Create all buttons with relative positioning
    // heightPercent, cornerRadius, position, origin, iconScale, textScale use ButtonFactory defaults
    // Can be overridden here if needed
    const buttonResults = ButtonHelper.createButtonLayout(this, buttonConfigs, {
        anchor: 'center',
        verticalPosition: 'bottom',
        insetY: 20,
        buttonSpacingPercent: 0.1, // 10% of button height
        // heightPercent: 0.1,      // Optional: override default (uses GameConfig.ui.DEFAULT_HEIGHT_PERCENT if not specified)
        // cornerRadius: 0.3,       // Optional: override default (uses GameConfig.ui.DEFAULT_CORNER_RADIUS if not specified)
        useNineSlice: false,        // Use programmatic buttons
        origin: { x: 0.5, y: 1.0 }, // Override default origin for bottom-center positioning
        // iconScale: 0.8,          // Optional: override default (uses DEFAULT_ICON_SCALE if not specified)
        // textScale: 0.5           // Optional: override default (uses DEFAULT_TEXT_SCALE if not specified)
    });

    // 5. Store button references if needed
    if (buttonResults.length > 0) {
        const soundButtonResult = buttonResults.find(r => r.label === 'soundButton');
        if (soundButtonResult && soundButtonResult.content) {
            this.soundIcon = soundButtonResult.content;
        }
    }

    // 6. Emit theme event (applies colors via script nodes)
    if (this.themeData) {
        this.events.emit("onGameInitalized");
        
        // 7. Register buttons with ButtonManager (after theme applies)
        this.time.delayedCall(50, () => {
            ButtonHelper.registerButtonsWithDefaults(
                this.buttonManager,
                buttonResults,
                onClickCallbacks
            );
        });
    }
}
```

## Advanced Usage

### Finding Existing Buttons

Use `ButtonHelper.findOrCreateButton()` to handle buttons that might exist in scene files:

```javascript
const buttonResult = ButtonHelper.findOrCreateButton(
    this,
    'soundButton',
    {
        label: 'soundButton',
        buttonType: 'icon',
        icon: 'icon_sound_on_128',
        iconLabel: 'soundIcon',
        aspectRatio: 1.0,
        position: { x: 0, y: -124 }
    },
    1.0,              // defaultStartScale
    leftCornerAnchor  // parentContainer (optional)
);

if (buttonResult) {
    // Button found or created
    leftCornerAnchor.add(buttonResult.container);
    
    // Set up click handler
    // Note: For ButtonManager, use registerButton() instead
    if (buttonResult.nineslice) {
        buttonResult.nineslice.on('pointerdown', () => {
            // Handle click (9-slice only)
        });
    }
    // For programmatic buttons, use buttonResult.background
}
```

### Per-Button Config Overrides

Override ButtonManager defaults for specific buttons:

```javascript
const perButtonConfigs = {
    soundButton: {
        hoverScale: 1.1,      // Larger hover effect
        clickScale: 0.9       // More pronounced click effect
    },
    dealButton: {
        hoverBrightness: 0.3, // Brighter hover
        pressDarkness: 0.3    // Darker press
    }
};

ButtonHelper.registerButtonsWithDefaults(
    this.buttonManager,
    buttonResults,
    onClickCallbacks,
    perButtonConfigs  // Per-button overrides
);
```

### Disabling Buttons

Enable/disable buttons dynamically:

```javascript
// Disable button
this.buttonManager.setButtonEnabled('soundButton', false);

// Enable button
this.buttonManager.setButtonEnabled('soundButton', true);
```

### Removing Buttons

Remove buttons from ButtonManager:

```javascript
// Remove single button
this.buttonManager.removeButton('soundButton');

// Remove all buttons
this.buttonManager.removeAllButtons();
```

## Phaser Editor Compatibility

### Scene File Definitions

Buttons can be defined in Phaser Editor scene files (`.scene` files) and will be automatically detected:

1. **Define in Editor**: Create button structure in Phaser Editor
2. **Detect in Code**: `ButtonHelper.findOrCreateButton()` finds existing buttons
3. **Hybrid Approach**: Use Editor for visual design, code for runtime creation

### Label Naming Convention

The system follows Phaser Editor naming conventions:

- **Container Label**: `{label}` (e.g., `"soundButton"`)
- **NineSlice Label**: `{label}Btn_Main` (e.g., `"soundBtn_Main"`)
- **Icon Label**: `{iconLabel}` if provided, or uses texture key

### Finding Buttons from Scene Files

When buttons exist in scene files, `ButtonHelper.findOrCreateButton()` automatically:
- Checks `scene[label]` (class property)
- Checks `scene.children.list` (scene children)
- Checks `parentContainer.list` (if parentContainer provided)
- Constructs result object if found
- Creates new button if not found

## Best Practices

1. **Use ButtonHelper for DRY code**: Prefer `createButtonLayout()` over manual button creation
2. **Define configs in arrays**: Keep button configurations organized and easy to modify
3. **Use default configs**: Set ButtonManager defaults once, override only when needed
4. **Emit theme event after creation**: Ensure buttons are created before `"onGameInitalized"` is emitted
5. **Register after theme applies**: Use delayed call to register buttons after theme colors are applied
6. **Store icon references**: Use `iconLabel` or manually store `result.content` for dynamic updates
7. **Use ButtonManager for interactions**: Prefer ButtonManager over manual event handlers
8. **Choose button type**: Use programmatic buttons (default) for gradients and rounded corners, 9-slice for legacy texture-based buttons
9. **Use heightPercent for programmatic**: Set button size via `heightPercent` instead of `startScale` for programmatic buttons
10. **Enable theme support for 9-slice**: Keep `themeSupport: true` for 9-slice buttons (programmatic buttons tint directly)

## API Reference

### ButtonFactory

#### `ButtonFactory.createButton(scene, config)`

Creates a standardized button structure.

**Parameters:**
- `scene` (Phaser.Scene): The Phaser scene instance
- `config` (Object): Button configuration object

**Returns:** `{container, background|nineslice, content, label, secondaryContent?}`
- `background`: Sprite (for programmatic buttons)
- `nineslice`: NineSlice (for 9-slice buttons)

#### `ButtonFactory.findButtonInContainer(parentContainer, label)`

Finds a button container within a parent container by label.

**Parameters:**
- `parentContainer` (Phaser.GameObjects.Container): Parent container to search
- `label` (string): Button label to find

**Returns:** `Phaser.GameObjects.Container | null`

### ButtonHelper

#### `ButtonHelper.findOrCreateButton(scene, label, config, defaultStartScale, parentContainer)`

Finds an existing button or creates a new one.

**Parameters:**
- `scene` (Phaser.Scene): Phaser scene instance
- `label` (string): Button label/identifier
- `config` (Object): Button configuration for ButtonFactory.createButton()
- `defaultStartScale` (number, optional): Default startScale if button exists from scene file. Default: `1.0`
- `parentContainer` (Phaser.GameObjects.Container, optional): Parent container to search within

**Returns:** `{container, background|nineslice, content, label} | null`
- `background`: Sprite (for programmatic buttons)
- `nineslice`: NineSlice (for 9-slice buttons)

#### `ButtonHelper.createButtonLayout(scene, buttonConfigs, layoutOptions)`

Creates multiple buttons with relative positioning.

**Parameters:**
- `scene` (Phaser.Scene): Phaser scene instance
- `buttonConfigs` (Array<Object>): Array of button configurations
- `layoutOptions` (Object, optional): Layout configuration

**Returns:** `Array<Object>` Array of button result objects

#### `ButtonHelper.registerButtonsWithDefaults(buttonManager, buttonResults, onClickCallbacks, perButtonConfigs)`

Registers multiple buttons with ButtonManager using default config.

**Parameters:**
- `buttonManager` (ButtonManager): ButtonManager instance
- `buttonResults` (Array<Object>): Array of button result objects
- `onClickCallbacks` (Object): Map of button labels to onClick callbacks `{ label: onClick }`
- `perButtonConfigs` (Object, optional): Optional per-button config overrides

### ButtonManager

#### `new ButtonManager(scene, defaultConfig)`

Creates a new ButtonManager instance.

**Parameters:**
- `scene` (Phaser.Scene): Phaser scene instance
- `defaultConfig` (Object, optional): Default configuration for all buttons

#### `buttonManager.registerButton(buttonResult, config)`

Registers a button for interaction management.

**Parameters:**
- `buttonResult` (Object): Result from ButtonFactory.createButton()
- `config` (Object): Button configuration with `onClick` callback and optional overrides

**Returns:** `string` Button ID

#### `buttonManager.setButtonEnabled(buttonId, enabled)`

Enable/disable a button.

**Parameters:**
- `buttonId` (string): Button ID
- `enabled` (boolean): Enable or disable

#### `buttonManager.removeButton(buttonId)`

Remove a button from management.

**Parameters:**
- `buttonId` (string): Button ID

#### `buttonManager.removeAllButtons()`

Remove all buttons from management.

#### `buttonManager.destroy()`

Clean up service (call when scene is destroyed).

## See Also

- [Theme System](../themes/theme_system.md) - How theme colors are applied to buttons
- [Layout Manager](./layout_manager_system.md) - How buttons are positioned in the UI

