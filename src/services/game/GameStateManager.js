/**
 * GameStateManager
 * 
 * Manages game state (credits, balance, bet) with event-driven updates.
 * Similar to video-poker pattern for state management.
 * Uses the scene's event system for emitting state changes.
 * 
 * @example
 * const gameStateManager = new GameStateManager(scene);
 * scene.events.on('onStateChange', (state) => {
 *     console.log('State changed:', state);
 * });
 * gameStateManager.changeCredits(1); // Increase credits
 */

import { GameConfig } from '../../utils/game/GameConfig.js';

export default class GameStateManager {
    /**
     * Create a new GameStateManager instance
     * @param {Phaser.Scene} scene - Phaser scene instance
     */
    constructor(scene) {
        this.scene = scene;
        
        // Initialize state from GameConfig
        this.state = {
            currentCredits: GameConfig.game.STARTING_CREDITS,
            currentBalance: GameConfig.game.TEST_BALANCE,
            currentBet: GameConfig.game.CREDIT_VALUE_MINOR * GameConfig.game.STARTING_CREDITS
        };
    }
    
    /**
     * Get current game state
     * @returns {Object} Current state object with currentCredits, currentBalance, currentBet
     */
    getState() {
        return { ...this.state };
    }
    
    /**
     * Change credits by delta amount
     * Clamps credits between MIN_CREDITS and MAX_CREDITS
     * Automatically calculates new bet amount
     * Emits 'onStateChange' event if credits actually changed
     * 
     * @param {number} delta - Change in credits (e.g., -1 for decrease, +1 for increase)
     */
    changeCredits(delta) {
        const newCredits = Math.max(
            GameConfig.game.MIN_CREDITS,
            Math.min(
                this.state.currentCredits + delta,
                GameConfig.game.MAX_CREDITS
            )
        );
        
        // Only update if credits actually changed
        if (newCredits !== this.state.currentCredits) {
            this.state.currentCredits = newCredits;
            this.state.currentBet = GameConfig.game.CREDIT_VALUE_MINOR * this.state.currentCredits;
            
            // Emit state change event via scene's event system
            this.scene.events.emit('onStateChange', this.getState());
        }
    }
    
    /**
     * Set balance directly (for future use)
     * @param {number} balance - Balance in pennies
     */
    setBalance(balance) {
        if (this.state.currentBalance !== balance) {
            this.state.currentBalance = balance;
            this.scene.events.emit('onStateChange', this.getState());
        }
    }
}


