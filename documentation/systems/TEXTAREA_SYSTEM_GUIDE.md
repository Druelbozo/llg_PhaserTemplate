# TextArea System

## Overview

The TextArea System provides a reusable solution for creating text areas with two text fields (title and value) that are styled by the theme system. TextAreas feature dynamic width calculation, percentage-based font sizing, and seamless theme integration.

The system consists of one core component:

- **TextAreaFactory**: Creates text areas with title and value fields, styled by the theme system

TextAreas can be used standalone or as part of widgets created by WidgetFactory.

## System Architecture

### Component Overview

The textArea system follows a clear workflow from creation to display:

```mermaid
flowchart TD
    A[SceneCreate] --> B[TextAreaFactoryCreateTextArea]
    B --> C[CalculateTextAreaHeight]
    C --> D[GetThemeStyling]
    D --> E[CreateTitleField]
    E --> F[ApplyTitleTheme]
    F --> G[CreateValueField]
    G --> H[ApplyValueTheme]
    H --> I[CalculateFontSizes]
    I --> J[PositionTextFields]
    J --> K[CalculateTextAreaWidth]
    K --> L[AddToContainer]
    L --> M[TextAreaReady]
```

### Component Responsibilities

**TextAreaFactory**:
- Creates text areas with two text fields (title and value)
- Calculates dynamic width based on longest text field
- Applies theme styling (fontFamily and color)
- Supports percentage-based font sizing relative to textArea height
- Uses font fallback system for reliable font loading

### TextArea Structure

TextAreas are composed of a container with two text fields:

```
Container (textArea container)
├── Text (titleField - top)
└── Text (valueField - bottom)
```

**Field Positioning**:
- `titleField`: Positioned above center (negative Y offset)
- `valueField`: Positioned below center (positive Y offset)
- Spacing: 15% of textArea height between fields
- Vertical offset: Controlled by `verticalPositionPercent`

## Component Details

### TextAreaFactory

**Location**: `src/utils/ui/TextAreaFactory.js`

**Purpose**: Creates reusable text areas with title and value fields, styled by the theme system.

**Key Features**:
- Dynamic width calculation based on longest text field
- Theme-controlled `fontFamily` and `color` from `themeData.textAreas.title` and `themeData.textAreas.value`
- Percentage-based font sizes relative to textArea height
- Uses `FontUtils.getSafeFontFamilySync()` for font fallback
- Text fields positioned vertically within container
- Automatic padding calculation (10% of height on each side)

**Main Method**: `createTextArea(scene, config)`

**Returns**: `{container, titleField, valueField, width, height}`

## Theme System Integration

### How Theme Styling Works

The textArea system integrates seamlessly with the theme system:

1. **Title Field**: Styled by `themeData.textAreas.title.fontFamily` and `themeData.textAreas.title.color`
2. **Value Field**: Styled by `themeData.textAreas.value.fontFamily` and `themeData.textAreas.value.color`

### Theme Color Application Flow

```
Theme JSON File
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
```

### Theme File Structure

Theme files define textArea styling in `textAreas`:

```json
{
  "textAreas": {
    "title": {
      "fontFamily": "Lato-Bold",
      "color": "#b2d5ff"
    },
    "value": {
      "fontFamily": "Lato-Bold",
      "color": "#ffffff"
    }
  }
}
```

**Note**: Only `fontFamily` and `color` are controlled by the theme system. Other attributes (fontSize, spacing, etc.) are controlled by TextAreaFactory parameters.

### Theme Application Timing

Theme styling is applied during textArea creation:

1. **Font family**: Retrieved from theme and passed through `FontUtils.getSafeFontFamilySync()` for fallback
2. **Color**: Applied directly to Text object via `setStyle()`
3. **No events needed**: All styling happens during creation

## Complete Workflow

### Step 1: Create TextArea

Use `TextAreaFactory.createTextArea()` to create a text area:

```javascript
import TextAreaFactory from '../utils/ui/TextAreaFactory.js';

const textArea = TextAreaFactory.createTextArea(this, {
    titleText: 'Bet:',
    valueText: '5.00',
    heightPercent: 0.1,              // 10% of screen height
    titleFontSizePercent: 0.2,       // 20% of textArea height
    valueFontSizePercent: 0.5,        // 50% of textArea height
    verticalPositionPercent: 0.0,      // Centered vertically
    themeData: this.themeData
});
```

### Step 2: Position TextArea

Position the textArea on screen:

```javascript
if (textArea && textArea.container) {
    textArea.container.x = this.scale.width / 2;  // Center horizontally
    textArea.container.y = 200;                    // Position vertically
    this.add.existing(textArea.container);
}
```

### Step 3: Update Values (Optional)

Update textArea values dynamically:

```javascript
// Update value text
textArea.valueField.text = '10.00';

// Update title text
textArea.titleField.text = 'Balance:';
```

## Configuration Options

### TextAreaFactory Configuration

#### Required Parameters
- **`heightPercent`** (number): Height as percentage of screen height (e.g., `0.1` = 10%)
- **`themeData`** (Object): Theme data object for styling

#### Optional Parameters
- **`titleText`** (string): Title text (e.g., 'Bet:'). Default: `''`
- **`valueText`** (string): Value text (e.g., '5.00'). Default: `''`
- **`titleFontSizePercent`** (number): Title font size as % of textArea height. Default: `0.2` (20%)
  - Example: If textArea height is 192px, title font size = 192 * 0.2 = 38.4px
- **`valueFontSizePercent`** (number): Value font size as % of textArea height. Default: `0.5` (50%)
  - Example: If textArea height is 192px, value font size = 192 * 0.5 = 96px
- **`verticalPositionPercent`** (number): Vertical offset as % of textArea height. Default: `0.0` (centered)
  - `0.0` = centered vertically
  - `0.1` = 10% down from center
  - `-0.1` = 10% up from center

## Width Calculation

TextAreas automatically calculate their width based on content:

```
textAreaWidth = max(titleField.width, valueField.width) + (padding * 2)
```

Where:
- `titleField.width`: Width of title text
- `valueField.width`: Width of value text
- `padding`: 10% of textArea height (on each side)

**Example**:
- TextArea height: 192px (10% of 1920px screen)
- Title text width: 80px
- Value text width: 120px
- Padding: 19.2px (10% of 192px) on each side
- **Total width**: max(80, 120) + (19.2 * 2) = 120 + 38.4 = **158.4px**

## Font Sizing

Font sizes are calculated as percentages of textArea height:

### Title Font Size
```
titleFontSize = textAreaHeight * titleFontSizePercent
```

**Example**:
- TextArea height: 192px
- `titleFontSizePercent`: 0.2 (20%)
- **Title font size**: 192 * 0.2 = **38.4px** (rounded to 38px)

### Value Font Size
```
valueFontSize = textAreaHeight * valueFontSizePercent
```

**Example**:
- TextArea height: 192px
- `valueFontSizePercent`: 0.5 (50%)
- **Value font size**: 192 * 0.5 = **96px**

## Vertical Positioning

Text fields are positioned vertically within the container:

### Default Positioning (verticalPositionPercent = 0.0)
```
spacing = textAreaHeight * 0.15  // 15% of height between fields
titleField.y = -spacing / 2      // Above center
valueField.y = spacing / 2       // Below center
```

### With Vertical Offset (verticalPositionPercent = 0.1)
```
spacing = textAreaHeight * 0.15
offset = textAreaHeight * 0.1    // 10% down from center
titleField.y = -spacing / 2 + offset
valueField.y = spacing / 2 + offset
```

**Example** (textArea height = 192px):
- Default: titleField at -14.4px, valueField at +14.4px
- With 0.1 offset: titleField at +4.8px, valueField at +33.6px

## Real-World Examples

### Example 1: Standalone TextArea

Create a textArea independently:

```javascript
import TextAreaFactory from '../utils/ui/TextAreaFactory.js';

create() {
    const textArea = TextAreaFactory.createTextArea(this, {
        titleText: 'Score:',
        valueText: '1,234',
        heightPercent: 0.08,  // 8% of screen height
        titleFontSizePercent: 0.2,
        valueFontSizePercent: 0.5,
        verticalPositionPercent: 0.0,
        themeData: this.themeData
    });

    // Position textArea
    textArea.container.x = this.scale.width / 2;
    textArea.container.y = 100;
    this.add.existing(textArea.container);
}
```

### Example 2: TextArea in Widget

TextAreas are automatically created when using WidgetFactory:

```javascript
import WidgetFactory from '../services/ui/WidgetFactory.js';

const widget = this.widgetFactory.createWidget({
    widgetType: 'bet',
    textArea: {
        titleText: 'Bet:',
        valueText: '5.00',
        titleFontSizePercent: 0.2,
        valueFontSizePercent: 0.5,
        verticalPositionPercent: 0.0
    },
    // ... other widget config
    themeData: this.themeData
});

// Access textArea from widget result
const textArea = widget.textArea;
```

### Example 3: Dynamic Value Updates

Update textArea values dynamically:

```javascript
// Update value text
betWidget.textArea.valueField.text = '10.00';

// Update title text
betWidget.textArea.titleField.text = 'Balance:';

// Note: Width doesn't auto-update - if text becomes longer,
// you may need to recreate the textArea or adjust widget width
```

### Example 4: Custom Font Sizing

Use custom font size percentages:

```javascript
const textArea = TextAreaFactory.createTextArea(this, {
    titleText: 'Level:',
    valueText: '5',
    heightPercent: 0.1,
    titleFontSizePercent: 0.15,  // Smaller title (15% of height)
    valueFontSizePercent: 0.6,   // Larger value (60% of height)
    themeData: this.themeData
});
```

## Advanced Usage

### Custom Text Styling

Access text fields directly for custom styling:

```javascript
const textArea = TextAreaFactory.createTextArea(this, {
    titleText: 'Bet:',
    valueText: '5.00',
    heightPercent: 0.1,
    themeData: this.themeData
});

// Apply custom styles after creation
textArea.titleField.setStroke('#000000', 2);  // Add stroke
textArea.valueField.setShadow(2, 2, '#000000', 2);  // Add shadow
```

### Responsive Font Sizing

Font sizes automatically scale with textArea height:

```javascript
// Small textArea (5% of screen height)
const smallTextArea = TextAreaFactory.createTextArea(this, {
    titleText: 'Small:',
    valueText: '100',
    heightPercent: 0.05,  // 5% of screen
    titleFontSizePercent: 0.2,
    valueFontSizePercent: 0.5,
    themeData: this.themeData
});
// Title: 19.2px, Value: 48px (on 1920px screen)

// Large textArea (15% of screen height)
const largeTextArea = TextAreaFactory.createTextArea(this, {
    titleText: 'Large:',
    valueText: '100',
    heightPercent: 0.15,  // 15% of screen
    titleFontSizePercent: 0.2,
    valueFontSizePercent: 0.5,
    themeData: this.themeData
});
// Title: 57.6px, Value: 144px (on 1920px screen)
```

### Vertical Positioning Adjustments

Adjust vertical position for different layouts:

```javascript
// Position textArea higher (10% up from center)
const textArea = TextAreaFactory.createTextArea(this, {
    titleText: 'Bet:',
    valueText: '5.00',
    heightPercent: 0.1,
    verticalPositionPercent: -0.1,  // 10% up
    themeData: this.themeData
});

// Position textArea lower (10% down from center)
const textArea2 = TextAreaFactory.createTextArea(this, {
    titleText: 'Balance:',
    valueText: '$1,000',
    heightPercent: 0.1,
    verticalPositionPercent: 0.1,  // 10% down
    themeData: this.themeData
});
```

## Best Practices

1. **Use percentage-based sizing**: Always use `heightPercent` for responsive textAreas
2. **Consistent font sizing**: Use the same `titleFontSizePercent` and `valueFontSizePercent` across similar textAreas
3. **Theme integration**: Always pass `themeData` to ensure proper styling
4. **Dynamic updates**: Update text values by modifying `textArea.valueField.text` directly
5. **Width calculation**: Let TextAreaFactory calculate width automatically based on content
6. **Font fallback**: Trust `FontUtils.getSafeFontFamilySync()` to handle font loading
7. **Vertical positioning**: Use `verticalPositionPercent` for fine-tuning, default `0.0` works for most cases
8. **Container access**: Use `textArea.container` to position the entire textArea
9. **Field access**: Use `textArea.titleField` and `textArea.valueField` for individual field updates
10. **Standalone vs. Widget**: Use standalone textAreas for simple displays, use WidgetFactory for complete widgets with buttons

## API Reference

### TextAreaFactory

#### `TextAreaFactory.createTextArea(scene, config)`

Creates a text area with title and value fields.

**Parameters:**
- `scene` (Phaser.Scene): Phaser scene instance
- `config` (Object): TextArea configuration object
  - `titleText` (string, optional): Title text. Default: `''`
  - `valueText` (string, optional): Value text. Default: `''`
  - `heightPercent` (number, required): Height as percentage of screen height
  - `titleFontSizePercent` (number, optional): Title font size as % of textArea height. Default: `0.2`
  - `valueFontSizePercent` (number, optional): Value font size as % of textArea height. Default: `0.5`
  - `verticalPositionPercent` (number, optional): Vertical offset as % of textArea height. Default: `0.0`
  - `themeData` (Object, required): Theme data object for styling

**Returns:** `{container, titleField, valueField, width, height}`
- `container` (Phaser.GameObjects.Container): Container holding both text fields
- `titleField` (Phaser.GameObjects.Text): Title text object
- `valueField` (Phaser.GameObjects.Text): Value text object
- `width` (number): Calculated textArea width
- `height` (number): TextArea height

## Return Object Properties

### Container
- **Type**: `Phaser.GameObjects.Container`
- **Label**: `'textArea'`
- **Children**: `[titleField, valueField]`
- **Position**: Set by caller after creation
- **Dimensions**: `width` and `height` properties set for reference

### Title Field
- **Type**: `Phaser.GameObjects.Text`
- **Origin**: `(0.5, 0.5)` (centered)
- **Position**: Relative to container center (negative Y offset)
- **Styling**: Controlled by `themeData.textAreas.title`

### Value Field
- **Type**: `Phaser.GameObjects.Text`
- **Origin**: `(0.5, 0.5)` (centered)
- **Position**: Relative to container center (positive Y offset)
- **Styling**: Controlled by `themeData.textAreas.value`

## See Also

- [Widget System](./WIDGET_SYSTEM_GUIDE.md) - How textAreas are used in widgets
- [Button System](./BUTTON_SYSTEM_GUIDE.md) - How buttons are created and styled
- [Font System](./FONT_SYSTEM_GUIDE.md) - How fonts are loaded and managed
- [Theme System](../themes/theme_system.md) - How theme styling is applied

