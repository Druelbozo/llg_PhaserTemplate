
// You can write more code here

/* START OF COMPILED CODE */

import ScreenAnchor from "../scriptNodes/basics/ScreenAnchor.js";
import Text from "../prefabs/ui/Text.js";
import MusicManager from "../prefabs/audio/MusicManager.js";
import StateManager from "../prefabs/game/StateManager.js";
/* START-USER-IMPORTS */
import BackgroundScalingService from '../services/ui/BackgroundScalingService.js';
import ButtonManager from '../services/ui/ButtonManager.js';
import ButtonHelper from '../utils/ui/factory/ButtonHelper.js';
import ButtonFactory from '../utils/ui/factory/ButtonFactory.js';
import WidgetFactory from '../utils/ui/factory/WidgetFactory.js';
import TextAreaFactory from '../utils/ui/factory/TextAreaFactory.js';
import LayoutGroupFactory from '../utils/ui/factory/LayoutGroupFactory.js';
import { GameConfig } from '../utils/game/GameConfig.js';
import GameStateManager from '../services/game/GameStateManager.js';
import { formatPenniesToDollars } from '../utils/ui/FormattingUtils.js';
/* END-USER-IMPORTS */

export default class Level extends Phaser.Scene {

	constructor() {
		super("Level");

		/* START-USER-CTR-CODE */
		// Write your code here.



		/* END-USER-CTR-CODE */
	}

	/** @returns {void} */
	editorCreate() {

		// ScreenAnchor uses reference dimensions (1080x1920) to calculate position ratios
		// Position dino at center of reference screen so ScreenAnchor calculates widthPos=0.5, heightPos=0.5
		const refCenterX = 1080 / 2; // 540 - center of reference width
		const refCenterY = 1920 / 2; // 960 - center of reference height

		// dino - positioned at reference center (ScreenAnchor will handle actual centering)
		const dino = this.add.image(refCenterX, refCenterY, "dino");
		dino.setInteractive(new Phaser.Geom.Rectangle(0, 0, 250, 250), Phaser.Geom.Rectangle.Contains);

		// screenAnchor - will calculate widthPos=0.5, heightPos=0.5 from refCenterX/refCenterY
		const screenAnchor = new ScreenAnchor(dino);

		// Calculate text positions below dino (using reference dimensions)
		// ScreenAnchor will handle responsive positioning
		const textSpacing = 60; // Space between elements
		const dinoBottom = refCenterY + (dino.height / 2); // Bottom of dino (from reference center)

		// welcome - positioned below dino, centered horizontally
		const welcome = this.add.text(refCenterX, dinoBottom + textSpacing, "", {});
		welcome.setOrigin(0.5, 0.5);
		welcome.text = "THIS IS REGULAR TEXT";
		welcome.setStyle({ "fontFamily": "Lato-Bold", "fontSize": "30px" });

		// screenAnchor_1 - will calculate position ratios from initial position
		const screenAnchor_1 = new ScreenAnchor(welcome);

		// text - positioned below welcome text, centered horizontally
		const text = new Text(this, refCenterX, dinoBottom + textSpacing * 2);
		this.add.existing(text);

		// screenAnchor_2 - will calculate position ratios from initial position
		const screenAnchor_2 = new ScreenAnchor(text);

		// musicManager
		const musicManager = new MusicManager(this, 0, 0);
		this.add.existing(musicManager);
		this.musicManager = musicManager;

		// stateManager
		const stateManager = new StateManager(this, 0, 0);
		this.add.existing(stateManager);
		this.stateManager = stateManager;

		// text (prefab fields)
		text.textValue = "THIS IS DOM TEXT";
		text.debug = false;
		text.textType = "DOM";

		this.dino = dino;
		this.welcome = welcome;
		
		// Store button references if they exist from scene file
		const soundButtonFromScene = this.children.list.find(child => child.label === 'soundButton' && child.type === 'Container');
		if (soundButtonFromScene) {
			this.soundButton = soundButtonFromScene;
		}
		
		const infoButtonFromScene = this.children.list.find(child => child.label === 'infoButton' && child.type === 'Container');
		if (infoButtonFromScene) {
			this.infoButton = infoButtonFromScene;
		}
		
		const dealButtonFromScene = this.children.list.find(child => child.label === 'dealButton' && child.type === 'Container');
		if (dealButtonFromScene) {
			this.dealButton = dealButtonFromScene;
		}

		this.events.emit("scene-awake");
	}

	/** @type {Phaser.GameObjects.Image} */
	dino;
	/** @type {Phaser.GameObjects.Text} */
	welcome;
	/** @type {Phaser.GameObjects.Container} */
	soundButton;
	/** @type {Phaser.GameObjects.Container} */
	infoButton;
	/** @type {Phaser.GameObjects.Container} */
	dealButton;

	/* START-USER-CODE */

	// Write more your code here

	create() {

		this.editorCreate();

		// UI factories use shared defaults from GameConfig.ui
		// DEFAULT_HEIGHT_PERCENT = 0.1 (10% of screen height)
		// DEFAULT_CORNER_RADIUS = 0.3 (30% of height)
		// These can be overridden in individual factory calls if needed

		// Initialize GameStateManager for game state management
		this.gameStateManager = new GameStateManager(this);
		
		// Set up event listener for state changes (uses scene's event system)
		this.events.on('onStateChange', (state) => this.updateUI(state));

		// Initialize ButtonManager for button interactions
		this.buttonManager = new ButtonManager(this);

		// Create background and setup scaling
		this.customCreate();

		// Ensure theme data is available (fallback to Preload scene if not set)
		if (!this.themeData) {
			const preloadScene = this.scene.get('Preload');
			if (preloadScene && preloadScene.themeData) {
				this.themeData = preloadScene.themeData;
			}
		}

		// Create all UI elements using factories
		this.uiCreate();

		this.dino.on("pointerdown", () => {

			this.welcome.text = "Hello, World!";
		});
	}

	/**
	 * Create background and setup scaling service
	 * Separates background creation logic from scene initialization
	 */
	customCreate() {
		// Load and scale background if available
		// Check if background already exists from scene file first
		if (!this.background && this.textures.exists('background')) {
			const centerX = this.scale.width / 2;
			const centerY = this.scale.height / 2;
			this.background = this.add.image(centerX, centerY, 'background');
			this.background.setOrigin(0.5, 0.5);
			this.background.setDepth(-1000);
			
			// Initialize background scaling service for automatic resize scaling
			this.backgroundScalingService = new BackgroundScalingService(this);
			this.backgroundScalingService.startAutoScaling(this.background);
		} else if (this.background) {
			// Background exists from scene file, just set depth and initialize scaling
			this.background.setDepth(-1000);
			this.backgroundScalingService = new BackgroundScalingService(this);
			this.backgroundScalingService.startAutoScaling(this.background);
		}
	}

	/**
	 * Create all UI elements using factory methods
	 * Separates UI creation logic from scene initialization
	 */
	uiCreate() {
		// Define onClick callbacks for all buttons (main buttons + widget buttons)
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

		// Create buttons individually (positioning will be handled by LayoutGroupFactory)
		// Uses ButtonFactory defaults: origin = {x: 0.5, y: 0.5}, iconScale = 0.8, textScale = 0.5
		// heightPercent, cornerRadius, and position use shared defaults from ui-defaults.js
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

		// Verify buttons were created
		if (!soundButtonResult || !soundButtonResult.container) {
			console.error('[Level] Failed to create soundButton');
		}
		if (!infoButtonResult || !infoButtonResult.container) {
			console.error('[Level] Failed to create infoButton');
		}
		if (!dealButtonResult || !dealButtonResult.container) {
			console.error('[Level] Failed to create dealButton');
		}

		// Store button results for later access if needed
		if (soundButtonResult && soundButtonResult.content) {
			this.soundIcon = soundButtonResult.content;
		}
		if (infoButtonResult && infoButtonResult.content) {
			this.infoIcon = infoButtonResult.content;
		}

		// Create bet widget using WidgetFactory
		// Uses shared defaults: heightPercent = GameConfig.ui.DEFAULT_HEIGHT_PERCENT, cornerRadius = GameConfig.ui.DEFAULT_CORNER_RADIUS
		// Initialize with starting bet value from GameConfig
		const startingBet = GameConfig.game.CREDIT_VALUE_MINOR * GameConfig.game.STARTING_CREDITS;
		const betWidget = WidgetFactory.createWidget(this, {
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
		
		// Store betWidget reference for UI updates
		this.betWidget = betWidget;

		// Make widget visible
		if (betWidget && betWidget.widget) {
			betWidget.widget.setVisible(true);
		}

		// Create balance textArea
		// TextAreaFactory accesses themeData from scene directly (consistent with ButtonFactory)
		// Initialize with TEST_BALANCE from GameConfig, formatted as dollars
		const balanceTextArea = TextAreaFactory.createTextArea(this, {
			titleText: 'Balance:',
			valueText: formatPenniesToDollars(GameConfig.game.TEST_BALANCE)
		});
		
		// Store balanceTextArea reference for UI updates
		this.balanceTextArea = balanceTextArea;

		// Create layout group with all elements (buttons + widget + textArea)
		// Using nested arrays: left group, center group, right group
		const layoutGroup = LayoutGroupFactory.createLayoutGroup(this, [
			[
				soundButtonResult,
				infoButtonResult
			],
			[
				betWidget
			],
			[
				dealButtonResult,
				balanceTextArea
			]
		], {
			verticalPosition: 'bottom',
			insetY: 20,
			spacingPercent: 0.1
			// anchor is ignored when using nested arrays (automatically left/center/right)
		});

		// Add layout group container to scene
		if (layoutGroup && layoutGroup.container) {
			this.add.existing(layoutGroup.container);
		}

		// Emit onGameInitalized event for theme scriptNodes AFTER buttons are created
		// This ensures the scriptNodes have set up their event listeners first
		if (this.themeData) {
			this.events.emit("onGameInitalized");
			
			// Register buttons with ButtonManager AFTER theme colors are applied
			// Use a short delay to ensure theme script nodes have executed
			this.time.delayedCall(50, () => {
				const buttonResults = [soundButtonResult, infoButtonResult, dealButtonResult];
				ButtonHelper.registerButtonsWithDefaults(this.buttonManager, buttonResults, onClickCallbacks);
			});
		}

		// Register widget buttons with ButtonManager
		// Store button IDs for enable/disable functionality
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

	/* END-USER-CODE */
}

/* END OF COMPILED CODE */

// You can write more code here
