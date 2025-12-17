
// You can write more code here

/* START OF COMPILED CODE */

import ScreenAnchor from "../scriptNodes/basics/ScreenAnchor.js";
import Text from "../prefabs/ui/Text.js";
import MusicManager from "../prefabs/audio/MusicManager.js";
import StateManager from "../prefabs/game/StateManager.js";
/* START-USER-IMPORTS */
import BackgroundScalingService from '../services/ui/BackgroundScalingService.js';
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

		this.dino.on("pointerdown", () => {

			this.welcome.text = "Hello, World!";
		});
	}

	/* END-USER-CODE */
}

/* END OF COMPILED CODE */

// You can write more code here
