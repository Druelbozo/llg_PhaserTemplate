# Services vs Utils: Architecture Guide

## Overview

This codebase follows a clear architectural pattern that separates **Services** from **Utils** based on their responsibilities and characteristics. Understanding this distinction is crucial for maintaining code organization and making informed decisions about where new code should be placed.

## Key Distinction

**Services**: Stateful classes that manage state and handle Phaser-related operations with lifecycle management.

**Utils**: Stateless utilities, pure functions, or configuration objects that are framework-agnostic or provide reusable functionality.

## Services (`src/services/`)

### Characteristics

Services are **stateful classes** that:

1. **Maintain State**: Store and manage instance state (e.g., `this.buttons`, `this.state`, `this.backgroundImage`)
2. **Handle Phaser Operations**: Interact with Phaser's scene, events, or game objects
3. **Have Lifecycle**: Require initialization (constructor) and may need cleanup (destroy methods)
4. **Manage Resources**: Track listeners, intervals, or other resources that need cleanup
5. **Emit Events**: Use Phaser's event system or emit custom events
6. **Instance-Based**: Typically instantiated per-scene or per-game

### Examples

#### ButtonManager (`src/services/ui/ButtonManager.js`)

```javascript
export default class ButtonManager {
    constructor(scene, defaultConfig = {}) {
        this.scene = scene;
        this.buttons = new Map(); // ← Maintains state
        this.isMouseTracking = false; // ← State tracking
        // ...
    }
    
    registerButton(buttonResult, config = {}) {
        // Manages Phaser interactions
        // Tracks button state
        // Sets up event listeners
    }
    
    setButtonEnabled(buttonId, enabled) {
        // Modifies button state
    }
}
```

**Why it's a Service:**
- Maintains state (`this.buttons` Map)
- Manages Phaser pointer events
- Has lifecycle (constructor, cleanup needed)
- Tracks button interactions over time

#### BackgroundScalingService (`src/services/ui/BackgroundScalingService.js`)

```javascript
export default class BackgroundScalingService {
    constructor(scene) {
        this.scene = scene;
        this.resizeListener = null; // ← State
        this.backgroundImage = null; // ← State
        // ...
    }
    
    startAutoScaling(backgroundImage) {
        // Sets up Phaser resize listeners
        // Maintains reference to background
    }
    
    destroy() {
        // Cleanup listeners
    }
}
```

**Why it's a Service:**
- Maintains state (listeners, background references)
- Manages Phaser scene events
- Requires cleanup (destroy method)
- Has lifecycle management

#### GameStateManager (`src/services/game/GameStateManager.js`)

```javascript
export default class GameStateManager {
    constructor(scene) {
        this.scene = scene;
        this.state = { // ← Maintains state
            currentCredits: 5,
            currentBalance: 200000,
            currentBet: 500
        };
    }
    
    changeCredits(delta) {
        // Modifies state
        // Emits Phaser events
        this.scene.events.emit('onStateChange', this.getState());
    }
}
```

**Why it's a Service:**
- Maintains game state (`this.state`)
- Uses Phaser's event system
- Manages state changes over time
- Instance-based (one per scene)

### When to Create a Service

Create a service when you need:

- ✅ State management (tracking data over time)
- ✅ Phaser-specific operations (scene, events, game objects)
- ✅ Lifecycle management (setup/teardown)
- ✅ Resource management (listeners, intervals, references)
- ✅ Event emission (Phaser events or custom events)
- ✅ Per-instance behavior (different instances may have different state)

## Utils (`src/utils/`)

### Characteristics

Utils are **stateless utilities** that:

1. **No State**: Don't maintain instance state (or only static/constant data)
2. **Pure Functions**: Given the same input, always produce the same output
3. **Framework-Agnostic**: Not tied to Phaser (or easily portable)
4. **Reusable**: Can be used across different contexts without side effects
5. **Static or Functional**: Either static methods or standalone functions
6. **Configuration Objects**: Simple data structures or constants

### Examples

#### FormattingUtils (`src/utils/ui/FormattingUtils.js`)

```javascript
export function formatPenniesToDollars(pennies) {
    return (pennies / 100).toLocaleString('en-US', { 
        minimumFractionDigits: 2, 
        maximumFractionDigits: 2 
    });
}
```

**Why it's a Util:**
- Pure function (no side effects)
- Stateless (no instance state)
- Framework-agnostic (works anywhere)
- Reusable (can be called from anywhere)

#### GameConfig (`src/utils/game/GameConfig.js`)

```javascript
export const GameConfig = {
    ui: {
        DEFAULT_HEIGHT_PERCENT: 0.1,
        DEFAULT_CORNER_RADIUS: 0.3
    },
    game: {
        TEST_BALANCE: 200000,
        MAX_CREDITS: 5,
        // ...
    }
};
```

**Why it's a Util:**
- Stateless configuration object
- No instance state
- Pure data structure
- Read-only constants

#### ViewportHelper (`src/utils/browser/ViewportHelper.js`)

```javascript
export default class ViewportHelper {
    static getWidth() {
        // Returns viewport width
        // No state maintained
    }
    
    static getHeight() {
        // Returns viewport height
        // No state maintained
    }
}
```

**Why it's a Util:**
- Static methods (no instance needed)
- No state maintained
- Pure functions (same input = same output)
- Framework-agnostic (works with any viewport)

#### ButtonFactory (`src/utils/ui/factory/ButtonFactory.js`)

```javascript
export default class ButtonFactory {
    static createButton(scene, config) {
        // Creates button structure
        // Returns new objects
        // No state maintained
    }
}
```

**Why it's a Util:**
- Factory pattern (creates objects)
- No instance state
- Pure creation function
- Reusable across contexts

### When to Create a Util

Create a util when you need:

- ✅ Pure functions (no side effects)
- ✅ Stateless operations (no state to maintain)
- ✅ Configuration objects (constants, defaults)
- ✅ Helper functions (calculations, formatting, transformations)
- ✅ Factory functions (create objects without maintaining state)
- ✅ Framework-agnostic code (portable, reusable)

## Comparison Table

| Aspect | Services | Utils |
|--------|----------|-------|
| **State** | Maintains instance state | Stateless or static data |
| **Lifecycle** | Constructor, cleanup needed | No lifecycle |
| **Phaser Dependency** | Uses Phaser APIs | Framework-agnostic |
| **Side Effects** | May have side effects | Pure functions preferred |
| **Instantiation** | `new ServiceClass()` | Static methods or functions |
| **Reusability** | Per-instance behavior | Reusable across contexts |
| **Examples** | ButtonManager, GameStateManager | FormattingUtils, GameConfig |

## Directory Structure

```
src/
├── services/
│   ├── game/
│   │   └── GameStateManager.js    ← Stateful game state management
│   └── ui/
│       ├── ButtonManager.js       ← Stateful button interaction management
│       ├── BackgroundScalingService.js  ← Stateful background scaling
│       └── WidgetFactory.js       ← Note: Factory but in services (Phaser-specific)
│
└── utils/
    ├── game/
    │   └── GameConfig.js           ← Stateless configuration
    └── ui/
        ├── ButtonFactory.js        ← Stateless factory
        ├── TextAreaFactory.js      ← Stateless factory
        ├── FormattingUtils.js      ← Pure functions
        ├── ViewportHelper.js       ← Static helper methods
        └── ResizeHandler.js        ← Note: Stateful but viewport-related (UI concern)
```

## Decision Tree

Use this decision tree to determine where code should go:

```
Is the code maintaining state over time?
├─ YES → Is it managing Phaser operations?
│   ├─ YES → Service (src/services/)
│   └─ NO → Still likely a Service (if it manages resources/events)
│
└─ NO → Is it a pure function or configuration?
    ├─ YES → Util (src/utils/)
    └─ NO → Is it a factory that creates objects?
        ├─ YES → Util (src/utils/)
        └─ NO → Re-evaluate: might be a Service if it manages resources
```

## Common Patterns

### Service Pattern

```javascript
// Service: Maintains state, manages Phaser operations
export default class MyService {
    constructor(scene) {
        this.scene = scene;
        this.state = {}; // State
        this.setup();
    }
    
    setup() {
        // Setup Phaser listeners
        this.scene.events.on('event', this.handleEvent);
    }
    
    destroy() {
        // Cleanup
        this.scene.events.off('event', this.handleEvent);
    }
}
```

### Util Pattern

```javascript
// Util: Stateless, pure function
export function myUtility(input) {
    // Pure function - no side effects
    return transformedInput;
}

// Or static class
export default class MyUtil {
    static doSomething(input) {
        // Static method - no instance state
        return result;
    }
}
```

## Edge Cases

### WidgetFactory in Services

`WidgetFactory` is located in `src/services/ui/` even though it's a factory pattern. This is because:

- It's highly Phaser-specific (creates Phaser GameObjects)
- It may need scene context for future enhancements
- It's more of a "service" that creates widgets rather than a pure factory

However, `ButtonFactory` and `TextAreaFactory` are in `src/utils/ui/` because they're more generic and stateless.

### ResizeHandler in Utils

`ResizeHandler` is in `src/utils/ui/` even though it maintains some state. This is because:

- It's viewport/window-related (UI concern)
- It's grouped with `ViewportHelper` (related functionality)
- The state it maintains is minimal (listeners for cleanup)

The distinction isn't always black and white - use your judgment based on the primary purpose and characteristics.

## Best Practices

1. **Default to Utils**: When in doubt, start with a util. It's easier to move to services later if state management is needed.

2. **Services for State**: If you find yourself needing to track state, manage resources, or handle lifecycle, it's likely a service.

3. **Keep Utils Pure**: Utils should be testable without Phaser context. Services can depend on Phaser.

4. **Document Decisions**: If you place something in an unusual location, document why in comments.

5. **Consistent Patterns**: Follow existing patterns in the codebase. If similar code exists, place new code in the same location.

## Migration Guide

If you need to convert between services and utils:

### Util → Service

When a util needs to maintain state:

1. Convert to class with constructor
2. Add state properties
3. Move to `src/services/` directory
4. Update imports

### Service → Util

When a service becomes stateless:

1. Extract pure functions
2. Remove state management
3. Convert to static methods or standalone functions
4. Move to `src/utils/` directory
5. Update imports

## See Also

- [GameStateManager and Config System Guide](../systems/GAMESTATE_CONFIG_GUIDE.md) - Example of service (GameStateManager) and util (GameConfig)
- [Button System Guide](../systems/BUTTON_SYSTEM_GUIDE.md) - Example of service (ButtonManager) and util (ButtonFactory)
- [Widget System Guide](../systems/WIDGET_SYSTEM_GUIDE.md) - Example of service (WidgetFactory) and util (TextAreaFactory)

