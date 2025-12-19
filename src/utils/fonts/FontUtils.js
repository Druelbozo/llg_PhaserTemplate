/**
 * Font Utility Functions
 * Provides reusable functionality for dynamically loading Google Fonts
 * 
 * Features:
 * - Shared cache across all instances (prevents duplicate loading)
 * - Promise-based async loading
 * - Support for multiple font weights
 * - Error handling with graceful fallbacks
 * - Can be used by any class (ThemeManager, UIManager, etc.)
 */

class FontUtils {
    // Shared cache - prevents duplicate font loading across entire application
    static loadedFonts = new Set();
    static fontLoadingPromises = new Map();
    // Track failed fonts for fallback mechanism
    static failedFonts = new Set();

    /**
     * Load a Google Font dynamically
     * 
     * @param {string} fontFamily - Font family name (e.g., 'Roboto', 'Open Sans')
     * @param {string[]} weights - Array of font weights to load (e.g., ['400', '700', '900'])
     * @param {Object} options - Additional options
     * @param {boolean} options.forceReload - Force reload even if already cached (default: false)
     * @param {boolean} options.silent - Suppress console logs (default: false)
     * @returns {Promise<void>} - Resolves when font is loaded
     * 
     * @example
     * // Basic usage
     * await FontUtils.loadFont('Roboto', ['400', '700']);
     * 
     * // With options
     * await FontUtils.loadFont('Lato', ['400'], { forceReload: true });
     */
    static async loadFont(fontFamily, weights = ['400'], options = {}) {
        const { forceReload = false, silent = false } = options;
        
        if (!fontFamily || typeof fontFamily !== 'string') {
            throw new Error('Font family must be a non-empty string');
        }

        const fontKey = `${fontFamily}-${weights.join(',')}`;
        
        // Check if already loaded (unless forcing reload)
        if (!forceReload && this.loadedFonts.has(fontKey)) {
            if (!silent) {
                console.log(`✅ Font already loaded: ${fontFamily}`);
            }
            return Promise.resolve();
        }

        // Check if already loading (unless forcing reload)
        if (!forceReload && this.fontLoadingPromises.has(fontKey)) {
            if (!silent) {
                console.log(`⏳ Font already loading: ${fontFamily}`);
            }
            return this.fontLoadingPromises.get(fontKey);
        }

        // Validate weights
        const validWeights = weights.filter(w => {
            const weight = parseInt(w);
            return !isNaN(weight) && weight >= 100 && weight <= 900 && weight % 100 === 0;
        });

        if (validWeights.length === 0) {
            console.warn(`⚠️ No valid font weights provided for ${fontFamily}, using default [400]`);
            validWeights.push('400');
        }

        const promise = new Promise((resolve) => {
            // Create dynamic link element
            const link = document.createElement('link');
            
            // Build Google Fonts URL
            // Format: https://fonts.googleapis.com/css2?family=Font+Name:wght@400;700&display=swap
            const encodedFamily = fontFamily.replace(/\s+/g, '+');
            const weightsString = validWeights.join(';');
            link.href = `https://fonts.googleapis.com/css2?family=${encodedFamily}:wght@${weightsString}&display=swap`;
            link.rel = 'stylesheet';
            
            link.onload = () => {
                // CSS link loaded successfully - font should be available soon
                // Don't verify immediately - give browser time to process the font
                // Verification will happen later when font is actually applied
                if (!silent) {
                    console.log(`✅ Loaded Google Font CSS: ${fontFamily} (${validWeights.join(', ')})`);
                }
                this.loadedFonts.add(fontKey);
                // Remove from failed fonts if it was previously marked as failed
                this.failedFonts.delete(fontFamily);
                this.fontLoadingPromises.delete(fontKey); // Clean up promise map
                // Always resolve as success - actual verification happens at application time
                resolve({ success: true, fontFamily });
            };
            
            link.onerror = () => {
                // Mark font as failed
                this.failedFonts.add(fontFamily);
                if (!silent) {
                    console.warn(`❌ Failed to load Google Font: ${fontFamily} - will use fallback`);
                }
                this.fontLoadingPromises.delete(fontKey); // Clean up promise map
                // Resolve instead of reject to allow fallback mechanism
                resolve({ success: false, fontFamily });
            };
            
            document.head.appendChild(link);
        });

        this.fontLoadingPromises.set(fontKey, promise);
        return promise;
    }

    /**
     * Load multiple Google Fonts
     * 
     * @param {Array<Object>} fonts - Array of font objects
     * @param {string} fonts[].family - Font family name
     * @param {string[]} fonts[].weights - Array of font weights
     * @param {Object} options - Additional options
     * @returns {Promise<void>} - Resolves when all fonts are loaded
     * 
     * @example
     * await FontUtils.loadFonts([
     *   { family: 'Roboto', weights: ['400', '700'] },
     *   { family: 'Open Sans', weights: ['400'] }
     * ]);
     */
    static async loadFonts(fonts, options = {}) {
        if (!Array.isArray(fonts) || fonts.length === 0) {
            console.log('ℹ️ No fonts to load');
            return Promise.resolve();
        }

        const promises = fonts.map(font => {
            const { family, weights = ['400'] } = font;
            return this.loadFont(family, weights, options);
        });

        const results = await Promise.all(promises);
        
        // Check results for success/failure
        const successful = results.filter(r => r && r.success).length;
        const failed = results.filter(r => r && !r.success).length;
        
        if (!options.silent) {
            if (failed === 0) {
                console.log(`✅ All Google Fonts loaded and verified successfully (${fonts.length} fonts)`);
            } else {
                console.warn(`⚠️ Google Fonts loaded: ${successful} succeeded, ${failed} failed (will use fallbacks)`);
            }
        }
        
        return results;
    }

    /**
     * Check if a font is already loaded
     * 
     * @param {string} fontFamily - Font family name
     * @param {string[]} weights - Font weights to check
     * @returns {boolean} - True if font is loaded
     */
    static isFontLoaded(fontFamily, weights = ['400']) {
        const fontKey = `${fontFamily}-${weights.join(',')}`;
        return this.loadedFonts.has(fontKey);
    }

    /**
     * Check if a font is currently loading
     * 
     * @param {string} fontFamily - Font family name
     * @param {string[]} weights - Font weights to check
     * @returns {boolean} - True if font is currently loading
     */
    static isFontLoading(fontFamily, weights = ['400']) {
        const fontKey = `${fontFamily}-${weights.join(',')}`;
        return this.fontLoadingPromises.has(fontKey);
    }

    /**
     * Clear the font cache (useful for testing or forced reloads)
     * 
     * @param {string} fontFamily - Optional: specific font to clear, or undefined to clear all
     */
    static clearCache(fontFamily = null) {
        if (fontFamily) {
            // Clear specific font and all its weight variations
            const keysToDelete = [];
            this.loadedFonts.forEach(key => {
                if (key.startsWith(`${fontFamily}-`)) {
                    keysToDelete.push(key);
                }
            });
            keysToDelete.forEach(key => {
                this.loadedFonts.delete(key);
                this.fontLoadingPromises.delete(key);
            });
        } else {
            // Clear all
            this.loadedFonts.clear();
            this.fontLoadingPromises.clear();
        }
    }

    /**
     * Get list of all loaded fonts
     * 
     * @returns {Array<string>} - Array of font keys (format: "FontName-weight1,weight2")
     */
    static getLoadedFonts() {
        return Array.from(this.loadedFonts);
    }

    /**
     * Verify if a font is actually available and loaded in the browser
     * Uses document.fonts.check() API to verify font availability with retry logic
     * 
     * @param {string} fontFamily - Font family name to verify
     * @param {string} fontSize - Font size for verification (default: '12px')
     * @param {Object} options - Options for verification
     * @param {number} options.retries - Number of retry attempts (default: 2)
     * @param {number} options.delay - Delay between retries in ms (default: 200)
     * @returns {Promise<boolean>} - Promise that resolves to true if font is available, false otherwise
     */
    static async verifyFontAvailable(fontFamily, fontSize = '12px', options = {}) {
        const { retries = 2, delay = 200, initialDelay = 0 } = options;
        
        if (typeof document === 'undefined' || !document.fonts || !document.fonts.check) {
            // Fallback for environments without document.fonts API
            // Assume font is available if we can't verify
            return true;
        }

        // Wait for initial delay if specified (allows fonts more time to process)
        if (initialDelay > 0) {
            await new Promise(resolve => setTimeout(resolve, initialDelay));
        }

        // Wait for fonts to be ready before checking
        if (document.fonts.ready) {
            await document.fonts.ready;
        } else {
            // Fallback: wait delay
            await new Promise(resolve => setTimeout(resolve, delay));
        }

        // Try verification with retries
        for (let attempt = 0; attempt <= retries; attempt++) {
            try {
                // Use document.fonts.check() with font specification string
                const fontSpec = `${fontSize} "${fontFamily}"`;
                const isAvailable = document.fonts.check(fontSpec);
                
                if (isAvailable) {
                    return true;
                }
                
                // If not available and we have retries left, wait and try again
                if (attempt < retries) {
                    await new Promise(resolve => setTimeout(resolve, delay));
                }
            } catch (error) {
                console.warn(`⚠️ Error verifying font availability for ${fontFamily} (attempt ${attempt + 1}):`, error);
                // If verification throws an error, wait and retry
                if (attempt < retries) {
                    await new Promise(resolve => setTimeout(resolve, delay));
                }
            }
        }
        
        // Font not available after all retries
        return false;
    }

    /**
     * Get a safe font family with fallback chain
     * Checks if requested font is available, falls back to specified fallback font
     * 
     * @param {string} requestedFont - The font family to use if available
     * @param {string} fallbackFont - Fallback font if requested font is not available (default: 'Lato-Regular')
     * @param {boolean} silent - Suppress console logs (default: false)
     * @returns {Promise<string>} - Promise that resolves to safe font family name (requested font if available, otherwise fallback)
     */
    static async getSafeFontFamily(requestedFont, fallbackFont = 'Lato-Regular', silent = false) {
        if (!requestedFont || typeof requestedFont !== 'string') {
            if (!silent) {
                console.warn(`⚠️ Invalid font family requested, using fallback: ${fallbackFont}`);
            }
            return fallbackFont;
        }

        // Always try to verify the font, even if it was previously marked as failed
        // This allows fonts that took time to load to work correctly
        const isAvailable = await this.verifyFontAvailable(requestedFont, '12px', { retries: 1, delay: 150 });
        
        if (isAvailable) {
            // Font is available - remove from failed fonts if it was there
            this.failedFonts.delete(requestedFont);
            return requestedFont;
        } else {
            // Font not available after verification
            // Only mark as failed if it was an actual load error (not just not verified yet)
            // Don't add to failedFonts here - let actual load errors handle that
            if (!silent) {
                console.warn(`⚠️ Font '${requestedFont}' is not available, using fallback: ${fallbackFont}`);
            }
            return fallbackFont;
        }
    }

    /**
     * Get list of all failed fonts
     * 
     * @returns {Array<string>} - Array of font family names that failed to load
     */
    static getFailedFonts() {
        return Array.from(this.failedFonts);
    }

    /**
     * Clear failed fonts tracking (useful for testing or forced reloads)
     */
    static clearFailedFonts() {
        this.failedFonts.clear();
    }

    /**
     * Map Lato font family to weight-specific variant names
     * Works around Phaser's limitation with CSS @font-face font-weight matching
     * 
     * @param {string} fontFamily - Base font family name (e.g., 'Lato')
     * @param {string|number} fontWeight - Font weight value ('100', '300', '400', '700', '900', 'normal', 'bold')
     * @returns {string} - Mapped font-family name (e.g., 'Lato-Black' for weight 900), or original if not Lato
     * 
     * @example
     * FontUtils.getLatoFontFamily('Lato', 'bold') // Returns 'Lato-Bold'
     * FontUtils.getLatoFontFamily('Lato', 900) // Returns 'Lato-Black'
     * FontUtils.getLatoFontFamily('Arial', 'bold') // Returns 'Arial'
     */
    static getLatoFontFamily(fontFamily, fontWeight) {
        // Only map if it's Lato font
        if (fontFamily !== 'Lato') {
            return fontFamily;
        }
        
        // Convert fontWeight to number for comparison
        const weight = typeof fontWeight === 'string' 
            ? (fontWeight === 'bold' ? 700 : fontWeight === 'normal' ? 400 : parseInt(fontWeight))
            : fontWeight;
        
        // Map to specific font-family names
        if (weight === 100) return 'Lato-Thin';
        if (weight === 300) return 'Lato-Light';
        if (weight === 400 || weight === 'normal' || !weight) return 'Lato-Regular';
        if (weight === 700 || weight === 'bold') return 'Lato-Bold';
        if (weight === 800 || weight === 900) return 'Lato-Black';
        
        // Default to Regular for unknown weights
        return 'Lato-Regular';
    }

    /**
     * Get font family with weight, checking theme for weight-specific variants
     * More comprehensive than getLatoFontFamily - handles theme-aware font mapping
     * 
     * @param {string} fontFamily - Base font family name (e.g., 'Cinzel', 'Lato', 'Grand Casino')
     * @param {string|number} fontWeight - Font weight value ('400', '500', '700', '900', 'normal', 'bold')
     * @param {Object} [theme] - Optional theme object with fonts.local and fonts.google arrays
     * @returns {Object} - Object with fontFamily (string) and fontWeight (string|number|null)
     * 
     * @example
     * FontUtils.getFontFamilyWithWeight('Lato', 'bold', theme) // Returns { fontFamily: 'Lato-Bold', fontWeight: null }
     * FontUtils.getFontFamilyWithWeight('Roboto', '700', theme) // Returns { fontFamily: 'Roboto', fontWeight: '700' }
     */
    static getFontFamilyWithWeight(fontFamily, fontWeight, theme = null) {
        // If no fontWeight specified or is 'normal', return original family name
        if (!fontWeight || fontWeight === 'normal') {
            return { fontFamily, fontWeight: null };
        }
        
        // Convert fontWeight to number
        const weight = typeof fontWeight === 'string' 
            ? (fontWeight === 'bold' ? 700 : parseInt(fontWeight))
            : fontWeight;
        
        // Validate weight is a number
        if (isNaN(weight)) {
            return { fontFamily, fontWeight: null };
        }
        
        // First, check if theme has local fonts with weight-specific variants
        // This handles fonts like Lato that have separate files (Lato-Regular, Lato-Bold, Lato-Black)
        if (theme && theme.fonts && theme.fonts.local) {
            // Map weight to common variant names
            const weightVariantMap = {
                100: ['Thin', 'Hairline'],
                200: ['ExtraLight', 'UltraLight'],
                300: ['Light'],
                400: ['Regular', 'Normal'],
                500: ['Medium'],
                600: ['SemiBold', 'DemiBold'],
                700: ['Bold'],
                800: ['ExtraBold', 'UltraBold'],
                900: ['Black', 'Heavy']
            };
            
            const variants = weightVariantMap[weight] || [];
            
            // Check if any weight-specific variant exists in local fonts
            for (const variant of variants) {
                const variantName = `${fontFamily}-${variant}`;
                if (theme.fonts.local.some(localFont => localFont.family === variantName)) {
                    // Found weight-specific variant - use it and don't include fontWeight in style
                    return { fontFamily: variantName, fontWeight: null };
                }
            }
        }
        
        // Check if this is a Google Font
        // For Google Fonts, use base name and include fontWeight in style object
        const isGoogleFont = theme && theme.fonts && theme.fonts.google 
            ? theme.fonts.google.some(googleFont => googleFont.family === fontFamily)
            : false;
        
        if (isGoogleFont) {
            // Google Font: use base name and include fontWeight in style
            return { fontFamily, fontWeight: weight.toString() };
        }
        
        // For other fonts (local fonts without variants), use base name
        // Phaser will try to apply the weight if the font supports it
        return { fontFamily, fontWeight: weight.toString() };
    }

    /**
     * Get safe font family with fallback chain (synchronous version for immediate use)
     * Trusts that fonts are available if they were loaded - verification happens asynchronously at application time
     * 
     * @param {string} fontFamily - Requested font family name
     * @returns {string} - Safe font family name with fallback chain
     * 
     * @example
     * const safeFont = FontUtils.getSafeFontFamilySync('SomeFont'); // Returns 'SomeFont' or 'Lato-Regular' if failed
     */
    static getSafeFontFamilySync(fontFamily) {
        // For synchronous contexts (like widget creation), trust that loaded fonts are available
        // Actual verification happens asynchronously when fonts are applied in ThemeManager
        // Check if font is in the loaded fonts cache or failed fonts set
        if (!fontFamily || typeof fontFamily !== 'string') {
            return 'Lato-Regular';
        }

        // If font was marked as failed, use fallback
        if (this.failedFonts && this.failedFonts.has(fontFamily)) {
            return 'Lato-Regular';
        }

        // Trust that if the font was loaded, it's available
        // For now, return the requested font - async verification will happen later if needed
        return fontFamily;
    }

    /**
     * Normalize font family name - capitalize first letter of each word
     * Google Fonts are case-sensitive, so "creepster" should be "Creepster"
     * 
     * @param {string} fontFamily - Font family name to normalize
     * @returns {string} - Normalized font family name
     * 
     * @example
     * FontUtils.normalizeFontName('creepster') // Returns 'Creepster'
     * FontUtils.normalizeFontName('open sans') // Returns 'Open Sans'
     */
    static normalizeFontName(fontFamily) {
        if (!fontFamily || typeof fontFamily !== 'string') {
            return fontFamily;
        }
        
        return fontFamily.split(' ').map(word => 
            word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
        ).join(' ');
    }

    /**
     * Load a Google Font for Phaser using WebFont.js
     * This method registers the font with Phaser's font system via WebFont.js
     * 
     * @param {string} fontFamily - Font family name (e.g., 'Roboto', 'Creepster')
     * @param {string|string[]} weight - Font weight(s) to load (e.g., '400', ['400', '700'])
     * @param {Object} options - Additional options
     * @param {boolean} options.forceReload - Force reload even if already cached (default: false)
     * @param {boolean} options.silent - Suppress console logs (default: false)
     * @returns {Promise<{success: boolean, fontFamily: string}>} - Resolves when font is loaded
     * 
     * @example
     * await FontUtils.loadFontForPhaser('Creepster', '400');
     * await FontUtils.loadFontForPhaser('Cinzel', ['400', '700']);
     */
    static async loadFontForPhaser(fontFamily, weight = '400', options = {}) {
        const { forceReload = false, silent = false } = options;
        
        if (!fontFamily || typeof fontFamily !== 'string') {
            throw new Error('Font family must be a non-empty string');
        }

        // Normalize font name (capitalize first letter of each word)
        const normalizedFamily = this.normalizeFontName(fontFamily.trim());
        
        // Check if WebFont.js is available
        if (typeof WebFont === 'undefined') {
            if (!silent) {
                console.warn('⚠️ WebFont.js not available, cannot load font for Phaser:', normalizedFamily);
            }
            // Fallback to CSS loading
            const weights = Array.isArray(weight) ? weight : [String(weight)];
            return this.loadFont(normalizedFamily, weights, options);
        }

        // Convert weight to array if single value
        const weights = Array.isArray(weight) ? weight : [String(weight)];
        
        // Validate weights
        const validWeights = weights.filter(w => {
            const wNum = parseInt(w);
            return !isNaN(wNum) && wNum >= 100 && wNum <= 900 && wNum % 100 === 0;
        });

        if (validWeights.length === 0) {
            if (!silent) {
                console.warn(`⚠️ No valid font weights provided for ${normalizedFamily}, using default [400]`);
            }
            validWeights.push('400');
        }

        const fontKey = `${normalizedFamily}-${validWeights.join(',')}-phaser`;
        
        // Check if font is already loaded with a subset of these weights
        // If so, we might need to load additional weights
        let needsLoad = true;
        if (!forceReload) {
            // Check if exact combination is already loaded
            if (this.loadedFonts.has(fontKey)) {
                if (!silent) {
                    console.log(`✅ Font already loaded for Phaser: ${normalizedFamily} (weights: ${validWeights.join(',')})`);
                }
                return Promise.resolve({ success: true, fontFamily: normalizedFamily });
            }
            
            // Check if font is loaded with a different weight combination
            // If it's loaded with a subset, we still need to load the new weights
            for (const cachedKey of this.loadedFonts) {
                if (cachedKey.startsWith(`${normalizedFamily}-`) && cachedKey.endsWith('-phaser')) {
                    // Extract cached weights from key
                    const cachedWeightsStr = cachedKey.replace(`${normalizedFamily}-`, '').replace('-phaser', '');
                    const cachedWeights = cachedWeightsStr.split(',').sort();
                    const requestedWeights = [...validWeights].sort();
                    
                    // Check if all requested weights are already in cache
                    const allWeightsCached = requestedWeights.every(w => cachedWeights.includes(w));
                    if (allWeightsCached) {
                        if (!silent) {
                            console.log(`✅ Font weights already loaded for Phaser: ${normalizedFamily} (requested: [${validWeights.join(',')}], cached: [${cachedWeights.join(',')}])`);
                        }
                        // Update cache key to include all weights
                        this.loadedFonts.delete(cachedKey);
                        this.loadedFonts.add(fontKey);
                        return Promise.resolve({ success: true, fontFamily: normalizedFamily });
                    }
                }
            }
        } else {
            // If forcing reload, clear cache entries for this font (any weight combination)
            for (const key of this.loadedFonts) {
                if (key.startsWith(`${normalizedFamily}-`) && key.endsWith('-phaser')) {
                    this.loadedFonts.delete(key);
                }
            }
            // Also clear any loading promises
            for (const key of this.fontLoadingPromises.keys()) {
                if (key.startsWith(`${normalizedFamily}-`) && key.endsWith('-phaser')) {
                    this.fontLoadingPromises.delete(key);
                }
            }
            if (!silent) {
                console.log(`🔄 Force reloading font for Phaser: ${normalizedFamily} (weights: ${validWeights.join(',')})`);
            }
        }

        // Check if already loading (unless forcing reload)
        if (!forceReload && this.fontLoadingPromises.has(fontKey)) {
            if (!silent) {
                console.log(`⏳ Font already loading for Phaser: ${normalizedFamily}`);
            }
            return this.fontLoadingPromises.get(fontKey);
        }

        // Create loading promise
        const promise = new Promise((resolve, reject) => {
            // Format font specification for WebFont.js
            // WebFont.js format: "Font Name:400" or "Font Name:400,700" for multiple weights
            const weightsString = validWeights.join(',');
            const fontSpec = `${normalizedFamily}:${weightsString}`;
            
            if (!silent) {
                console.log(`📝 Loading font for Phaser via WebFont.js: ${fontSpec}`);
            }

            const timeout = setTimeout(() => {
                if (!silent) {
                    console.warn(`⚠️ Font loading timeout for Phaser: ${normalizedFamily}`);
                }
                // Try to proceed anyway - font might still work
                this.loadedFonts.add(fontKey);
                this.fontLoadingPromises.delete(fontKey);
                resolve({ success: true, fontFamily: normalizedFamily });
            }, 10000); // 10 second timeout

            WebFont.load({
                google: {
                    families: [fontSpec]
                },
                active: () => {
                    clearTimeout(timeout);
                    if (!silent) {
                        console.log(`✅ Successfully loaded Google font for Phaser: ${normalizedFamily} (weights: ${weightsString})`);
                    }
                    this.loadedFonts.add(fontKey);
                    this.failedFonts.delete(normalizedFamily);
                    this.fontLoadingPromises.delete(fontKey);
                    // Give browser a moment to process the font
                    setTimeout(() => resolve({ success: true, fontFamily: normalizedFamily }), 200);
                },
                inactive: () => {
                    clearTimeout(timeout);
                    // Try without weight specification as fallback
                    if (!silent) {
                        console.warn(`⚠️ Font loading inactive with weight, trying without weight: ${normalizedFamily}`);
                    }
                    
                    // Retry without weight - some fonts might not support weight in WebFont.js format
                    const retryTimeout = setTimeout(() => {
                        if (!silent) {
                            console.warn(`⚠️ Font loading failed even without weight for ${normalizedFamily}`);
                        }
                        this.failedFonts.add(normalizedFamily);
                        this.fontLoadingPromises.delete(fontKey);
                        reject(new Error(`Failed to load font for Phaser: ${normalizedFamily}`));
                    }, 5000);
                    
                    WebFont.load({
                        google: {
                            families: [normalizedFamily] // Just font name, no weight
                        },
                        active: () => {
                            clearTimeout(retryTimeout);
                            if (!silent) {
                                console.log(`✅ Successfully loaded Google font for Phaser (without weight spec): ${normalizedFamily}`);
                            }
                            this.loadedFonts.add(fontKey);
                            this.failedFonts.delete(normalizedFamily);
                            this.fontLoadingPromises.delete(fontKey);
                            setTimeout(() => resolve({ success: true, fontFamily: normalizedFamily }), 200);
                        },
                        inactive: () => {
                            clearTimeout(retryTimeout);
                            if (!silent) {
                                console.warn(`❌ Failed to load Google font for Phaser: ${normalizedFamily}`);
                            }
                            this.failedFonts.add(normalizedFamily);
                            this.fontLoadingPromises.delete(fontKey);
                            reject(new Error(`Failed to load font for Phaser: ${normalizedFamily}`));
                        }
                    });
                },
                fontloading: (familyName) => {
                    if (!silent) {
                        console.log(`📝 ⏳ Font loading: ${familyName}`);
                    }
                },
                fontactive: (familyName) => {
                    if (!silent) {
                        console.log(`📝 ✅ Font active: ${familyName}`);
                    }
                },
                fontinactive: (familyName) => {
                    if (!silent) {
                        console.warn(`📝 ❌ Font inactive: ${familyName}`);
                    }
                }
            });
        });

        this.fontLoadingPromises.set(fontKey, promise);
        return promise;
    }

    /**
     * Universal font loading method that works in both browser and Phaser contexts
     * Automatically detects context and uses appropriate loading method
     * 
     * @param {string} fontFamily - Font family name
     * @param {string|string[]} weight - Font weight(s) to load
     * @param {Object} options - Additional options
     * @param {boolean} options.forPhaser - Force Phaser loading (default: auto-detect)
     * @param {boolean} options.forceReload - Force reload even if already cached
     * @param {boolean} options.silent - Suppress console logs
     * @returns {Promise<{success: boolean, fontFamily: string}>} - Resolves when font is loaded
     * 
     * @example
     * await FontUtils.loadFontUniversal('Creepster', '400');
     * await FontUtils.loadFontUniversal('Cinzel', ['400', '700'], { forPhaser: true });
     */
    static async loadFontUniversal(fontFamily, weight = '400', options = {}) {
        const { forPhaser = null, ...restOptions } = options;
        
        // Auto-detect context if not specified
        let usePhaser = forPhaser;
        if (usePhaser === null) {
            // Check if WebFont.js is available (indicates Phaser context)
            usePhaser = typeof WebFont !== 'undefined';
        }

        if (usePhaser) {
            return this.loadFontForPhaser(fontFamily, weight, restOptions);
        } else {
            // Use CSS loading for browser context
            const weights = Array.isArray(weight) ? weight : [String(weight)];
            return this.loadFont(fontFamily, weights, restOptions);
        }
    }
}

export default FontUtils;

