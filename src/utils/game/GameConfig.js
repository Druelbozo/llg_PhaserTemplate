/**
 * Game Configuration
 * 
 * Centralized configuration values for UI factories and game state.
 * Organized into sections for easy access and maintenance.
 * 
 * @example
 * import { GameConfig } from './GameConfig.js';
 * 
 * // Access UI defaults
 * const heightPercent = GameConfig.ui.DEFAULT_HEIGHT_PERCENT;
 * 
 * // Access game config
 * const balance = GameConfig.game.TEST_BALANCE;
 */

export const GameConfig = {
    /**
     * Game Configuration Values
     * Game-specific configuration values for betting, credits, and balance.
     */
    game: {
        TEST_BALANCE: 100000, // Test balance in pennies ($2,000.00 = 200000 pennies) //@src/utils/game/GameConfig.js
        MAX_CREDITS: 5, // Maximum number of credits allowed //@src/utils/game/GameConfig.js
        STARTING_CREDITS: 5, // Starting number of credits //@src/utils/game/GameConfig.js
        CREDIT_VALUE_MINOR: 100, // Credit value in pennies ($1.00 = 100 pennies) //@src/utils/game/GameConfig.js
        MIN_CREDITS: 1 // Minimum number of credits (for clamping) //@src/utils/game/GameConfig.js
    },
    
    /**
     * UI Factory Defaults
     * Shared default values for UI factories (ButtonFactory, WidgetFactory, TextAreaFactory).
     * These defaults can be overridden in individual factory calls.
     */
    ui: {
        DEFAULT_HEIGHT_PERCENT: 0.1, // Default height as percentage of screen height (0.1 = 10%) //@src/utils/game/GameConfig.js
        DEFAULT_CORNER_RADIUS: 0.3 // Default corner radius (0.3 = 30% of height, or absolute value if > 1) //@src/utils/game/GameConfig.js
    }
};


