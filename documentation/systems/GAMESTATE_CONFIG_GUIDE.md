# GameStateManager and Config System

## Overview

The GameStateManager and Config System provides centralized configuration management and state management for game values (credits, balance, bet) with event-driven UI updates. The system consists of two core components:

- **GameConfig**: Centralized configuration utility for UI defaults and game values
- **GameStateManager**: State manager for game state (credits, balance, bet) with event-driven updates

The system integrates seamlessly with UI factories and enables reactive UI updates when game state changes.

## System Architecture

The GameStateManager and Config System follows a clear workflow from configuration to UI updates:

```mermaid
flowchart TD
    A[GameConfig.js] -->|Provides| B[UI Defaults]
    A -->|Provides| C[Game Config Values]
    B --> D[ButtonFactory]
    B --> E[WidgetFactory]
    B --> F[TextAreaFactory]
    C --> G[GameStateManager]
    G -->|Emits Events| H[Level Scene]
    H -->|Updates| I[betWidget TextArea]
    H -->|Updates| J[balanceTextArea]
    H -->|Controls| K[ButtonManager setButtonEnabled]
    L[+/- Buttons] -->|Calls| G[changeCredits]
    G -->|Calculates| M[currentBet = creditValueMinor * credits]
```

### Component Responsibilities

**GameConfig**:
- Provides centralized configuration values organized into sections
- UI defaults: `DEFAULT_HEIGHT_PERCENT`, `DEFAULT_CORNER_RADIUS`
- Game config: `TEST_BALANCE`, `MAX_CREDITS`, `STARTING_CREDITS`, `CREDIT_VALUE_MINOR`, `MIN_CREDITS`
- Single source of truth for all configuration values

**GameStateManager**:
- Manages game state (credits, balance, bet)
- Emits events when state changes
- Clamps credits between min/max values
- Automatically calculates bet based on credits
- Uses scene's event system for state change notifications

## Component Details

### GameConfig

**Location**: `src/utils/game/GameConfig.js`

**Purpose**: Centralized configuration utility for UI factories and game state.

**Structure**:
```javascript
export const GameConfig = {
    ui: {
        DEFAULT_HEIGHT_PERCENT: 0.1,    // 10% of screen height
        DEFAULT_CORNER_RADIUS: 0.3       // 30% of height
    },
    game: {
        TEST_BALANCE: 200000,            // $2,000.00 in pennies
        MAX_CREDITS: 5,                  // Maximum credits allowed
        STARTING_CREDITS: 5,             // Starting number of credits
        CREDIT_VALUE_MINOR: 100,         // $1.00 in pennies
        MIN_CREDITS: 1                   // Minimum credits (for clamping)
    }
};
```

**Key Features**:
- Organized into logical sections (`ui` and `game`)
- Single import for all configuration values
- Easy to extend with new sections
- Type-safe access via namespaced properties

### GameStateManager

**Location**: `src/services/game/GameStateManager.js`

**Purpose**: Manages game state (credits, balance, bet) with event-driven updates.

**Key Features**:
- Manages `currentCredits`, `currentBalance`, `currentBet`
- `changeCredits(delta)` method with automatic clamping
- Emits `'onStateChange'` event via scene's event system
- Automatically calculates bet when credits change
- Initializes from GameConfig values

**Main Methods**:
- `constructor(scene)` - Initialize with STARTING_CREDITS and TEST_BALANCE
- `changeCredits(delta)` - Change credits by delta, clamp, calculate bet, emit event
- `getState()` - Return current state object
- `setBalance(balance)` - Set balance directly (for future use)

**State Object**:
```javascript
{
    currentCredits: 5,        // Current number of credits (1-5)
    currentBalance: 200000,  // Current balance in pennies ($2,000.00)
    currentBet: 500          // Current bet in pennies ($5.00 = 5 credits * $1.00)
}
```

## Complete Workflow

### Step 1: Import GameConfig and GameStateManager

```javascript
import { GameConfig } from '../utils/game/GameConfig.js';
import GameStateManager from '../services/game/GameStateManager.js';
import { formatPenniesToDollars } from '../utils/ui/FormattingUtils.js';
```

### Step 2: Initialize GameStateManager

Create a GameStateManager instance in your scene's `create()` method:

```javascript
create() {
    // Initialize GameStateManager for game state management
    this.gameStateManager = new GameStateManager(this);
    
    // Set up event listener for state changes (uses scene's event system)
    this.events.on('onStateChange', (state) => this.updateUI(state));
}
```

### Step 3: Create UI Elements with GameConfig Values

Use GameConfig values when creating UI elements:

```javascript
// Create balance textArea with TEST_BALANCE
const balanceTextArea = TextAreaFactory.createTextArea(this, {
    titleText: 'Balance:',
    valueText: formatPenniesToDollars(GameConfig.game.TEST_BALANCE)
});
this.balanceTextArea = balanceTextArea;

// Create bet widget with starting bet value
const startingBet = GameConfig.game.CREDIT_VALUE_MINOR * GameConfig.game.STARTING_CREDITS;
const betWidget = this.widgetFactory.createWidget({
    textArea: {
        titleText: 'Bet:',
        valueText: formatPenniesToDollars(startingBet)
    },
    buttons: {
        left: { text: '-', onClick: () => this.gameStateManager.changeCredits(-1) },
        right: { text: '+', onClick: () => this.gameStateManager.changeCredits(1) }
    }
});
this.betWidget = betWidget;
```

### Step 4: Register Buttons with IDs

Store button IDs for enable/disable functionality:

```javascript
// Register widget buttons with ButtonManager
if (betWidget && this.themeData) {
    this.time.delayedCall(100, () => {
        if (betWidget.leftButton) {
            this.betMinusButtonId = this.buttonManager.registerButton(betWidget.leftButton, {
                id: 'bet_minus_button',
                onClick: () => this.gameStateManager.changeCredits(-1)
            });
        }
        if (betWidget.rightButton) {
            this.betPlusButtonId = this.buttonManager.registerButton(betWidget.rightButton, {
                id: 'bet_plus_button',
                onClick: () => this.gameStateManager.changeCredits(1)
            });
        }
        
        // Initialize button states based on starting credits
        this.updateBetButtonStates();
    });
}
```

### Step 5: Implement UI Update Methods

Create methods to update UI when state changes:

```javascript
/**
 * Update UI elements when game state changes
 * @param {Object} state - Current game state from GameStateManager
 */
updateUI(state) {
    // Update bet widget textArea with formatted bet amount
    if (this.betWidget && this.betWidget.textArea && this.betWidget.textArea.valueField) {
        this.betWidget.textArea.valueField.text = formatPenniesToDollars(state.currentBet);
    }
    
    // Update balance textArea with formatted balance
    if (this.balanceTextArea && this.balanceTextArea.valueField) {
        this.balanceTextArea.valueField.text = formatPenniesToDollars(state.currentBalance);
    }
    
    // Update button states (enable/disable based on credits)
    this.updateBetButtonStates();
}

/**
 * Update bet widget button states (enable/disable based on credit limits)
 */
updateBetButtonStates() {
    if (!this.gameStateManager || !this.buttonManager) {
        return;
    }
    
    const state = this.gameStateManager.getState();
    const atMin = state.currentCredits === GameConfig.game.MIN_CREDITS;
    const atMax = state.currentCredits === GameConfig.game.MAX_CREDITS;
    
    // Disable minus button if at minimum credits
    if (this.betMinusButtonId) {
        this.buttonManager.setButtonEnabled(this.betMinusButtonId, !atMin);
    }
    
    // Disable plus button if at maximum credits
    if (this.betPlusButtonId) {
        this.buttonManager.setButtonEnabled(this.betPlusButtonId, !atMax);
    }
}
```

## Real-World Example: Complete Integration

From `src/scenes/Level.js`:

```javascript
import { GameConfig } from '../utils/game/GameConfig.js';
import GameStateManager from '../services/game/GameStateManager.js';
import { formatPenniesToDollars } from '../utils/ui/FormattingUtils.js';

create() {
    // UI factories use shared defaults from GameConfig.ui
    // DEFAULT_HEIGHT_PERCENT = 0.1 (10% of screen height)
    // DEFAULT_CORNER_RADIUS = 0.3 (30% of height)

    // Initialize GameStateManager for game state management
    this.gameStateManager = new GameStateManager(this);
    
    // Set up event listener for state changes (uses scene's event system)
    this.events.on('onStateChange', (state) => this.updateUI(state));

    // Initialize ButtonManager
    this.buttonManager = new ButtonManager(this);

    // Define onClick callbacks for all buttons
    const onClickCallbacks = {
        soundButton: () => {
            console.log('Sound button clicked!');
        },
        infoButton: () => {
            console.log('Info button clicked!');
        },
        dealButton: () => {
            console.log('Deal button clicked!');
        },
        betWidgetLeftButton: () => {
            this.gameStateManager.changeCredits(-1);
        },
        betWidgetRightButton: () => {
            this.gameStateManager.changeCredits(1);
        }
    };

    // Create buttons...
    // ... (button creation code)

    // Create bet widget with starting bet value from GameConfig
    const startingBet = GameConfig.game.CREDIT_VALUE_MINOR * GameConfig.game.STARTING_CREDITS;
    const betWidget = this.widgetFactory.createWidget({
        textArea: {
            titleText: 'Bet:',
            valueText: formatPenniesToDollars(startingBet)
        },
        buttons: {
            left: {
                text: '-',
                onClick: onClickCallbacks.betWidgetLeftButton
            },
            right: {
                text: '+',
                onClick: onClickCallbacks.betWidgetRightButton
            }
        }
    });
    this.betWidget = betWidget;

    // Create balance textArea with TEST_BALANCE from GameConfig
    const balanceTextArea = TextAreaFactory.createTextArea(this, {
        titleText: 'Balance:',
        valueText: formatPenniesToDollars(GameConfig.game.TEST_BALANCE)
    });
    this.balanceTextArea = balanceTextArea;

    // Register widget buttons with ButtonManager
    if (betWidget && this.themeData) {
        this.time.delayedCall(100, () => {
            if (betWidget.leftButton) {
                this.betMinusButtonId = this.buttonManager.registerButton(betWidget.leftButton, {
                    id: 'bet_minus_button',
                    onClick: onClickCallbacks.betWidgetLeftButton
                });
            }
            if (betWidget.rightButton) {
                this.betPlusButtonId = this.buttonManager.registerButton(betWidget.rightButton, {
                    id: 'bet_plus_button',
                    onClick: onClickCallbacks.betWidgetRightButton
                });
            }
            
            // Initialize button states based on starting credits
            this.updateBetButtonStates();
        });
    }
}

updateUI(state) {
    // Update bet widget textArea with formatted bet amount
    if (this.betWidget && this.betWidget.textArea && this.betWidget.textArea.valueField) {
        this.betWidget.textArea.valueField.text = formatPenniesToDollars(state.currentBet);
    }
    
    // Update balance textArea with formatted balance
    if (this.balanceTextArea && this.balanceTextArea.valueField) {
        this.balanceTextArea.valueField.text = formatPenniesToDollars(state.currentBalance);
    }
    
    // Update button states (enable/disable based on credits)
    this.updateBetButtonStates();
}

updateBetButtonStates() {
    if (!this.gameStateManager || !this.buttonManager) {
        return;
    }
    
    const state = this.gameStateManager.getState();
    const atMin = state.currentCredits === GameConfig.game.MIN_CREDITS;
    const atMax = state.currentCredits === GameConfig.game.MAX_CREDITS;
    
    // Disable minus button if at minimum credits
    if (this.betMinusButtonId) {
        this.buttonManager.setButtonEnabled(this.betMinusButtonId, !atMin);
    }
    
    // Disable plus button if at maximum credits
    if (this.betPlusButtonId) {
        this.buttonManager.setButtonEnabled(this.betPlusButtonId, !atMax);
    }
}
```

## How It Works

### State Change Flow

1. **User Action**: User clicks `+` or `-` button
2. **Callback Execution**: Button callback calls `gameStateManager.changeCredits(±1)`
3. **State Update**: GameStateManager clamps credits, calculates bet, updates state
4. **Event Emission**: GameStateManager emits `'onStateChange'` event via `scene.events.emit()`
5. **UI Update**: Scene's event listener calls `updateUI(state)`
6. **Visual Update**: UI elements (bet widget, balance textArea) update their text
7. **Button State**: Button enable/disable states update based on credit limits

### Credit Calculation

When credits change, the bet is automatically recalculated:

```javascript
currentBet = CREDIT_VALUE_MINOR * currentCredits
```

**Example**:
- `CREDIT_VALUE_MINOR = 100` (pennies = $1.00)
- `currentCredits = 5`
- `currentBet = 100 * 5 = 500` pennies = $5.00

### Credit Clamping

Credits are automatically clamped between `MIN_CREDITS` and `MAX_CREDITS`:

```javascript
const newCredits = Math.max(
    GameConfig.game.MIN_CREDITS,  // 1
    Math.min(
        this.state.currentCredits + delta,
        GameConfig.game.MAX_CREDITS  // 5
    )
);
```

**Example**:
- Current credits: 5, user clicks `+` → stays at 5 (max)
- Current credits: 1, user clicks `-` → stays at 1 (min)
- Current credits: 3, user clicks `+` → becomes 4
- Current credits: 3, user clicks `-` → becomes 2

## Configuration Options

### GameConfig.ui

UI factory defaults (used by ButtonFactory, WidgetFactory, TextAreaFactory):

- **`DEFAULT_HEIGHT_PERCENT`** (number): Default height as percentage of screen height. Default: `0.1` (10%)
- **`DEFAULT_CORNER_RADIUS`** (number): Default corner radius. Default: `0.3` (30% of height)

### GameConfig.game

Game configuration values:

- **`TEST_BALANCE`** (number): Test balance in pennies. Default: `200000` ($2,000.00)
- **`MAX_CREDITS`** (number): Maximum number of credits allowed. Default: `5`
- **`STARTING_CREDITS`** (number): Starting number of credits. Default: `5`
- **`CREDIT_VALUE_MINOR`** (number): Credit value in pennies. Default: `100` ($1.00)
- **`MIN_CREDITS`** (number): Minimum number of credits (for clamping). Default: `1`

## Advanced Usage

### Accessing GameConfig in Factories

UI factories automatically use GameConfig values:

```javascript
// In ButtonFactory.js
import { GameConfig } from '../GameConfig.js';

// Use GameConfig.ui.DEFAULT_HEIGHT_PERCENT as default
heightPercent = GameConfig.ui.DEFAULT_HEIGHT_PERCENT
```

### Custom State Updates

Update balance directly (for future use):

```javascript
// Set balance directly (emits state change event)
this.gameStateManager.setBalance(150000); // $1,500.00
```

### Getting Current State

Access current state without triggering events:

```javascript
const state = this.gameStateManager.getState();
console.log('Current credits:', state.currentCredits);
console.log('Current bet:', state.currentBet);
console.log('Current balance:', state.currentBalance);
```

### Extending GameConfig

Add new configuration sections:

```javascript
// In GameConfig.js
export const GameConfig = {
    ui: { /* ... */ },
    game: { /* ... */ },
    audio: {
        MASTER_VOLUME: 1.0,
        MUSIC_VOLUME: 0.8,
        SFX_VOLUME: 0.9
    },
    graphics: {
        PARTICLE_COUNT: 100,
        SHADOW_QUALITY: 'high'
    }
};
```

## Best Practices

1. **Single source of truth**: Use GameConfig for all configuration values
2. **Event-driven updates**: Listen to `'onStateChange'` events for reactive UI updates
3. **Button state management**: Update button enable/disable states in `updateBetButtonStates()`
4. **Formatting utilities**: Use `formatPenniesToDollars()` for displaying currency values
5. **State access**: Use `getState()` to read state without triggering events
6. **Credit clamping**: Trust GameStateManager to handle min/max credit limits
7. **Initialization**: Initialize GameStateManager before creating UI elements that depend on it
8. **Event listeners**: Set up event listeners in `create()` method
9. **Button IDs**: Store button IDs when registering for enable/disable functionality
10. **UI updates**: Update all related UI elements in `updateUI()` method

## API Reference

### GameConfig

#### Accessing Values

```javascript
import { GameConfig } from '../utils/game/GameConfig.js';

// Access UI defaults
const heightPercent = GameConfig.ui.DEFAULT_HEIGHT_PERCENT;
const cornerRadius = GameConfig.ui.DEFAULT_CORNER_RADIUS;

// Access game config
const balance = GameConfig.game.TEST_BALANCE;
const maxCredits = GameConfig.game.MAX_CREDITS;
```

### GameStateManager

#### `new GameStateManager(scene)`

Creates a new GameStateManager instance.

**Parameters:**
- `scene` (Phaser.Scene): Phaser scene instance

**Initializes:**
- `currentCredits`: `GameConfig.game.STARTING_CREDITS`
- `currentBalance`: `GameConfig.game.TEST_BALANCE`
- `currentBet`: `GameConfig.game.CREDIT_VALUE_MINOR * GameConfig.game.STARTING_CREDITS`

#### `gameStateManager.changeCredits(delta)`

Change credits by delta amount. Clamps credits between MIN_CREDITS and MAX_CREDITS. Automatically calculates new bet amount. Emits `'onStateChange'` event if credits actually changed.

**Parameters:**
- `delta` (number): Change in credits (e.g., -1 for decrease, +1 for increase)

**Emits:**
- `'onStateChange'` event via `scene.events.emit()` with state object

#### `gameStateManager.getState()`

Get current game state.

**Returns:** `Object` - Current state object with `currentCredits`, `currentBalance`, `currentBet`

#### `gameStateManager.setBalance(balance)`

Set balance directly (for future use).

**Parameters:**
- `balance` (number): Balance in pennies

**Emits:**
- `'onStateChange'` event via `scene.events.emit()` if balance changed

## Event System

### Event: `'onStateChange'`

Emitted when game state changes (credits or balance).

**Event Data:**
```javascript
{
    currentCredits: 5,
    currentBalance: 200000,
    currentBet: 500
}
```

**Listener Setup:**
```javascript
this.events.on('onStateChange', (state) => {
    // Update UI with new state
    this.updateUI(state);
});
```

**When Emitted:**
- After `changeCredits()` successfully changes credits
- After `setBalance()` successfully changes balance

## Integration with UI Factories

### ButtonFactory

ButtonFactory uses `GameConfig.ui.DEFAULT_HEIGHT_PERCENT` and `GameConfig.ui.DEFAULT_CORNER_RADIUS` as defaults:

```javascript
// In ButtonFactory.js
import { GameConfig } from '../GameConfig.js';

// Uses GameConfig.ui.DEFAULT_HEIGHT_PERCENT as default
heightPercent = GameConfig.ui.DEFAULT_HEIGHT_PERCENT
```

### WidgetFactory

WidgetFactory uses `GameConfig.ui.DEFAULT_HEIGHT_PERCENT` and `GameConfig.ui.DEFAULT_CORNER_RADIUS` as defaults:

```javascript
// In WidgetFactory.js
import { GameConfig } from '../../game/GameConfig.js';

// Uses GameConfig.ui.DEFAULT_CORNER_RADIUS as default
cornerRadius = GameConfig.ui.DEFAULT_CORNER_RADIUS
```

### TextAreaFactory

TextAreaFactory uses `GameConfig.ui.DEFAULT_HEIGHT_PERCENT` as default:

```javascript
// In TextAreaFactory.js
import { GameConfig } from '../../game/GameConfig.js';

// Uses GameConfig.ui.DEFAULT_HEIGHT_PERCENT as default
heightPercent = GameConfig.ui.DEFAULT_HEIGHT_PERCENT
```

## See Also

- [Button System](./BUTTON_SYSTEM_GUIDE.md) - How buttons are created and managed
- [Widget System](./WIDGET_SYSTEM_GUIDE.md) - How widgets are created and used
- [TextArea System](./TEXTAREA_SYSTEM_GUIDE.md) - How textAreas are created and used
- [Formatting Utils](../src/utils/ui/FormattingUtils.js) - Currency formatting utilities

