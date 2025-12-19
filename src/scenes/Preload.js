
// You can write more code here

/* START OF COMPILED CODE */

/* START-USER-IMPORTS */
import gameConfig from '../config/game-config.js';
import WebFontFile from '../utils/fonts/WebFontFile.js';
import FontUtils from '../utils/fonts/FontUtils.js';
/* END-USER-IMPORTS */

export default class Preload extends Phaser.Scene {

	constructor() {
		super("Preload");

		/* START-USER-CTR-CODE */
		// Write your code here.
		/* END-USER-CTR-CODE */
	}

	/** @returns {void} */
	editorPreload() {
		// Add cache-busting parameter to ensure asset pack reloads
		const cacheBuster = Date.now();
		console.log('[Preload] Loading asset pack: assets/asset-pack.json');
		this.load.pack("asset-pack", `assets/asset-pack.json?t=${cacheBuster}`);
	}

	/** @returns {void} */
	editorCreate() {

		this.events.emit("scene-awake");
	}

	/* START-USER-CODE */
	progressBar;

	// Write your code here

	customEditorCreate()
	{
		const width = this.scale.width;
		const height = this.scale.height;
		const centerX = width / 2;
		const centerY = height / 2;

		const progressBarWidth = 256;
		const progressBarHeight = 20;
		const progressBarRadius = 6; // Corner radius for rounded corners
		const progressBarX = centerX - (progressBarWidth / 2); // Center the bar
		const progressBarY = centerY + 20; // Position below center

		const llg_newlogo_lite = this.add.image(progressBarX + 128,  progressBarY - 58, "llg-newlogo-lite");
		llg_newlogo_lite.scaleX = 0.5;
		llg_newlogo_lite.scaleY = 0.5;

		const progressBarBg = this.add.graphics();
		progressBarBg.fillGradientStyle(0x000000, 0x000000, 0x1a1a1a, 0x1a1a1a, 1); // Black to dark gray gradient
		progressBarBg.fillRoundedRect(progressBarX, progressBarY, progressBarWidth, progressBarHeight, progressBarRadius);

		// Create progress bar fill with purple gradient
		const progressBar = this.add.graphics();
		progressBar.fillGradientStyle(0x7C3AED, 0x7C3AED, 0xC084FC, 0xC084FC, 1); // Lighter purple gradient
		progressBar.fillRoundedRect(progressBarX, progressBarY, 0, progressBarHeight, progressBarRadius); // Start with 0 width
		this.progressBar = progressBar;

		// Create gold stroke border on top of everything
		const progressBarStroke = this.add.graphics();
		progressBarStroke.lineStyle(2, 0xc78e0f, 1); // Gold border
		progressBarStroke.strokeRoundedRect(progressBarX, progressBarY, progressBarWidth, progressBarHeight, progressBarRadius);
	}

	_themeImageKeys = new Set(); // Track which theme image keys we're loading
	_themeImagesLoaded = 0; // Count of theme images that have completed loading (verified ready)
	_themeImagesTotal = 0; // Total number of theme images to load
	_themeImagesLoading = false; // Flag indicating if theme images are being loaded
	_themeImagesQueued = false; // Flag indicating if theme images have been queued
	_themeImagesVerified = new Set(); // Track which theme images have been verified as ready

	async preload() {
		// Show the loading screen first
		this.editorCreate();
		this.customEditorCreate();

		// Initialize theme image tracking
		this._themeImageKeys.clear();
		this._themeImagesLoaded = 0;
		this._themeImagesTotal = 0;
		this._themeImagesLoading = false;
		this._themeImagesQueued = false;

		this._themeImagesVerified = new Set();
		this._themeImagesEventFired = new Set();
		this._themeImagesFailed = new Set();

		// Store progress bar dimensions for later use
		const progressBarWidth = 256;
		const progressBarHeight = 20;
		const progressBarRadius = 6;
		const centerX = this.scale.width / 2;
		const centerY = this.scale.height / 2;
		const progressBarX = centerX - (progressBarWidth / 2);
		const progressBarY = centerY + 20;

		this._progressBarX = progressBarX;
		this._progressBarY = progressBarY;
		this._progressBarWidth = progressBarWidth;
		this._progressBarHeight = progressBarHeight;
		this._progressBarRadius = progressBarRadius;

		// Reserve progress ranges:
		// 0-85%: Phaser loader progress (common assets + theme images queued)
		// 85-100%: Theme image loading phase (when waiting in create())
		this._LOADER_MAX_PROGRESS = 0.85;

		// Queue common assets FIRST (asset-pack.json with button factory assets)
		// This ensures button textures are loaded before Level scene starts
		this.editorPreload();
		
		// Log what's in the loader queue after queuing common assets
		console.log('[Preload] Common assets queued. Loader queue size:', this.load.list.size);
		
		// Listen for pack file completion to verify asset pack is processed
		this.load.once('filecomplete-pack-asset-pack', () => {
			console.log('[Preload] ✅ Asset pack JSON file loaded');
		});
		
		// Listen for individual asset completions from the pack
		this.load.on('filecomplete-image-Btn_Main', () => {
			console.log('[Preload] ✅ Btn_Main texture loaded');
		});
		this.load.on('filecomplete-image-icon_sound_on_128', () => {
			console.log('[Preload] ✅ icon_sound_on_128 texture loaded');
		});
		this.load.on('filecomplete-image-dino', () => {
			console.log('[Preload] ✅ dino texture loaded');
		});
		
		// Listen for loader errors
		this.load.on('loaderror', (file) => {
			console.error('[Preload] ❌ Load error for file:', file.key, file.type, file.url);
		});
		
		// Listen for loader complete to verify all assets loaded
		this.load.once('complete', () => {
			console.log('[Preload] ✅ Loader complete. Textures available:', {
				Btn_Main: this.textures.exists('Btn_Main'),
				icon_sound_on_128: this.textures.exists('icon_sound_on_128'),
				dino: this.textures.exists('dino'),
				totalTextures: this.textures.list.size
			});
		});

		// CRITICAL: Fetch theme JSON and queue theme-specific assets
		// We do this AFTER queuing common assets, but BEFORE loader starts
		// The loader won't start until preload() completes, so we have time
		await this.loadTheme();
		
		// Log final loader queue size
		console.log('[Preload] All assets queued. Final loader queue size:', this.load.list.size);

		// Set up progress listeners AFTER theme assets are queued
		this.load.on("progress", (progress) => {
			// Cap progress at LOADER_MAX_PROGRESS during normal loading
			// This reserves the remaining 15% for theme image loading phase
			const cappedProgress = Math.min(progress, this._LOADER_MAX_PROGRESS);
			this.updateProgressBar(cappedProgress);
		});
	}

	updateProgressBar(progress)
	{
		if (!this.progressBar || this._progressBarX === undefined) {
			// Progress bar dimensions not initialized yet, skip update
			return;
		}
		
		const clampedProgress = Math.max(0, Math.min(1, progress));
		this.progressBar.clear();
		this.progressBar.fillGradientStyle(0x7C3AED, 0x7C3AED, 0xC084FC, 0xC084FC, 1);
		this.progressBar.fillRoundedRect
		(
			this._progressBarX, 
			this._progressBarY, 
			clampedProgress * this._progressBarWidth, 
			this._progressBarHeight, 
			this._progressBarRadius
		);
	}

	async loadTheme()
	{
		let selectedTheme = gameConfig.theme || 'default';
		console.log(`Loading theme: Themes/${selectedTheme}.json`);

		const cacheBuster = Date.now();
		try 
		{
			const themeResponse = await fetch(`Themes/${selectedTheme}.json?t=${cacheBuster}`);	
			console.log(`Theme loaded: Themes/${selectedTheme}.json`);
			if (themeResponse.ok)
			{
				console.log(`Theme loaded: Themes/${selectedTheme}.json`);

				const themeData = await themeResponse.json();
				// Store theme data on scene for project-agnostic access by scriptNodes
				this.themeData = themeData;
				this._themeImagesLoading = true;
				this.checkType(themeData);
				this._themeImagesQueued = true;

				// Load theme fonts (Google and local) using FontUtils
				await this.loadThemeFonts(themeData);

				// Legacy fontLoader support (backward compatibility)
				if (themeData.fontLoader)
				{
					this.load.addFile(new WebFontFile(this.load, themeData.fontLoader.fonts));
				}

				// Log theme image loading summary
				if (this._themeImagesTotal > 0)
				{
					const allKeys = Array.from(this._themeImageKeys);
					console.log(`[Preload] ✅ Queued ${this._themeImagesTotal} theme image(s) for loading`);
					console.log(`[Preload] 📋 Theme image keys: [${allKeys.join(', ')}]`);

					if (!this.load.isLoading() && this.load.list.size > 0)
					{
						console.log('[Preload] Loader was idle, starting it to load theme images...');
						this.load.start();
					}
				}
				else 
				{
					console.log(`[Preload] No theme images found in theme data`);
				}
			} 
			else
			{
				console.warn(`[Preload] Failed to load theme: Themes/${selectedTheme}.json (status: ${themeResponse.status})`);
				// Continue without theme - game will use defaults
				this._themeImagesQueued = true; // Mark as done even if failed
			}
			
						
		}
		catch (error)
		{
			console.error(`[Preload] Error loading theme: Themes/${selectedTheme}.json`, error);
			this._themeImagesQueued = true;
		}
	
	}

	checkType(themeData)
	{
		//IMAGES
		if (themeData.images && typeof themeData.images === 'object') {
			// Handle simple background structure (images.background.imageKey)
			if (themeData.images.background && themeData.images.background.imageKey) {
				this.loadSimpleBackground(themeData.images.background);
			}
			
			// Handle structured images with type: "image" (backward compatibility)
			for (const value of Object.values(themeData.images))
			{
				if (value && typeof value === 'object' && value.type === "image")
				{
					this.loadImage(value, themeData);
				}
			}
		}
		//AUDIO
		for (const value of Object.values(themeData))
		{
			if (value && typeof value === 'object' && value.type === "audio") {
				this.loadAudio(value, themeData);
			}
		}
	}

	loadSimpleBackground(backgroundConfig)
	{
		if (!backgroundConfig.imageKey || backgroundConfig.imageKey === "")
		{
			console.log(`[Preload] Skipping background: imageKey is empty`);
			return;
		}

		const textureKey = 'background';
		
		// Check if background is already loaded from asset pack (for Phaser Editor compatibility)
		// If it exists, we'll still queue it to allow theme to override, but log it
		if (this.textures.exists(textureKey)) {
			console.log(`[Preload] Background texture "${textureKey}" already exists from asset pack. Theme will override it.`);
		}
		
		this._themeImageKeys.add(textureKey);
		this._themeImagesTotal++;
		console.log(`[Preload] 📦 Queued background image: "${textureKey}" (imageKey: "${backgroundConfig.imageKey}")`);

		let imagePath = "";

		if (backgroundConfig.imageKey.startsWith('http')) 
		{
			imagePath = backgroundConfig.imageKey;
		}
		else 
		{	
			// Loading locally from assets/Images/backgrounds/
			const cacheBuster = Date.now();
			imagePath = `assets/Images/backgrounds/${backgroundConfig.imageKey}.png?t=${cacheBuster}`;
		}

		this.load.image(textureKey, imagePath);
	}

	loadImage(value, themeData)
	{
		if (!value.imageKey || value.imageKey === "")
		{
			console.log(`Skipping load for ${value.key}: imageKey is empty`);
			return;
		}

		this._themeImageKeys.add(value.key);
		this._themeImagesTotal++;
		console.log(`[Preload] 📦 Queued theme image: "${value.key}" (Total: ${this._themeImagesTotal})`);

		let imageKey = "";

		if (value.imageKey.startsWith('http')) 
		{
			imageKey = value.imageKey
		}
		else 
		{	
			//Loading Locally - add cache-busting parameter to ensure we get the latest image
			const cacheBuster = Date.now();
			imageKey = `assets/Images/${value.key}/${value.imageKey}.png?t=${cacheBuster}`;
		}

		//Is SpriteSheet?
		if (value.imageWidth || value.imageHeight) 
		{
			this.load.spritesheet(value.key, imageKey,
			{
				frameWidth: value.imageWidth,
				frameHeight: value.imageHeight
			});
		}
		else
		{
			this.load.image(value.key, imageKey);
		}		
	}

	loadAudio(value, themeData)
	{
		if (!value.audioKey || value.audioKey === "") {
			console.log(`Skipping load for ${value.key}: audioKey is empty`);
			return;
		}

		let audioPath = "";

		console.log(`Loading audio: key="${value.key}", audioKey="${value.audioKey}"`);

		if (value.audioKey.startsWith('http')) 
		{
			audioPath = value.audioKey;
		}
		else 
		{	
			// Loading Locally - add cache-busting parameter to ensure we get the latest audio
			const cacheBuster = Date.now();
			audioPath = `assets/audio/music/${value.audioKey}?t=${cacheBuster}`;
		}

		this.load.audio(value.key, audioPath);
	}

	/**
	 * Load theme fonts (Google and local) using FontUtils
	 * @param {Object} themeData - Theme data object with fonts.google and fonts.local arrays
	 */
	async loadThemeFonts(themeData) {
		if (!themeData || !themeData.fonts) {
			console.log('[Preload] No fonts section in theme data');
			return;
		}

		const promises = [];

		// Load Google Fonts using FontUtils
		if (themeData.fonts.google && themeData.fonts.google.length > 0) {
			console.log('[Preload] 📝 Loading Google Fonts:', themeData.fonts.google);
			promises.push(FontUtils.loadFonts(themeData.fonts.google));
		}

		// Load local fonts via WebFont.js
		if (themeData.fonts.local && themeData.fonts.local.length > 0) {
			console.log('[Preload] 📁 Loading local fonts:', themeData.fonts.local);
			promises.push(this.loadLocalFonts(themeData.fonts.local));
		}

		if (promises.length === 0) {
			console.log('[Preload] ℹ️ No fonts to load for this theme');
			return;
		}

		await Promise.all(promises);

		// Wait for fonts to be processed by browser
		const waitForFontProcessing = () => {
			if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
				return document.fonts.ready;
			}
			// Delay to give fonts time to process
			return new Promise(resolve => setTimeout(resolve, 300));
		};
		await waitForFontProcessing();

		console.log('[Preload] ✅ Theme font loading completed');
	}

	/**
	 * Load local fonts via WebFont.js
	 * @param {Array} localFonts - Array of local font objects with family and css properties
	 */
	async loadLocalFonts(localFonts) {
		return new Promise((resolve) => {
			// Check if WebFont is available
			if (typeof WebFont === 'undefined') {
				console.warn('[Preload] ❌ WebFont not available, skipping local font loading');
				resolve();
				return;
			}

			const families = localFonts.map(font => font.family);
			const urls = localFonts.map(font => font.css);

			WebFont.load({
				custom: {
					families: families,
					urls: urls
				},
				active: () => {
					console.log(`[Preload] ✅ Loaded local fonts: ${families.join(', ')}`);
					// Small delay to ensure @font-face rules are fully processed by browser
					setTimeout(() => {
						resolve();
					}, 50);
				},
				inactive: () => {
					console.warn(`[Preload] ❌ Failed to load local fonts: ${families.join(', ')}`);
					resolve(); // Don't fail theme loading for font issues
				}
			});
		});
	}

	async create() {
		// Verify common assets are loaded before starting Level scene
		const btnMainExists = this.textures.exists('Btn_Main');
		const iconExists = this.textures.exists('icon_sound_on_128');
		const dinoExists = this.textures.exists('dino');
		
		console.log('[Preload] Asset verification before Level start:', {
			Btn_Main: btnMainExists,
			icon_sound_on_128: iconExists,
			dino: dinoExists,
			totalTextures: this.textures.list.size
		});

		// Ensure fonts are ready before starting Level scene
		if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
			await document.fonts.ready;
			console.log('[Preload] ✅ Fonts ready, starting Level scene');
		} else {
			// Fallback delay if document.fonts is not available
			await new Promise(resolve => setTimeout(resolve, 100));
			console.log('[Preload] ✅ Starting Level scene (font check unavailable)');
		}

		// Pass theme data to Level scene before starting
		const levelScene = this.scene.get("Level");
		if (levelScene && this.themeData) {
			levelScene.themeData = this.themeData;
		}

		this.scene.start("Level");
	}

	/* END-USER-CODE */
}

/* END OF COMPILED CODE */

// You can write more code here
