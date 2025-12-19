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
     * UI Factory Defaults
     * Shared default values for UI factories (ButtonFactory, WidgetFactory, TextAreaFactory).
     * These defaults can be overridden in individual factory calls.
     */
    ui: {
        // Default height as percentage of screen height (0.1 = 10%)
        DEFAULT_HEIGHT_PERCENT: 0.1,
        
        // Default corner radius (0.3 = 30% of height, or absolute value if > 1)
        DEFAULT_CORNER_RADIUS: 0.3
    },
    
    /**
     * Game Configuration Values
     * Game-specific configuration values for betting, credits, and balance.
     */
    game: {
        // Test balance in pennies ($2,000.00 = 200000 pennies)
        TEST_BALANCE: 200000,
        
        // Maximum number of credits allowed
        MAX_CREDITS: 5,
        
        // Starting number of credits
        STARTING_CREDITS: 5,
        
        // Credit value in pennies ($1.00 = 100 pennies)
        CREDIT_VALUE_MINOR: 100,
        
        // Minimum number of credits (for clamping)
        MIN_CREDITS: 1
    }
};


