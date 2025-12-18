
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
		
		// Store button reference if it exists from scene file
		const soundButtonFromScene = this.children.list.find(child => child.label === 'soundButton' && child.type === 'Container');
		if (soundButtonFromScene) {
			this.soundButton = soundButtonFromScene;
		}

		this.events.emit("scene-awake");
	}

	/** @type {Phaser.GameObjects.Image} */
	dino;
	/** @type {Phaser.GameObjects.Text} */
	welcome;
	/** @type {Phaser.GameObjects.Container} */
	soundButton;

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
				const insetY = 0; // Vertical inset
				const buttonX = this.scale.width / 2;
				const buttonY = this.scale.height - insetY; // Position from bottom with same inset
				
				soundButtonResult = ButtonFactory.createButton(this, {
					label: 'soundButton',
					buttonType: 'icon',
					icon: 'icon_sound_on_128',
					iconLabel: 'soundIcon',
					startScale: 0.75,
					position: { x: buttonX, y: buttonY },
					aspectRatio: 3.0,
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
		
		// Store button result for registration after theme is applied (if it exists)
		if (soundButtonResult) {
			this._pendingButtonRegistration = soundButtonResult;
		}

		// Emit onGameInitalized event for theme scriptNodes AFTER buttons are created
		// This ensures the scriptNodes have set up their event listeners first
		if (this.themeData) {
			this.events.emit("onGameInitalized");
			
			// Register button with ButtonManager AFTER theme colors are applied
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
