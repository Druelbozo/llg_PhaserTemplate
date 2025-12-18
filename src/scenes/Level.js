
// You can write more code here

/* START OF COMPILED CODE */

import ScreenAnchor from "../scriptNodes/basics/ScreenAnchor.js";
import Text from "../prefabs/ui/Text.js";
import MusicManager from "../prefabs/audio/MusicManager.js";
import StateManager from "../prefabs/game/StateManager.js";
/* START-USER-IMPORTS */
import BackgroundScalingService from '../services/ui/BackgroundScalingService.js';
import ButtonFactory from '../utils/ui/ButtonFactory.js';
import ButtonManager from '../services/ui/ButtonManager.js';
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

		// Find or create sound button
		// Check if button already exists from scene file first (created by editorCreate)
		let soundButton = null;
		if (this.soundButton) {
			// Button exists as class property from scene file
			soundButton = this.soundButton;
		} else {
			// Try to find by label in children list
			soundButton = this.children.list.find(child => child.label === 'soundButton' && child.type === 'Container');
		}
		
		let soundButtonResult = null;
		
		if (soundButton) {
			// Button exists from scene file, construct result object
			const soundBtn_Main = soundButton.list.find(child => child.label === 'soundBtn_Main' && child.type === 'NineSlice');
			const soundIcon = soundButton.list.find(child => (child.label === 'soundIcon' || child.texture?.key === 'icon_sound_on_128') && child.type === 'Image');
			
			if (soundIcon) {
				this.soundIcon = soundIcon;
			}
			
			// Apply startScale if needed (button from scene file)
			if (soundButton.scaleX === 1 && soundButton.scaleY === 1) {
				soundButton.setScale(0.75, 0.75);
			}
			
			// Construct button result object for ButtonManager registration
			soundButtonResult = {
				container: soundButton,
				nineslice: soundBtn_Main,
				content: soundIcon,
				label: 'soundButton'
			};
		} else {
			// Button doesn't exist, create it using ButtonFactory
			// Assets should be loaded before Level scene starts, so we can create immediately
			// Verify textures exist for safety
			const btnMainExists = this.textures.exists('Btn_Main');
			const iconExists = this.textures.exists('icon_sound_on_128');
			
			if (!btnMainExists || !iconExists) {
				console.error('[Level] Required textures not found!', {
					Btn_Main: btnMainExists,
					icon_sound_on_128: iconExists
				});
			} else {
				// Center button horizontally, position at bottom with same inset as top
				const insetY = 20; // Vertical inset
				const buttonX = this.scale.width / 2;
				const buttonY = this.scale.height - insetY; // Position from bottom with same inset
				
				soundButtonResult = ButtonFactory.createButton(this, {
					label: 'soundButton',
					buttonType: 'icon',
					icon: 'icon_sound_on_128',
					iconLabel: 'soundIcon',
					startScale: 0.75,
					position: { x: buttonX, y: buttonY },
					aspectRatio: 1.0,
					origin: { x: 0.5, y: 1.0 }  // Center-bottom
					//iconScale: 0.8  // Scale the icon
				});

				if (soundButtonResult) {
					this.soundIcon = soundButtonResult.content;
					
					// Add button to scene (already added by ButtonFactory, but ensure it's in scene)
					this.add.existing(soundButtonResult.container);
				} else {
					console.error('[Level] ButtonFactory.createButton returned null/undefined');
				}
			}
		}
		
		// Find or create info button
		// Check if button already exists from scene file first
		let infoButton = null;
		if (this.infoButton) {
			infoButton = this.infoButton;
		} else {
			infoButton = this.children.list.find(child => child.label === 'infoButton' && child.type === 'Container');
		}
		
		let infoButtonResult = null;
		
		if (infoButton) {
			// Button exists from scene file, construct result object
			const infoBtn_Main = infoButton.list.find(child => child.label === 'infoBtn_Main' && child.type === 'NineSlice');
			const infoIcon = infoButton.list.find(child => (child.label === 'infoIcon' || child.texture?.key === 'icon_info_128') && child.type === 'Image');
			
			if (infoIcon) {
				this.infoIcon = infoIcon;
			}
			
			// Apply startScale if needed
			if (infoButton.scaleX === 1 && infoButton.scaleY === 1) {
				infoButton.setScale(0.75, 0.75);
			}
			
			// Construct button result object
			infoButtonResult = {
				container: infoButton,
				nineslice: infoBtn_Main,
				content: infoIcon,
				label: 'infoButton'
			};
		} else {
			// Button doesn't exist, create it using ButtonFactory
			const btnMainExists = this.textures.exists('Btn_Main');
			const iconExists = this.textures.exists('icon_info_128');
			
			if (!btnMainExists || !iconExists) {
				console.error('[Level] Required textures for infoButton not found!', {
					Btn_Main: btnMainExists,
					icon_info_128: iconExists
				});
			} else {
				// Position infoButton to the right of soundButton
				const insetY = 20; // Same vertical inset as soundButton
				const buttonY = this.scale.height - insetY;
				
				// Calculate button width (aspectRatio 1.0, startScale 0.75)
				const buttonWidth = 150 * 0.75; // 112.5
				const buttonSpacing = 30; // Space between buttons
				
				// If soundButton exists, position relative to it; otherwise center
				let infoButtonX;
				if (soundButtonResult && soundButtonResult.container) {
					// Position to the right of soundButton
					infoButtonX = soundButtonResult.container.x + (buttonWidth / 2) + buttonSpacing + (buttonWidth / 2);
				} else {
					// Fallback: position relative to center
					infoButtonX = (this.scale.width / 2) + buttonWidth + buttonSpacing;
				}
				
				infoButtonResult = ButtonFactory.createButton(this, {
					label: 'infoButton',
					buttonType: 'icon',
					icon: 'icon_info_128',
					iconLabel: 'infoIcon',
					startScale: 0.75,
					position: { x: infoButtonX, y: buttonY },
					aspectRatio: 1.0,
					origin: { x: 0.5, y: 1.0 }  // Center-bottom
				});

				if (infoButtonResult) {
					this.infoIcon = infoButtonResult.content;
					this.add.existing(infoButtonResult.container);
				} else {
					console.error('[Level] ButtonFactory.createButton returned null/undefined for infoButton');
				}
			}
		}
		
		// Store button results for registration after theme is applied
		if (soundButtonResult) {
			this._pendingButtonRegistration = soundButtonResult;
		}
		
		if (infoButtonResult) {
			this._pendingInfoButtonRegistration = infoButtonResult;
		}
		
		// Find or create deal button
		// Check if button already exists from scene file first
		let dealButton = null;
		if (this.dealButton) {
			dealButton = this.dealButton;
		} else {
			dealButton = this.children.list.find(child => child.label === 'dealButton' && child.type === 'Container');
		}
		
		let dealButtonResult = null;
		
		if (dealButton) {
			// Button exists from scene file, construct result object
			const dealBtn_Main = dealButton.list.find(child => child.label === 'dealBtn_Main' && child.type === 'NineSlice');
			const dealText = dealButton.list.find(child => child.type === 'Text');
			
			// Apply startScale if needed
			if (dealButton.scaleX === 1 && dealButton.scaleY === 1) {
				dealButton.setScale(0.75, 0.75);
			}
			
			// Construct button result object
			dealButtonResult = {
				container: dealButton,
				nineslice: dealBtn_Main,
				content: dealText,
				label: 'dealButton'
			};
		} else {
			// Button doesn't exist, create it using ButtonFactory
			const btnMainExists = this.textures.exists('Btn_Main');
			
			if (!btnMainExists) {
				console.error('[Level] Required texture for dealButton not found!', {
					Btn_Main: btnMainExists
				});
			} else {
				// Position dealButton to the right of infoButton
				const insetY = 20; // Same vertical inset as other buttons
				const buttonY = this.scale.height - insetY;
				
				// Calculate button width (aspectRatio 2.0, startScale 0.75)
				// Base width = 150 * 2.0 = 300, scaled = 300 * 0.75 = 225
				const dealButtonWidth = 150 * 2.0 * 0.75; // 225
				const buttonSpacing = 30; // Space between buttons
				
				// If infoButton exists, position relative to it; otherwise use soundButton or center
				let dealButtonX;
				if (infoButtonResult && infoButtonResult.container) {
					// Position to the right of infoButton
					const infoButtonWidth = 150 * 1.0 * 0.75; // 112.5 (aspectRatio 1.0)
					dealButtonX = infoButtonResult.container.x + (infoButtonWidth / 2) + buttonSpacing + (dealButtonWidth / 2);
				} else if (soundButtonResult && soundButtonResult.container) {
					// Fallback: position relative to soundButton
					const soundButtonWidth = 150 * 1.0 * 0.75; // 112.5
					dealButtonX = soundButtonResult.container.x + (soundButtonWidth / 2) + buttonSpacing + (dealButtonWidth / 2);
				} else {
					// Fallback: position relative to center
					dealButtonX = (this.scale.width / 2) + dealButtonWidth / 2 + buttonSpacing;
				}
				
				dealButtonResult = ButtonFactory.createButton(this, {
					label: 'dealButton',
					buttonType: 'text',
					text: 'Deal',
					startScale: 0.75,
					position: { x: dealButtonX, y: buttonY },
					aspectRatio: 2.0,
					origin: { x: 0.5, y: 1.0 }  // Center-bottom
				});

				if (dealButtonResult) {
					this.add.existing(dealButtonResult.container);
				} else {
					console.error('[Level] ButtonFactory.createButton returned null/undefined for dealButton');
				}
			}
		}
		
		if (dealButtonResult) {
			this._pendingDealButtonRegistration = dealButtonResult;
		}

		// Emit onGameInitalized event for theme scriptNodes AFTER buttons are created
		// This ensures the scriptNodes have set up their event listeners first
		if (this.themeData) {
			this.events.emit("onGameInitalized");
			
			// Register buttons with ButtonManager AFTER theme colors are applied
			// Use a short delay to ensure theme script nodes have executed
			this.time.delayedCall(50, () => {
				if (this._pendingButtonRegistration) {
					this.buttonManager.registerButton(this._pendingButtonRegistration, {
						onClick: () => {
							console.log('Sound button clicked!');
						},
						hoverBrightness: 0.2,
						pressDarkness: 0.2,
						hoverScale: 1.05,
						clickScale: 0.95
					});
					this._pendingButtonRegistration = null;
				}
				
				if (this._pendingInfoButtonRegistration) {
					this.buttonManager.registerButton(this._pendingInfoButtonRegistration, {
						onClick: () => {
							console.log('Info button clicked!');
						},
						hoverBrightness: 0.2,
						pressDarkness: 0.2,
						hoverScale: 1.05,
						clickScale: 0.95
					});
					this._pendingInfoButtonRegistration = null;
				}
				
				if (this._pendingDealButtonRegistration) {
					this.buttonManager.registerButton(this._pendingDealButtonRegistration, {
						onClick: () => {
							console.log('Deal button clicked!');
						},
						hoverBrightness: 0.2,
						pressDarkness: 0.2,
						hoverScale: 1.05,
						clickScale: 0.95
					});
					this._pendingDealButtonRegistration = null;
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
