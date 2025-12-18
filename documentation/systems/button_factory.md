# Button Factory System

## Overview

The `ButtonFactory` is a utility class that creates standardized, reusable button structures for the game's UI. It provides a DRY (Don't Repeat Yourself) approach to button creation, ensuring consistency across the codebase while maintaining compatibility with Phaser Editor.

### Key Features

- **Icon Buttons**: Create buttons with image icons (e.g., sound, info buttons)
- **Text Buttons**: Create buttons with text labels (e.g., "Buy", "Play")
- **Theme Support**: Automatic integration with the theme color system
- **Size Presets**: Pre-configured "small" and "large" button sizes
- **Phaser Editor Compatible**: Buttons can be defined in scene files or created at runtime
- **Flexible**: Supports custom hit areas, positions, and styles

## Architecture

### Button Structure

Each button created by the factory consists of:

```
Container (button container)
├── NineSlice (Btn_Main texture - tintable background)
│   └── Script Nodes (theme support)
│       └── OnAwake → OnEvent → setThemeColor
└── Content
    ├── Image (for icon buttons)
    └── OR Text (for text buttons)
```

### Component Details

1. **Container**: The outer container that holds all button elements. Positioned relative to its parent.
2. **NineSlice Background**: Uses the `Btn_Main` texture, which can be tinted by the theme system.
3. **Script Nodes**: Automatic theme color support via `OnAwake` → `OnEvent` → `setThemeColor` chain.
4. **Content**: Either an icon image or text label, depending on button type.

## Usage

### Basic Import

```javascript
import ButtonFactory from '../utils/ui/ButtonFactory.js';
```

### Creating an Icon Button

Icon buttons display an image icon. Commonly used for actions like sound, info, settings, etc.

```javascript
const soundButtonResult = ButtonFactory.createButton(this, {
    label: 'soundButton',
    buttonType: 'icon',
    icon: 'icon_sound_on_128',
    iconLabel: 'soundIcon',  // Optional: store reference on scene for CLASS scope
    iconScale: 0.75,
    size: 'small',
    position: { x: 0, y: -124 },
    themeSupport: true
});

const soundButton = soundButtonResult.container;
const soundBtn_Main = soundButtonResult.nineslice;
const soundIcon = soundButtonResult.content;
```

### Creating a Text Button

Text buttons display text labels. Useful for actions like "Buy", "Play", "Reset", etc.

```javascript
const buyButtonResult = ButtonFactory.createButton(this, {
    label: 'buyButton',
    buttonType: 'text',
    text: 'BUY',
    size: 'large',
    position: { x: 0, y: -124 },
    themeSupport: true
});

const buyButton = buyButtonResult.container;
const buyBtn_Main = buyButtonResult.nineslice;
const buyButtonText = buyButtonResult.content;
```

### Text Button with Secondary Text

You can add a secondary line of text below the main text:

```javascript
const betButtonResult = ButtonFactory.createButton(this, {
    label: 'betButton',
    buttonType: 'text',
    text: 'BET',
    secondaryText: '$10',
    size: 'large',
    position: { x: 0, y: -124 },
    themeSupport: true
});

// Access secondary text via result.secondaryContent
const secondaryText = betButtonResult.secondaryContent;
```

### Finding Existing Buttons

Use `findButtonInContainer()` to check if a button already exists (useful when buttons might be defined in scene files):

```javascript
// Check if button exists in parent container
let soundButton = ButtonFactory.findButtonInContainer(leftCornerAnchor, 'soundButton');

if (!soundButton) {
    // Create button using factory
    const soundButtonResult = ButtonFactory.createButton(this, {
        label: 'soundButton',
        buttonType: 'icon',
        icon: 'icon_sound_on_128',
        iconScale: 0.75,
        size: 'small',
        position: { x: 0, y: -124 },
        themeSupport: true
    });
    soundButton = soundButtonResult.container;
    leftCornerAnchor.add(soundButton);
} else {
    // Button already exists from scene file, find its children
    const soundBtn_Main = soundButton.list.find(
        child => child.label === 'soundBtn_Main' && child.type === 'NineSlice'
    );
}
```

## Configuration Options

### Required Parameters

- **`label`** (string): Unique identifier for the button. Used for finding buttons and naming components.
- **`buttonType`** (`"icon"` | `"text"`): Type of button to create.

### Optional Parameters

#### Size and Position

- **`size`** (`"small"` | `"large"`): Button size preset. Default: `"small"`
  - **Small**: 130x100 hit area, 150x150 nineslice
  - **Large**: 300x150 hit area, 300x150 nineslice

- **`position`** (object): Button position `{x, y}` relative to parent. Default: `{x: 0, y: 0}`

- **`hitArea`** (object): Custom hit area override `{x, y, width, height}`. Uses size preset by default.

#### Icon Button Options

- **`icon`** (string): Texture key for icon image. Required for `buttonType: "icon"`

- **`iconScale`** (number): Scale factor for icon. Default: `0.75`

- **`iconLabel`** (string): Label for icon image. If provided, stores reference on scene for CLASS scope access:
  ```javascript
  // With iconLabel: 'soundIcon'
  this.soundIcon = soundButtonResult.content; // Already stored
  // Accessible as scene.soundIcon for CLASS scope
  ```

#### Text Button Options

- **`text`** (string): Text content. Required for `buttonType: "text"`

- **`textStyle`** (object): Custom Phaser TextStyle options. Merges with defaults:
  ```javascript
  // Default text style
  {
      align: "center",
      color: "#ffffffff",
      fontFamily: "Lato-Bold",
      fontSize: "40px" (small) or "60px" (large),
      fontStyle: "bold",
      stroke: "#000000ff"
  }
  ```

- **`secondaryText`** (string): Optional second line of text below main text

- **`secondaryTextStyle`** (object): Custom style for secondary text. Merges with defaults:
  ```javascript
  // Default secondary text style
  {
      color: "#ffffffff",
      fontFamily: "Lato-Bold",
      fontSize: "28px" (small) or "36px" (large),
      stroke: "#000000ff"
  }
  ```

#### Theme Support

- **`themeSupport`** (boolean): Whether to add theme color script nodes. Default: `true`
  - When enabled, automatically creates `OnAwake` → `OnEvent` → `setThemeColor` chain
  - Allows the button background (`Btn_Main` NineSlice) to be tinted by the theme system

## Return Value

The `createButton()` method returns an object with the following properties:

```javascript
{
    container: Phaser.GameObjects.Container,  // Button container
    nineslice: Phaser.GameObjects.NineSlice,  // Background nineslice (for event handlers)
    content: Phaser.GameObjects.Image | Phaser.GameObjects.Text,  // Icon or text
    label: string,  // Button label
    secondaryContent?: Phaser.GameObjects.Text  // Only present if secondaryText provided
}
```

### Common Usage Patterns

**Store references for event handlers:**
```javascript
const result = ButtonFactory.createButton(this, { /* config */ });
const button = result.container;
const nineslice = result.nineslice;  // Use this for click/hover handlers

nineslice.on('pointerdown', () => {
    // Handle click
});
```

**Store icon reference for dynamic updates:**
```javascript
const result = ButtonFactory.createButton(this, {
    label: 'soundButton',
    buttonType: 'icon',
    icon: 'icon_sound_on_128',
    iconLabel: 'soundIcon'  // Automatically stored as this.soundIcon
});

// Later, update icon texture
this.soundIcon.setTexture(this.isMuted ? 'icon_sound_off_128' : 'icon_sound_on_128');
```

## Theme System Integration

### How It Works

When `themeSupport: true` (default), the factory automatically creates a script node chain:

1. **OnAwake**: Attached to the nineslice, fires on scene awake
2. **OnEvent**: Listens for `"onGameInitalized"` event from `scene.events`
3. **setThemeColor**: Applies theme colors to both the button background and its content

This allows buttons to automatically change color when the theme changes.

### Theme Color Application

Buttons receive theme styling through two distinct color properties from the theme file:

#### 1. Button Background Color (`buttonColor`)

The `Btn_Main` NineSlice background is tinted using `theme.themeColors.buttonColor`:
- Applied via `setTint()` on the NineSlice
- Creates the button's background color
- Works with the `Btn_Main` texture to create a themed button appearance

#### 2. Button Content Color (`buttonContentColor`)

The button's content (icons and text) are styled using `theme.themeColors.buttonContentColor`:
- **Icons**: Applied via `setTintFill()` on Image children (replaces color completely, ideal for white icons)
- **Text**: Applied via `setStyle()` on Text children (preserves other text style properties like font, stroke, etc.)

#### Application Timing

Theme colors are applied when:
- The scene awakens
- The `"onGameInitalized"` event is emitted
- The theme system is initialized

#### Example Theme Color Structure

Theme files define button colors like this:

```json
{
  "themeColors": {
    "buttonColor": "#FF5733",           // Background color for button backing
    "buttonContentColor": "#FFFFFF"     // Color for icons and text
  }
}
```

#### Special Cases

- **Balance Container**: The balance container is excluded from `buttonContentColor` application to preserve its own styling
- **Container Detection**: The script automatically finds the button container to apply content colors to children, even if the script node is attached to the nineslice

### Complete Styling Flow

1. **Button Creation**: Factory creates button with `Btn_Main` NineSlice background
2. **Script Node Attachment**: `setThemeColor` script node attached to nineslice with `themeSupport: true`
3. **Theme Initialization**: Theme data loaded from theme JSON file
4. **Color Application**:
   - `buttonColor` → `Btn_Main` NineSlice (background)
   - `buttonContentColor` → Child Images (icons)
   - `buttonContentColor` → Child Text (labels)
5. **Result**: Fully themed button matching the current theme

### Disabling Theme Support

To disable theme support (not recommended unless you have a specific reason):

```javascript
const result = ButtonFactory.createButton(this, {
    label: 'customButton',
    buttonType: 'icon',
    icon: 'custom_icon',
    themeSupport: false  // Button won't respond to theme changes
});
```

When disabled, the button will not receive theme colors and will use default styling.

## Size Presets

### Small Button (Default)

- **Container Hit Area**: 130x100 pixels
- **NineSlice**: 150x150 pixels
- **NineSlice Borders**: Left: 40, Right: 42, Top: 35, Bottom: 35
- **Typical Use**: Icon buttons (sound, info, settings), compact UI elements

### Large Button

- **Container Hit Area**: 300x150 pixels
- **NineSlice**: 300x150 pixels
- **NineSlice Borders**: Left: 53, Right: 51, Top: 40, Bottom: 40
- **Typical Use**: Text buttons (Buy, Play, Reset), primary actions

### Custom Hit Area

You can override the hit area for custom button sizes:

```javascript
const result = ButtonFactory.createButton(this, {
    label: 'customButton',
    buttonType: 'icon',
    icon: 'custom_icon',
    size: 'small',  // Still uses small nineslice dimensions
    hitArea: {      // But custom hit area
        x: -100,
        y: -50,
        width: 200,
        height: 100
    }
});
```

## Phaser Editor Compatibility

### Scene File Definitions

Buttons created by the factory are compatible with Phaser Editor. You can:

1. **Define buttons in scene files**: Buttons defined in `.scene` files will be automatically detected by `findButtonInContainer()`

2. **Create buttons at runtime**: Buttons can be created programmatically using the factory

3. **Hybrid approach**: Use scene files for visual design in Phaser Editor, factory for runtime creation

### Label Naming Convention

The factory follows Phaser Editor naming conventions:

- **Container Label**: `{label}` (e.g., `"soundButton"`)
- **NineSlice Label**: `{label}Btn_Main` (e.g., `"soundBtn_Main"`)
- **Icon Label**: `{iconLabel}` if provided, or uses texture key

### Finding Buttons from Scene Files

When a button is defined in a scene file, use `findButtonInContainer()` to locate it:

```javascript
// Button exists in scene file
let button = ButtonFactory.findButtonInContainer(parentContainer, 'soundButton');

if (button) {
    // Find nineslice for event handlers
    const btn_Main = button.list.find(
        child => child.label === 'soundBtn_Main' && child.type === 'NineSlice'
    );
    
    // Find icon for updates
    const icon = button.list.find(
        child => child.type === 'Image' && child.texture?.key === 'icon_sound_on_128'
    );
}
```

## Event Handlers

### Adding Click Handlers

Attach event handlers to the nineslice (not the container) for consistent behavior:

```javascript
const result = ButtonFactory.createButton(this, { /* config */ });
const nineslice = result.nineslice;

// Click handler
nineslice.on('pointerdown', () => {
    // Handle click
    console.log('Button clicked!');
});

// Hover handlers
nineslice.on('pointerover', () => {
    // Handle hover enter
});

nineslice.on('pointerout', () => {
    // Handle hover exit
});
```

### Example: Sound Button with Toggle

```javascript
// Create button
const soundButtonResult = ButtonFactory.createButton(this, {
    label: 'soundButton',
    buttonType: 'icon',
    icon: 'icon_sound_on_128',
    iconLabel: 'soundIcon',
    iconScale: 0.75,
    size: 'small',
    position: { x: 0, y: -124 },
    themeSupport: true
});

const soundButton = soundButtonResult.container;
const soundBtn_Main = soundButtonResult.nineslice;
this.soundIcon = soundButtonResult.content;  // Store icon reference

// Add click handler
soundBtn_Main.on('pointerdown', () => {
    this.audioService.toggleMute();
    this._updateSoundIcon();
});

// Helper method to update icon
_updateSoundIcon() {
    const textureKey = this.audioService.isMuted() 
        ? 'icon_sound_off_128' 
        : 'icon_sound_on_128';
    this.soundIcon.setTexture(textureKey);
}
```

## Real-World Examples

### Example 1: Sound Button (Current Implementation)

From `src/scenes/Level.js`:

```javascript
let soundButton = ButtonFactory.findButtonInContainer(leftCornerAnchor, 'soundButton');
let soundBtn_Main;

if (!soundButton) {
    // Create soundButton using factory
    const soundButtonResult = ButtonFactory.createButton(this, {
        label: 'soundButton',
        buttonType: 'icon',
        icon: 'icon_sound_on_128',
        iconLabel: 'soundIcon',
        iconScale: 0.75,
        size: 'small',
        position: { x: 0, y: -124 },
        themeSupport: true
    });
    soundButton = soundButtonResult.container;
    soundBtn_Main = soundButtonResult.nineslice;
    this.soundIcon = soundButtonResult.content;
    leftCornerAnchor.add(soundButton);
} else {
    // Button exists from scene file, find its children
    soundBtn_Main = soundButton.list.find(
        child => child.label === 'soundBtn_Main' && child.type === 'NineSlice'
    );
    const soundIconChild = soundButton.list.find(
        child => (child.label === 'soundIcon' || child.texture?.key === 'icon_sound_on_128') 
            && child.type === 'Image'
    );
    if (soundIconChild) {
        this.soundIcon = soundIconChild;
    }
}

// Setup click handler
if (soundBtn_Main) {
    soundBtn_Main.on('pointerdown', () => {
        this.audioService.unlockAudio();
        this.audioService.toggleMute();
        this._updateSoundIcon();
    });
}
```

### Example 2: Info Button

```javascript
let infoButton = ButtonFactory.findButtonInContainer(leftCornerAnchor, 'infoButton');
let infoBtn_Main;

if (!infoButton) {
    const infoButtonResult = ButtonFactory.createButton(this, {
        label: 'infoButton',
        buttonType: 'icon',
        icon: 'icon_info_128',
        iconScale: 0.75,
        size: 'small',
        position: { x: 0, y: -124 },
        themeSupport: true
    });
    infoButton = infoButtonResult.container;
    infoBtn_Main = infoButtonResult.nineslice;
    leftCornerAnchor.add(infoButton);
} else {
    infoBtn_Main = infoButton.list.find(
        child => child.label === 'infoBtn_Main' && child.type === 'NineSlice'
    );
}

// Setup click handler
if (infoBtn_Main) {
    infoBtn_Main.on('pointerdown', () => {
        const modal = new Modal('gameInfo', gameInfoContent);
        modal.show();
    });
}
```

### Example 3: Text Button with Custom Style

```javascript
const playButtonResult = ButtonFactory.createButton(this, {
    label: 'playButton',
    buttonType: 'text',
    text: 'PLAY',
    size: 'large',
    position: { x: 0, y: -124 },
    textStyle: {
        color: '#FFD700',  // Gold color
        fontSize: '72px',
        stroke: '#000000',
        strokeThickness: 4
    },
    themeSupport: true
});

const playButton = playButtonResult.container;
const playBtn_Main = playButtonResult.nineslice;

playBtn_Main.on('pointerdown', () => {
    this.startGame();
});
```

## Best Practices

1. **Always use `findButtonInContainer()` first**: Check if button exists in scene file before creating programmatically

2. **Store icon references**: Use `iconLabel` or manually store `result.content` for dynamic icon updates

3. **Attach handlers to nineslice**: Use `result.nineslice` for event handlers, not the container

4. **Use size presets**: Prefer `"small"` or `"large"` over custom hit areas for consistency

5. **Enable theme support**: Keep `themeSupport: true` unless you have a specific reason to disable it

6. **Label naming**: Use descriptive labels that match your naming conventions (e.g., `soundButton`, `infoButton`)

## API Reference

### Static Methods

#### `ButtonFactory.createButton(scene, config)`

Creates a standardized button structure.

**Parameters:**
- `scene` (Phaser.Scene): The Phaser scene instance
- `config` (Object): Button configuration object

**Returns:** Object with `{container, nineslice, content, label, secondaryContent?}`

#### `ButtonFactory.findButtonInContainer(parentContainer, label)`

Finds a button container within a parent container by label.

**Parameters:**
- `parentContainer` (Phaser.GameObjects.Container): Parent container to search
- `label` (string): Button label to find

**Returns:** `Phaser.GameObjects.Container | null`

#### `ButtonFactory.createSceneDefinition(config, ...ids)`

Generates scene file JSON definition for a button (for manual scene file editing).

**Parameters:**
- `config` (Object): Button configuration (same as `createButton`)
- `...ids` (string, optional): UUIDs for button components (auto-generated if not provided)

**Returns:** Scene file JSON object

### Static Properties

#### `ButtonFactory.SIZE_PRESETS`

Object containing size preset configurations:
- `small`: Small button preset
- `large`: Large button preset

## See Also

- [Button HUD Layout System](./button_hud_layout_system.md) - How buttons are positioned and organized
- [Theme System](../themes/theme_system.md) - How theme colors are applied to buttons
- [Layout Manager](./layout_manager_system.md) - How buttons are positioned in the UI

