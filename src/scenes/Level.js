
// You can write more code here

/* START OF COMPILED CODE */

import ScreenAnchor from "../scriptNodes/basics/ScreenAnchor.js";
import Text from "../prefabs/ui/Text.js";
import MusicManager from "../prefabs/audio/MusicManager.js";
import StateManager from "../prefabs/game/StateManager.js";
/* START-USER-IMPORTS */
import BackgroundScalingService from '../services/ui/BackgroundScalingService.js';
import ButtonFactory from '../utils/ui/ButtonFactory.js';
import ButtonManager from '../services/UI/ButtonManager.js';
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

		// dino
		const dino = this.add.image(540, 288, "dino");
		dino.setInteractive(new Phaser.Geom.Rectangle(0, 0, 250, 250), Phaser.Geom.Rectangle.Contains);

		// screenAnchor
		new ScreenAnchor(dino);

		// welcome
		const welcome = this.add.text(540, 478, "", {});
		welcome.setOrigin(0.5, 0.5);
		welcome.text = "THIS IS REGULAR TEXT";
		welcome.setStyle({ "fontFamily": "Lato-Bold", "fontSize": "30px" });

		// screenAnchor_1
		new ScreenAnchor(welcome);

		// text
		const text = new Text(this, 540, 535);
		this.add.existing(text);

		// screenAnchor_2
		new ScreenAnchor(text);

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

		this.events.emit("scene-awake");
	}

	/** @type {Phaser.GameObjects.Image} */
	dino;
	/** @type {Phaser.GameObjects.Text} */
	welcome;

	/* START-USER-CODE */

	// Write more your code here

	create() {

		this.editorCreate();

		// Initialize ButtonManager for button interactions
		this.buttonManager = new ButtonManager(this);

		// Load and scale background if available
		if (this.textures.exists('background')) {
			const centerX = this.scale.width / 2;
			const centerY = this.scale.height / 2;
			this.background = this.add.image(centerX, centerY, 'background');
			this.background.setOrigin(0.5, 0.5);
			this.background.setDepth(-1000);
			
			// Initialize background scaling service for automatic resize scaling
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

		// Create test sound button using ButtonFactory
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
			const soundButtonResult = ButtonFactory.createButton(this, {
				label: 'soundButton',
				buttonType: 'icon',
				icon: 'icon_sound_on_128',
				iconLabel: 'soundIcon',
				iconScale: 0.75,
				size: 'small',
				position: { x: 100, y: 100 },
				themeSupport: true
			});

			if (soundButtonResult) {
				const soundButton = soundButtonResult.container;
				const soundBtn_Main = soundButtonResult.nineslice;
				this.soundIcon = soundButtonResult.content;
				
				// Add button to scene
				this.add.existing(soundButton);
				
				// Store button result for registration after theme is applied
				this._pendingButtonRegistration = soundButtonResult;
			} else {
				console.error('[Level] ButtonFactory.createButton returned null/undefined');
			}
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
