# Widget System

## Overview

The Widget System provides a comprehensive solution for creating styled UI widgets with fill layers, text areas, buttons, and stroke layers. It consists of two core components:

- **WidgetFactory**: Creates complete widgets with all layers (fill, textArea, buttons, stroke)
- **TextAreaFactory**: Creates reusable text areas with title and value fields (used by WidgetFactory)

The system integrates seamlessly with the theme system to automatically style all widget components, and features auto-sizing width based on content.

## System Architecture

### Component Overview

The widget system follows a clear workflow from creation to display:

```mermaid
flowchart TD
    A[SceneCreate] --> B[InitializeWidgetFactory]
    B --> C[DefineWidgetConfig]
    C --> D[WidgetFactoryCreateWidget]
    D --> E[CreateTextArea]
    E --> F[TextAreaFactoryCreateTextArea]
    F --> G[CreateTitleAndValueFields]
    G --> H[ApplyThemeStyling]
    H --> I[CalculateTextAreaWidth]
    I --> J[CreateButtons]
    J --> K[ButtonFactoryCreateButton]
    K --> L[CreateFillLayer]
    L --> M[ApplyFillThemeStyling]
    M --> N[CreateStrokeLayer]
    N --> O[ApplyStrokeThemeStyling]
    O --> P[CalculateWidgetWidth]
    P --> Q[PositionElements]
    Q --> R[AddToContainer]
    R --> S[RegisterButtonsWithButtonManager]
    S --> T[WidgetReady]
```

### Component Responsibilities

**WidgetFactory**:
- Creates complete widget structure (Container, Fill Layer, TextArea, Buttons, Stroke Layer)
- Auto-sizes widget width based on content (buttons + padding + textArea + padding + buttons)
- Manages layer ordering and positioning
- Integrates with TextAreaFactory and ButtonFactory
- Applies theme styling to all layers

**TextAreaFactory**:
- Creates text areas with title and value fields
- Calculates dynamic width based on longest text field
- Applies theme styling to text fields
- Supports percentage-based font sizing

### Widget Structure

Widgets are composed of multiple layers in a specific order:

```
Container (widget container)
├── Graphics (bgFill - fill layer, depth: 0)
├── Container (leftButton - if exists)
│   └── Button structure (from ButtonFactory)
├── Container (textArea.container)
│   ├── Text (titleField)
│   └── Text (valueField)
├── Container (rightButton - if exists)
│   └── Button structure (from ButtonFactory)
└── Graphics (bgStroke - stroke layer, depth: 20)
```

**Layer Order** (bottom to top):
1. `bgFill` - Fill layer (base, depth: 0)
2. `leftButton` - Left button container (if exists)
3. `textArea.container` - Text area container
4. `rightButton` - Right button container (if exists)
5. `bgStroke` - Stroke layer (top, depth: 20)

## Component Details

### WidgetFactory

**Location**: `src/utils/ui/factory/WidgetFactory.js`

**Purpose**: Creates complete widgets with all layers styled by the theme system.

**Key Features**:
- Auto-sizing width based on content
- Fill layer styled by `themeData.widgets.fill` (accessed from `scene.themeData` automatically)
- Stroke layer styled by `themeData.widgets.stroke` (accessed from `scene.themeData` automatically)
- TextArea created via TextAreaFactory (accesses `scene.themeData` automatically)
- Buttons created via ButtonFactory (accesses `scene.themeData` automatically)
- All layers use the same `cornerRadius` for consistency
- Padding controlled by `paddingPercent` (defaults to `WidgetFactory.DEFAULT_PADDING_PERCENT` = 0.1 = 10%)

**Static Constants** (configurable defaults):
- `DEFAULT_PADDING_PERCENT` = `0.1` - Default padding as 10% of widget height

**Main Method**: `createWidget(config)`

**Returns**: `{widget, bgFill, bgStroke, textArea, leftButton, rightButton, width, height}`

### TextAreaFactory

**Location**: `src/utils/ui/factory/TextAreaFactory.js`

**Purpose**: Creates reusable text areas with title and value fields.

**Key Features**:
- Dynamic width calculation based on longest text field
- Theme-controlled `fontFamily` and `color` from `themeData.textAreas.title` and `themeData.textAreas.value`
- Percentage-based font sizes relative to textArea height
- Uses `FontUtils.getSafeFontFamilySync()` for font fallback
- Text fields positioned vertically within container

**Main Method**: `createTextArea(scene, config)`

**Returns**: `{container, titleField, valueField, width, height}`

## Theme System Integration

### How Theme Styling Works

The widget system integrates seamlessly with the theme system:

1. **Fill Layer**: Styled by `themeData.widgets.fill.color` and `themeData.widgets.fill.alpha`
2. **Stroke Layer**: Styled by `themeData.widgets.stroke.color`, `alpha`, and `width`
3. **TextArea**: Styled by `themeData.textAreas.title` and `themeData.textAreas.value` (fontFamily and color)
4. **Buttons**: Styled by `themeData.buttons` (color, contentColor, fontFamily)

### Theme Color Application Flow

```
Theme JSON File
    └─> widgets.fill
        ├─> color (#000000)
        └─> alpha (1.0)
            └─> Applied to bgFill Graphics fillStyle()
                └─> Creates widget background fill

    └─> widgets.stroke
        ├─> color (#a30c9a)
        ├─> alpha (0.8)
        └─> width (4)
            └─> Applied to bgStroke Graphics lineStyle()
                └─> Creates widget stroke border

    └─> textAreas.title
        ├─> fontFamily (Lato-Bold)
        └─> color (#b2d5ff)
            └─> Applied to titleField Text
                └─> Creates styled title text

    └─> textAreas.value
        ├─> fontFamily (Lato-Bold)
        └─> color (#ffffff)
            └─> Applied to valueField Text
                └─> Creates styled value text

    └─> buttons
        ├─> color (#5700b9)
        ├─> contentColor (#ffffff)
        └─> fontFamily (Lato-Bold)
            └─> Applied to widget buttons via ButtonFactory
                └─> Creates styled buttons
```

### Theme File Structure

Theme files define widget styling in multiple sections:

```json
{
  "widgets": {
    "fill": {
      "color": "#000000",
      "alpha": 1.0
    },
    "stroke": {
      "color": "#a30c9a",
      "alpha": 0.8,
      "width": 4
    }
  },
  "textAreas": {
    "title": {
      "fontFamily": "Lato-Bold",
      "color": "#b2d5ff"
    },
    "value": {
      "fontFamily": "Lato-Bold",
      "color": "#ffffff"
    }
  },
  "buttons": {
    "color": "#5700b9",
    "contentColor": "#ffffff",
    "fontFamily": "Lato-Bold"
  }
}
```

### Theme Application Timing

Theme styling is applied during widget creation:

1. **TextArea creation**: Theme colors and fonts applied immediately (TextAreaFactory accesses `scene.themeData` automatically)
2. **Button creation**: Theme colors applied via ButtonFactory (programmatic buttons tint directly, accesses `scene.themeData` automatically)
3. **Fill layer creation**: Theme color and alpha applied to Graphics fillStyle() (WidgetFactory accesses `scene.themeData` automatically)
4. **Stroke layer creation**: Theme color, alpha, and width applied to Graphics lineStyle() (WidgetFactory accesses `scene.themeData` automatically)

**Important**: All theme styling happens during creation - no script nodes or events needed. All factories (WidgetFactory, TextAreaFactory, and ButtonFactory) access `themeData` from `scene.themeData` automatically.

## Complete Workflow

### Step 1: Initialize WidgetFactory

Create a WidgetFactory instance in your scene's `create()` method:

```javascript
import WidgetFactory from '../utils/ui/factory/WidgetFactory.js';

create() {
    // UI factories use shared defaults from GameConfig.ui
    // DEFAULT_HEIGHT_PERCENT = 0.1 (10% of screen height)
    // DEFAULT_CORNER_RADIUS = 0.3 (30% of height)

    // Create WidgetFactory instance (uses DEFAULT_CORNER_RADIUS from GameConfig.ui)
    this.widgetFactory = new WidgetFactory(this);
}
```

### Step 2: Create Widget

Use `WidgetFactory.createWidget()` to create a complete widget:

```javascript
const betWidget = this.widgetFactory.createWidget({
    textArea: {
        titleText: 'Bet:',
        valueText: '5.00',
        titleFontSizePercent: 0.2,  // 20% of textArea height
        valueFontSizePercent: 0.5   // 50% of textArea height
    },
    buttons: {
        left: {
            text: '-',
            onClick: () => {
                console.log('Minus clicked');
                this.decreaseBet();
            }
        },
        right: {
            text: '+',
            onClick: () => {
                console.log('Plus clicked');
                this.increaseBet();
            }
        }
    }
    // Uses WidgetFactory defaults: paddingPercent = DEFAULT_PADDING_PERCENT (0.1 = 10%)
    // Uses shared defaults: heightPercent = GameConfig.ui.DEFAULT_HEIGHT_PERCENT, cornerRadius = GameConfig.ui.DEFAULT_CORNER_RADIUS
    // WidgetFactory accesses themeData from scene automatically (consistent with ButtonFactory and TextAreaFactory)
});
```

### Step 3: Position Widget

Position the widget on screen:

```javascript
if (betWidget && betWidget.widget) {
    betWidget.widget.x = this.scale.width / 2;  // Center horizontally
    betWidget.widget.y = this.scale.height - 150; // Position above bottom buttons
    betWidget.widget.setVisible(true);
}
```

### Step 4: Register Buttons with ButtonManager

Register widget buttons with ButtonManager for interaction management:

```javascript
import ButtonManager from '../services/ui/ButtonManager.js';

// Initialize ButtonManager (if not already done)
this.buttonManager = new ButtonManager(this);

// Register widget buttons
if (betWidget && this.themeData) {
    this.time.delayedCall(100, () => {
        if (betWidget.leftButton) {
            this.buttonManager.registerButton(betWidget.leftButton, {
                onClick: () => {
                    console.log('Minus clicked');
                    this.decreaseBet();
                }
            });
        }
        if (betWidget.rightButton) {
            this.buttonManager.registerButton(betWidget.rightButton, {
                onClick: () => {
                    console.log('Plus clicked');
                    this.increaseBet();
                }
            });
        }
    });
}
```

## Configuration Options

### WidgetFactory Configuration

#### Required Parameters
- **`textArea`** (Object): TextArea configuration (see TextAreaFactory)

#### Optional Parameters
- **`heightPercent`** (number): Widget height as percentage of screen height. Default: `GameConfig.ui.DEFAULT_HEIGHT_PERCENT` (0.1 = 10%)
  - Example: `0.1` = 10% of screen height
- **`cornerRadius`** (number): Corner radius for all layers. Default: `GameConfig.ui.DEFAULT_CORNER_RADIUS` (0.3 = 30% of height)
  - Multiplier (0-1): Percentage of widget height (e.g., `0.3` = 30% of height)
  - Absolute (>1): Pixel value (e.g., `10` = 10 pixels)
- **`buttons`** (Object): Button configuration
  - **`left`** (Object): Left button config `{text, onClick}`
  - **`right`** (Object): Right button config `{text, onClick}`
- **`paddingPercent`** (number): Padding as percentage of widget height. Default: `WidgetFactory.DEFAULT_PADDING_PERCENT` (0.1 = 10%)
  - Example: `0.1` = 10% of widget height

**Note**: `themeData` is accessed from `scene.themeData` automatically (consistent with ButtonFactory and TextAreaFactory), so it doesn't need to be passed as a parameter.

#### TextArea Configuration (within `textArea` object)
- **`titleText`** (string): Title text (e.g., 'Bet:')
- **`valueText`** (string): Value text (e.g., '5.00')
- **`titleFontSizePercent`** (number, optional): Title font size as % of textArea height. Default: `0.2` (20%)
- **`valueFontSizePercent`** (number, optional): Value font size as % of textArea height. Default: `0.5` (50%)

**Note**: `titleFontSizePercent` and `valueFontSizePercent` are optional and use TextAreaFactory defaults. You can omit them to use the defaults.

### TextAreaFactory Configuration

#### Required Parameters
- **`heightPercent`** (number): Height as percentage of screen height (e.g., `0.1` = 10%)
- **`themeData`** (Object): Theme data object for styling

#### Optional Parameters
- **`titleText`** (string): Title text. Default: `''`
- **`valueText`** (string): Value text. Default: `''`
- **`titleFontSizePercent`** (number): Title font size as % of textArea height. Default: `0.2` (20%)
- **`valueFontSizePercent`** (number): Value font size as % of textArea height. Default: `0.5` (50%)

## Auto-Sizing Width Calculation

Widgets automatically calculate their width based on content:

```
widgetWidth = leftButtonWidth + padding + textAreaWidth + padding + rightButtonWidth
```

Where:
- `leftButtonWidth`: Width of left button (square button = widget height)
- `padding`: `widgetHeight * paddingPercent`
- `textAreaWidth`: Dynamic width based on longest text field + padding
- `rightButtonWidth`: Width of right button (square button = widget height)

**Example**:
- Widget height: 192px (10% of 1920px screen)
- Left button: 192px (square)
- Padding: 19.2px (10% of 192px)
- TextArea: 150px (based on text content)
- Right button: 192px (square)
- **Total width**: 192 + 19.2 + 150 + 19.2 + 192 = **572.4px**

## Real-World Example: Complete Widget Setup

From `src/scenes/Level.js`:

```javascript
import WidgetFactory from '../utils/ui/factory/WidgetFactory.js';
import ButtonManager from '../services/ui/ButtonManager.js';

create() {
    // UI factories use shared defaults from GameConfig.ui
    // DEFAULT_HEIGHT_PERCENT = 0.1 (10% of screen height)
    // DEFAULT_CORNER_RADIUS = 0.3 (30% of height)

    // Initialize ButtonManager
    this.buttonManager = new ButtonManager(this);

    // Create WidgetFactory instance (uses DEFAULT_CORNER_RADIUS from GameConfig.ui)
    this.widgetFactory = new WidgetFactory(this);

    // Create bet widget
    // Uses WidgetFactory defaults: paddingPercent = DEFAULT_PADDING_PERCENT (0.1 = 10%)
    // Uses shared defaults: heightPercent = GameConfig.ui.DEFAULT_HEIGHT_PERCENT, cornerRadius = GameConfig.ui.DEFAULT_CORNER_RADIUS
    // WidgetFactory accesses themeData from scene automatically
    const betWidget = this.widgetFactory.createWidget({
        textArea: {
            titleText: 'Bet:',
            valueText: '5.00',
            titleFontSizePercent: 0.2,
            valueFontSizePercent: 0.5
        },
        buttons: {
            left: {
                text: '-',
                onClick: () => {
                    console.log('Minus clicked');
                    this.decreaseBet();
                }
            },
            right: {
                text: '+',
                onClick: () => {
                    console.log('Plus clicked');
                    this.increaseBet();
                }
            }
        }
    });

    // Position widget (center bottom, above other buttons)
    if (betWidget && betWidget.widget) {
        betWidget.widget.x = this.scale.width / 2;
        betWidget.widget.y = this.scale.height - 150;
        betWidget.widget.setVisible(true);
    }

    // Register widget buttons with ButtonManager
    if (betWidget && this.themeData) {
        this.time.delayedCall(100, () => {
            if (betWidget.leftButton) {
                this.buttonManager.registerButton(betWidget.leftButton, {
                    onClick: () => {
                        console.log('Minus clicked');
                        this.decreaseBet();
                    }
                });
            }
            if (betWidget.rightButton) {
                this.buttonManager.registerButton(betWidget.rightButton, {
                    onClick: () => {
                        console.log('Plus clicked');
                        this.increaseBet();
                    }
                });
            }
        });
    }
}
```

## Advanced Usage

### Creating Standalone TextAreas

TextAreas can be created independently (not just within widgets):

```javascript
import TextAreaFactory from '../utils/ui/factory/TextAreaFactory.js';

const textArea = TextAreaFactory.createTextArea(this, {
    titleText: 'Score:',
    valueText: '1,234',
    heightPercent: 0.08,  // 8% of screen height
    titleFontSizePercent: 0.2,
    valueFontSizePercent: 0.5
    // themeData is accessed from scene.themeData automatically (consistent with ButtonFactory)
});

// Position textArea
textArea.container.x = this.scale.width / 2;
textArea.container.y = 100;
this.add.existing(textArea.container);
```

### Updating TextArea Values

Update textArea values dynamically:

```javascript
// Update value text
betWidget.textArea.valueField.text = '10.00';

// Recalculate textArea width if needed
// (WidgetFactory doesn't auto-update width, but TextAreaFactory calculates it)
```

### Widgets Without Buttons

Create widgets with only textArea (no buttons):

```javascript
const balanceWidget = this.widgetFactory.createWidget({
    textArea: {
        titleText: 'Balance:',
        valueText: '$1,000.00',
        titleFontSizePercent: 0.2,
        valueFontSizePercent: 0.5
    }
    // No buttons config - widget will only have textArea
    // Uses WidgetFactory defaults: paddingPercent = DEFAULT_PADDING_PERCENT (0.1 = 10%)
    // Uses shared defaults: heightPercent = GameConfig.ui.DEFAULT_HEIGHT_PERCENT, cornerRadius = GameConfig.ui.DEFAULT_CORNER_RADIUS
    // WidgetFactory accesses themeData from scene automatically
});
```

### Widgets with Only One Button

Create widgets with only left or right button:

```javascript
const widget = this.widgetFactory.createWidget({
    textArea: {
        titleText: 'Value:',
        valueText: '100'
    },
    buttons: {
        right: {  // Only right button
            text: '+',
            onClick: () => this.increment()
        }
    }
    // Uses WidgetFactory defaults: paddingPercent = DEFAULT_PADDING_PERCENT (0.1 = 10%)
    // Uses shared defaults: heightPercent = GameConfig.ui.DEFAULT_HEIGHT_PERCENT, cornerRadius = GameConfig.ui.DEFAULT_CORNER_RADIUS
    // WidgetFactory accesses themeData from scene automatically
});
```

## Best Practices

1. **Use shared defaults**: UI factories use shared defaults from `GameConfig.ui` for consistency across all UI elements
2. **Consistent sizing**: Use the same `heightPercent` for widgets and their buttons
3. **Theme integration**: All factories (WidgetFactory, TextAreaFactory, ButtonFactory) access `themeData` from `scene.themeData` automatically - no need to pass it as a parameter
4. **Default padding**: Use `WidgetFactory.DEFAULT_PADDING_PERCENT` (0.1 = 10%) as the default padding - only override if you need different spacing
5. **Register buttons**: Always register widget buttons with ButtonManager for interaction management
6. **Position after creation**: Set widget position and visibility after creation
7. **Use paddingPercent**: Control spacing via `paddingPercent` rather than hardcoded pixel values (defaults to `WidgetFactory.DEFAULT_PADDING_PERCENT`)
8. **Dynamic text**: Update textArea values by modifying `textArea.valueField.text` directly
9. **Layer order**: WidgetFactory handles layer ordering automatically - don't manually reorder
10. **Auto-sizing**: Let WidgetFactory calculate width automatically based on content
11. **Font sizing**: Use percentage-based font sizes for responsive text that scales with widget height

## API Reference

### WidgetFactory

#### `new WidgetFactory(scene, cornerRadius)`

Creates a new WidgetFactory instance.

**Parameters:**
- `scene` (Phaser.Scene): Phaser scene instance
- `cornerRadius` (number, optional): Default corner radius. Default: `GameConfig.ui.DEFAULT_CORNER_RADIUS` (0.3)

#### `widgetFactory.createWidget(config)`

Creates a complete widget with all layers.

**Parameters:**
- `config` (Object): Widget configuration object

**Returns:** `{widget, bgFill, bgStroke, textArea, leftButton, rightButton, width, height}`

### TextAreaFactory

#### `TextAreaFactory.createTextArea(scene, config)`

Creates a text area with title and value fields.

**Parameters:**
- `scene` (Phaser.Scene): Phaser scene instance
- `config` (Object): TextArea configuration object

**Returns:** `{container, titleField, valueField, width, height}`

## See Also

- [Button System](./BUTTON_SYSTEM_GUIDE.md) - How widget buttons are created and styled
- [TextArea System](./TEXTAREA_SYSTEM_GUIDE.md) - Detailed TextAreaFactory documentation
- [Theme System](../themes/theme_system.md) - How theme styling is applied to widgets

