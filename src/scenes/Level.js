
// You can write more code here

/* START OF COMPILED CODE */

import ScreenAnchor from "../scriptNodes/basics/ScreenAnchor.js";
import Text from "../prefabs/ui/Text.js";
import MusicManager from "../prefabs/audio/MusicManager.js";
import StateManager from "../prefabs/game/StateManager.js";
/* START-USER-IMPORTS */
import BackgroundScalingService from '../services/ui/BackgroundScalingService.js';
import ButtonManager from '../services/ui/ButtonManager.js';
import ButtonHelper from '../utils/ui/ButtonHelper.js';
import ButtonFactory from '../utils/ui/ButtonFactory.js';
import WidgetFactory from '../services/ui/WidgetFactory.js';
import TextAreaFactory from '../utils/ui/TextAreaFactory.js';
import LayoutGroupFactory from '../utils/ui/LayoutGroupFactory.js';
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

		// UI factories use shared defaults from src/utils/ui/ui-defaults.js
		// DEFAULT_HEIGHT_PERCENT = 0.1 (10% of screen height)
		// DEFAULT_CORNER_RADIUS = 0.3 (30% of height)
		// These can be overridden in individual factory calls if needed

		// Initialize ButtonManager for button interactions
		this.buttonManager = new ButtonManager(this);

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

		// Ensure theme data is available (fallback to Preload scene if not set)
		if (!this.themeData) {
			const preloadScene = this.scene.get('Preload');
			if (preloadScene && preloadScene.themeData) {
				this.themeData = preloadScene.themeData;
			}
		}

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
				console.log('Minus clicked');
			},
			betWidgetRightButton: () => {
				console.log('Plus clicked');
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

		// Create WidgetFactory instance (uses DEFAULT_CORNER_RADIUS from ui-defaults.js)
		this.widgetFactory = new WidgetFactory(this);

		// Create bet widget using WidgetFactory
		// Uses shared defaults: heightPercent = DEFAULT_HEIGHT_PERCENT, cornerRadius = DEFAULT_CORNER_RADIUS
		const betWidget = this.widgetFactory.createWidget({
			widgetType: 'bet',
			textArea: {
				titleText: 'Bet:',
				valueText: '5.00'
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
			},
			paddingPercent: 0.1,
			themeData: this.themeData
		});

		// Make widget visible
		if (betWidget && betWidget.widget) {
			betWidget.widget.setVisible(true);
		}

		// Create balance textArea
		// TextAreaFactory accesses themeData from scene directly (consistent with ButtonFactory)
		const balanceTextArea = TextAreaFactory.createTextArea(this, {
			titleText: 'Balance:',
			valueText: '2000.00'
		});

		// Create layout group with all elements (buttons + widget + textArea)
		const layoutGroup = LayoutGroupFactory.createLayoutGroup(this, [
			soundButtonResult,
			infoButtonResult,
			dealButtonResult,
			betWidget,
			balanceTextArea
		], {
			anchor: 'center',
			verticalPosition: 'bottom',
			insetY: 20,
			spacingPercent: 0.1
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
		if (betWidget && this.themeData) {
			this.time.delayedCall(100, () => {
				if (betWidget.leftButton) {
					this.buttonManager.registerButton(betWidget.leftButton, {
						onClick: onClickCallbacks.betWidgetLeftButton
					});
				}
				if (betWidget.rightButton) {
					this.buttonManager.registerButton(betWidget.rightButton, {
						onClick: onClickCallbacks.betWidgetRightButton
					});
				}
			});
		}

		this.dino.on("pointerdown", () => {

			this.welcome.text = "Hello, World!";
		});
	}

	/* END-USER-CODE */
}

/* END OF COMPILED CODE */

// You can write more code here
