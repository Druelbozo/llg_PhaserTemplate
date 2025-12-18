# 🔤 Complete Font System Guide

## Overview

The llg_PhaserTemplate project features a **comprehensive hybrid font system** that seamlessly integrates Google Fonts and local fonts with intelligent loading, caching, verification, and fallback mechanisms. This guide covers the entire font system from the core `FontUtils` utility to theme configuration and application in ButtonFactory text buttons.

---

## 📚 Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [FontUtils.js - Core Utility](#fontutilsjs---core-utility)
3. [Theme System Font Configuration](#theme-system-font-configuration)
4. [Font Loading Flow](#font-loading-flow)
5. [Font Application in Themes](#font-application-in-themes)
6. [fontFamily and fontWeight Together](#fontfamily-and-fontweight-together)
7. [Best Practices](#best-practices)
8. [Troubleshooting](#troubleshooting)

---

## Architecture Overview

### Core Components

```
┌─────────────────────────────────────────────────────────────┐
│                    Theme JSON Files                          │
│  Defines fonts.google[] and fonts.local[] arrays            │
│  Defines themeColors.text.fontFamily and fontWeight         │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│                  Preload Scene                               │
│  - loadTheme() loads theme JSON                             │
│  - loadThemeFonts() calls FontUtils                         │
│  - loadLocalFonts() uses WebFont.js                         │
│  - Ensures fonts ready before Level scene starts            │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│                  FontUtils.js                                │
│  - loadFont() - Single Google Font                          │
│  - loadFonts() - Multiple Google Fonts                      │
│  - getFontFamilyWithWeight() - Maps fontFamily + fontWeight │
│  - getSafeFontFamilySync() - Fallback mechanism            │
│  - Caching, verification, fallbacks                         │
└──────────────────────┬──────────────────────────────────────┘
                       │
        ┌──────────────┴──────────────┐
        ▼                             ▼
┌───────────────┐           ┌──────────────────┐
│ Google Fonts  │           │  Local Fonts     │
│ (CSS <link>)  │           │  (WebFont.js)    │
└───────────────┘           └──────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│                  ButtonFactory.js                            │
│  - Reads themeColors.text from themeData                    │
│  - Uses FontUtils.getFontFamilyWithWeight()                 │
│  - Applies font to text buttons                             │
└─────────────────────────────────────────────────────────────┘
```

### Key Features

- ✅ **Hybrid Loading**: Supports both Google Fonts and local fonts
- ✅ **Intelligent Caching**: Prevents duplicate font loading across the application
- ✅ **Font Verification**: Verifies fonts are actually available before use
- ✅ **Graceful Fallbacks**: Automatic fallback to safe fonts if loading fails
- ✅ **Weight Support**: Full support for font weights (100-900)
- ✅ **Context-Aware**: Auto-detects browser vs Phaser context
- ✅ **On-Demand Loading**: Only loads fonts needed by the current theme

---

## FontUtils.js - Core Utility

**Location**: `src/utils/media/FontUtils.js`

The `FontUtils` class is a static utility that provides all font loading functionality. It's designed to be used by any component that needs to load fonts (Preload scene, ButtonFactory, etc.).

### Static Properties

```javascript
class FontUtils {
    // Shared cache - prevents duplicate font loading across entire application
    static loadedFonts = new Set();
    static fontLoadingPromises = new Map();
    static failedFonts = new Set();
}
```

### Core Methods

#### 1. `loadFont(fontFamily, weights, options)`

Loads a single Google Font via CSS `<link>` tag.

**Parameters:**
- `fontFamily` (string): Font family name (e.g., 'Roboto', 'Open Sans')
- `weights` (string[]): Array of font weights (e.g., `['400', '700', '900']`)
- `options` (object, optional):
  - `forceReload` (boolean): Force reload even if already cached (default: false)
  - `silent` (boolean): Suppress console logs (default: false)

**Returns:** `Promise<{success: boolean, fontFamily: string}>`

**Example:**
```javascript
// Basic usage
await FontUtils.loadFont('Roboto', ['400', '700']);

// With options
await FontUtils.loadFont('Lato', ['400'], { 
    forceReload: true,
    silent: false 
});
```

**How it works:**
1. Creates a cache key: `"FontName-400,700"`
2. Checks if already loaded (returns immediately if cached)
3. Checks if currently loading (returns existing promise)
4. Validates weights (must be 100-900, multiples of 100)
5. Creates dynamic `<link>` element pointing to Google Fonts CDN
6. URL format: `https://fonts.googleapis.com/css2?family=Font+Name:wght@400;700&display=swap`
7. Adds link to `<head>` and waits for `onload` event
8. Caches result and resolves promise

**Implementation Details:**
```javascript
static async loadFont(fontFamily, weights = ['400'], options = {}) {
    const fontKey = `${fontFamily}-${weights.join(',')}`;
    
    // Check cache
    if (!forceReload && this.loadedFonts.has(fontKey)) {
        return Promise.resolve({ success: true, fontFamily });
    }
    
    // Check if loading
    if (!forceReload && this.fontLoadingPromises.has(fontKey)) {
        return this.fontLoadingPromises.get(fontKey);
    }
    
    // Validate and load
    const promise = new Promise((resolve) => {
        const link = document.createElement('link');
        const encodedFamily = fontFamily.replace(/\s+/g, '+');
        const weightsString = validWeights.join(';');
        link.href = `https://fonts.googleapis.com/css2?family=${encodedFamily}:wght@${weightsString}&display=swap`;
        link.rel = 'stylesheet';
        
        link.onload = () => {
            this.loadedFonts.add(fontKey);
            resolve({ success: true, fontFamily });
        };
        
        link.onerror = () => {
            this.failedFonts.add(fontFamily);
            resolve({ success: false, fontFamily });
        };
        
        document.head.appendChild(link);
    });
    
    this.fontLoadingPromises.set(fontKey, promise);
    return promise;
}
```

#### 2. `loadFonts(fonts, options)`

Loads multiple Google Fonts in parallel.

**Parameters:**
- `fonts` (Array<Object>): Array of font objects
  - `family` (string): Font family name
  - `weights` (string[]): Array of font weights
- `options` (object, optional): Same as `loadFont()`

**Returns:** `Promise<Array<{success: boolean, fontFamily: string}>>`

**Example:**
```javascript
await FontUtils.loadFonts([
    { family: 'Roboto', weights: ['400', '700'] },
    { family: 'Open Sans', weights: ['400'] },
    { family: 'Cinzel', weights: ['600', '900'] }
]);
```

**How it works:**
1. Maps each font object to a `loadFont()` call
2. Uses `Promise.all()` to load all fonts in parallel
3. Returns array of results with success/failure status
4. Logs summary of successful vs failed fonts

#### 3. `loadFontForPhaser(fontFamily, weight, options)`

Loads fonts for Phaser using WebFont.js. This method registers fonts with Phaser's font system.

**Parameters:**
- `fontFamily` (string): Font family name
- `weight` (string|string[]): Font weight(s) (e.g., '400' or ['400', '700'])
- `options` (object, optional): Same as `loadFont()`

**Returns:** `Promise<{success: boolean, fontFamily: string}>`

**Example:**
```javascript
await FontUtils.loadFontForPhaser('Creepster', '400');
await FontUtils.loadFontForPhaser('Cinzel', ['400', '700']);
```

**How it works:**
1. Normalizes font name (capitalizes first letter of each word)
2. Checks if WebFont.js is available (falls back to CSS loading if not)
3. Validates weights
4. Creates cache key with `-phaser` suffix
5. Uses WebFont.js to load font: `WebFont.load({ google: { families: ['FontName:400,700'] } })`
6. Handles retry logic if loading fails with weights
7. Caches result for Phaser context

**Why separate method?**
- Phaser requires fonts to be registered via WebFont.js
- Browser context can use CSS `<link>` tags directly
- Different caching strategy (separate cache keys)

#### 4. `loadFontUniversal(fontFamily, weight, options)`

Auto-detects context (browser vs Phaser) and uses the appropriate loading method.

**Parameters:**
- `fontFamily` (string): Font family name
- `weight` (string|string[]): Font weight(s)
- `options` (object, optional):
  - `forPhaser` (boolean): Force Phaser loading (default: auto-detect)
  - Other options same as `loadFont()`

**Returns:** `Promise<{success: boolean, fontFamily: string}>`

**Example:**
```javascript
// Auto-detects context
await FontUtils.loadFontUniversal('Roboto', '400');

// Force Phaser context
await FontUtils.loadFontUniversal('Cinzel', ['400', '700'], { forPhaser: true });
```

**How it works:**
1. Checks if `forPhaser` option is specified
2. If not, auto-detects by checking if `WebFont` is available
3. Calls `loadFontForPhaser()` if Phaser context detected
4. Calls `loadFont()` if browser context detected

### Utility Methods

#### `verifyFontAvailable(fontFamily, fontSize, options)`

Verifies if a font is actually available and loaded in the browser using `document.fonts.check()` API.

**Parameters:**
- `fontFamily` (string): Font family name to verify
- `fontSize` (string): Font size for verification (default: '12px')
- `options` (object, optional):
  - `retries` (number): Number of retry attempts (default: 2)
  - `delay` (number): Delay between retries in ms (default: 200)
  - `initialDelay` (number): Initial delay before checking (default: 0)

**Returns:** `Promise<boolean>`

**Example:**
```javascript
const isAvailable = await FontUtils.verifyFontAvailable('Roboto', '12px', {
    retries: 3,
    delay: 300
});
```

#### `getSafeFontFamily(requestedFont, fallbackFont, silent)`

Gets a safe font family with fallback chain. Checks if requested font is available, falls back if not.

**Parameters:**
- `requestedFont` (string): The font family to use if available
- `fallbackFont` (string): Fallback font (default: 'Lato-Regular')
- `silent` (boolean): Suppress console logs (default: false)

**Returns:** `Promise<string>`

**Example:**
```javascript
const safeFont = await FontUtils.getSafeFontFamily('Roboto', 'Lato-Regular');
// Returns 'Roboto' if available, 'Lato-Regular' if not
```

#### `getFontFamilyWithWeight(fontFamily, fontWeight, theme)`

Gets font family with weight, checking theme for weight-specific variants. This is crucial for understanding how `fontFamily` and `fontWeight` work together.

**Parameters:**
- `fontFamily` (string): Base font family name (e.g., 'Lato', 'Cinzel')
- `fontWeight` (string|number): Font weight ('400', '700', '900', 'normal', 'bold')
- `theme` (object, optional): Theme object with `fonts.local` and `fonts.google` arrays

**Returns:** `Object` with `{ fontFamily: string, fontWeight: string|number|null }`

**Example:**
```javascript
// For Lato with weight 900 (maps to Lato-Black)
const result = FontUtils.getFontFamilyWithWeight('Lato', '900', theme);
// Returns: { fontFamily: 'Lato-Black', fontWeight: null }

// For Google Font (Roboto) with weight 700
const result = FontUtils.getFontFamilyWithWeight('Roboto', '700', theme);
// Returns: { fontFamily: 'Roboto', fontWeight: '700' }
```

**How it works:**
1. Checks if theme has local fonts with weight-specific variants (e.g., 'Lato-Bold', 'Lato-Black')
2. If found, returns variant name and sets `fontWeight` to `null` (weight is in the name)
3. If Google Font, returns base name and includes `fontWeight` in style
4. For other fonts, returns base name with `fontWeight`

**This is the key to understanding fontFamily + fontWeight!**

#### `getLatoFontFamily(fontFamily, fontWeight)`

Maps Lato font family to weight-specific variant names. Works around Phaser's limitation with CSS @font-face font-weight matching.

**Parameters:**
- `fontFamily` (string): Base font family name
- `fontWeight` (string|number): Font weight

**Returns:** `string` - Mapped font-family name

**Example:**
```javascript
FontUtils.getLatoFontFamily('Lato', 'bold')    // Returns 'Lato-Bold'
FontUtils.getLatoFontFamily('Lato', 900)       // Returns 'Lato-Black'
FontUtils.getLatoFontFamily('Arial', 'bold')   // Returns 'Arial' (not Lato)
```

#### `normalizeFontName(fontFamily)`

Normalizes font family name - capitalizes first letter of each word. Google Fonts are case-sensitive.

**Example:**
```javascript
FontUtils.normalizeFontName('creepster')      // Returns 'Creepster'
FontUtils.normalizeFontName('open sans')      // Returns 'Open Sans'
```

### Cache Management

#### `isFontLoaded(fontFamily, weights)`
Check if a font is already loaded.

#### `isFontLoading(fontFamily, weights)`
Check if a font is currently loading.

#### `clearCache(fontFamily)`
Clear the font cache (all fonts or specific font).

#### `getLoadedFonts()`
Get list of all loaded fonts.

#### `getFailedFonts()`
Get list of all failed fonts.

#### `clearFailedFonts()`
Clear failed fonts tracking.

---

## Theme System Font Configuration

### Font Structure in Theme JSON

Every theme JSON file can include a `fonts` section that defines both Google Fonts and local fonts:

```json
{
  "fonts": {
    "google": [
      {
        "family": "Anton",
        "weights": ["400"]
      },
      {
        "family": "Cinzel",
        "weights": ["600", "900"]
      }
    ],
    "local": [
      {
        "family": "Lato",
        "css": "assets/Fonts/Lato/lato-font.css"
      },
      {
        "family": "Lato-Regular",
        "css": "assets/Fonts/Lato/lato-font.css"
      },
      {
        "family": "Lato-Bold",
        "css": "assets/Fonts/Lato/lato-font.css"
      },
      {
        "family": "Lato-Black",
        "css": "assets/Fonts/Lato/lato-font.css"
      }
    ]
  }
}
```

### Google Fonts Configuration

**Structure:**
```json
"google": [
  {
    "family": "Font Name",
    "weights": ["400", "700", "900"]
  }
]
```

**Properties:**
- `family` (string, required): Font family name exactly as it appears on Google Fonts (case-sensitive)
- `weights` (string[], required): Array of font weights to load (must be available for that font)

**Important Notes:**
- Font names are case-sensitive: "Creepster" not "creepster"
- Only specify weights that exist for the font (check Google Fonts website)
- Each weight must be a multiple of 100 (100, 200, 300, 400, 500, 600, 700, 800, 900)
- ⚠️ **Weight Limitation**: When using a specific `fontWeight` in your theme (e.g., `titleText.font.weight: "900"`), the `weights` array **must contain only that single weight** for Phaser to properly apply font weights to Google Fonts.

**Example:**
```json
"google": [
  {
    "family": "Anton",
    "weights": ["400"]
  },
  {
    "family": "Cinzel",
    "weights": ["400", "600", "700", "900"]
  }
]
```

### Local Fonts Configuration

**Structure:**
```json
"local": [
  {
    "family": "Font Family Name",
    "css": "path/to/font.css"
  }
]
```

**Properties:**
- `family` (string, required): Font family name (must match CSS `@font-face` declaration)
- `css` (string, required): Path to CSS file containing `@font-face` definitions

**How Local Fonts Work:**
1. Each local font requires a CSS file with `@font-face` declarations
2. The CSS file is loaded via WebFont.js
3. Font family name in theme must match the `font-family` in the CSS file
4. For weight-specific variants (like Lato), each variant needs its own entry

**Example - Lato Font Variants:**
```json
"local": [
  {
    "family": "Lato",
    "css": "assets/Fonts/Lato/lato-font.css"
  },
  {
    "family": "Lato-Regular",
    "css": "assets/Fonts/Lato/lato-font.css"
  },
  {
    "family": "Lato-Bold",
    "css": "assets/Fonts/Lato/lato-font.css"
  },
  {
    "family": "Lato-Black",
    "css": "assets/Fonts/Lato/lato-font.css"
  }
]
```

**Why Multiple Entries for Lato?**
- Lato has separate font files for each weight (Lato-Regular.ttf, Lato-Bold.ttf, Lato-Black.ttf)
- Each weight variant is registered as a separate font family
- This allows the system to map `fontFamily: "Lato"` + `fontWeight: "900"` → `"Lato-Black"`

### CSS File Structure for Local Fonts

Each local font requires a CSS file with `@font-face` declarations:

```css
/* assets/Fonts/Lato/lato-font.css */
@font-face {
    font-family: 'Lato';
    src: url('Lato-Regular.ttf') format('truetype');
    font-weight: normal;
    font-style: normal;
}

@font-face {
    font-family: 'Lato-Regular';
    src: url('Lato-Regular.ttf') format('truetype');
    font-weight: normal;
    font-style: normal;
}

@font-face {
    font-family: 'Lato-Bold';
    src: url('Lato-Bold.ttf') format('truetype');
    font-weight: normal;
    font-style: normal;
}

@font-face {
    font-family: 'Lato-Black';
    src: url('Lato-Black.ttf') format('truetype');
    font-weight: normal;
    font-style: normal;
}
```

---

## Font Loading Flow

### Complete Flow Diagram

```
1. Theme JSON Loaded
   └─> Contains fonts.google[] and fonts.local[]
   └─> Contains themeColors.text.fontFamily and fontWeight

2. Preload.loadTheme() called
   └─> Fetches theme JSON file
   └─> Calls loadThemeFonts(themeData)

3. Preload.loadThemeFonts() processes fonts
   ├─> If fonts.google exists:
   │   └─> Calls FontUtils.loadFonts(fonts.google)
   │       ├─> For each font: loadFont(family, weights)
   │       ├─> Creates <link> tags for Google Fonts CDN
   │       ├─> Caches loaded fonts
   │       └─> Returns Promise with results
   │
   └─> If fonts.local exists:
       └─> Calls Preload.loadLocalFonts(fonts.local)
           ├─> Uses WebFont.js to load CSS files
           ├─> Registers @font-face declarations
           └─> Returns Promise when complete

4. Wait for all fonts to load
   └─> Promise.all([googleFonts, localFonts])

5. Wait for browser font processing
   └─> document.fonts.ready or 300ms delay

6. Preload.create() ensures fonts ready
   └─> Waits for document.fonts.ready
   └─> Passes themeData to Level scene
   └─> Starts Level scene

7. ButtonFactory applies fonts to text buttons
   ├─> Reads themeColors.text from scene.themeData
   ├─> FontUtils.getFontFamilyWithWeight() maps fontFamily + fontWeight
   ├─> FontUtils.getSafeFontFamilySync() provides fallback
   └─> Text buttons styled with theme font
```

### Step-by-Step Process

#### Step 1: Theme JSON Parsed

```json
{
  "fonts": {
    "google": [{ "family": "Anton", "weights": ["400"] }],
    "local": [{ "family": "Lato", "css": "assets/fonts/lato/lato-font.css" }]
  }
}
```

#### Step 2: Preload.loadThemeFonts() Called

```javascript
// In Preload.js
async loadThemeFonts(themeData) {
    const promises = [];
    
    // Load Google Fonts
    if (themeData.fonts.google && themeData.fonts.google.length > 0) {
        promises.push(FontUtils.loadFonts(themeData.fonts.google));
    }
    
    // Load local fonts
    if (themeData.fonts.local && themeData.fonts.local.length > 0) {
        promises.push(this.loadLocalFonts(themeData.fonts.local));
    }
    
    await Promise.all(promises);
    await waitForFontProcessing();
}
```

#### Step 3: FontUtils.loadFonts() Processes Google Fonts

```javascript
// For each font in fonts.google array:
FontUtils.loadFont('Anton', ['400'])

// Creates:
<link rel="stylesheet" 
      href="https://fonts.googleapis.com/css2?family=Anton:wght@400&display=swap">
```

#### Step 4: Preload.loadLocalFonts() Processes Local Fonts

```javascript
// In Preload.js - Uses WebFont.js
WebFont.load({
    custom: {
        families: ['Lato', 'Lato-Regular', 'Lato-Bold', 'Lato-Black'],
        urls: ['assets/Fonts/Lato/lato-font.css']
    }
});
```

#### Step 5: Fonts Applied to ButtonFactory Text Buttons

```javascript
// In ButtonFactory.createButton() when buttonType === 'text':
if (scene.themeData && scene.themeData.themeColors && scene.themeData.themeColors.text) {
    const themeText = scene.themeData.themeColors.text;
    
    // Map fontFamily + fontWeight correctly
    const fontInfo = FontUtils.getFontFamilyWithWeight(
        themeText.fontFamily,
        themeText.fontWeight || 'bold',
        scene.themeData
    );
    // Returns: { fontFamily: 'Lato-Black', fontWeight: null } for local fonts
    // Returns: { fontFamily: 'Cinzel', fontWeight: '400' } for Google Fonts
    
    const safeFont = FontUtils.getSafeFontFamilySync(fontInfo.fontFamily);
    // Returns: 'Lato-Black' if available, 'Lato-Regular' if not
    
    // Apply to text style
    defaultTextStyle.fontFamily = safeFont;
    if (fontInfo.fontWeight !== null) {
        defaultTextStyle.fontWeight = fontInfo.fontWeight;
    }
    
    textObj.setStyle(defaultTextStyle);
}
```

---

## Font Application in Themes

### Where Fonts Are Used

In this project, fonts are applied to ButtonFactory text buttons through the theme system:

#### Button Text Configuration
```json
{
  "themeColors": {
    "text": {
      "fontFamily": "Lato",
      "fontWeight": "900"
    }
  }
}
```

Or for Google Fonts:
```json
{
  "themeColors": {
    "text": {
      "fontFamily": "Cinzel",
      "fontWeight": "400"
    }
  }
}
```

### How ButtonFactory Applies Fonts

#### For Text Buttons:
```javascript
// In ButtonFactory.createButton() when buttonType === 'text'
if (scene.themeData && scene.themeData.themeColors && scene.themeData.themeColors.text) {
    const themeText = scene.themeData.themeColors.text;
    
    if (themeText.fontFamily) {
        // Map fontFamily + fontWeight correctly
        const fontInfo = FontUtils.getFontFamilyWithWeight(
            themeText.fontFamily,
            themeText.fontWeight || 'bold',
            scene.themeData
        );
        
        // Get safe font with fallback (synchronous since fonts are already loaded)
        const safeFont = FontUtils.getSafeFontFamilySync(fontInfo.fontFamily);
        
        // Apply to text style
        defaultTextStyle.fontFamily = safeFont;
        
        // Add fontWeight for Google Fonts (null for local font variants)
        if (fontInfo.fontWeight !== null) {
            defaultTextStyle.fontWeight = fontInfo.fontWeight;
        }
    }
}

// Apply style to text object
textObj.setStyle(defaultTextStyle);
```

**Key Points:**
- Fonts are loaded in Preload scene before Level scene starts
- ButtonFactory reads from `themeData.themeColors.text`
- Uses `getSafeFontFamilySync()` since fonts are already loaded
- Falls back to "Lato-Bold" if theme data is missing

---

## fontFamily and fontWeight Together

### The Key Concept

The system uses `fontFamily` and `fontWeight` **together** to determine the actual font to use. This is handled by `FontUtils.getFontFamilyWithWeight()`.

### How It Works

#### Scenario 1: Local Font with Weight Variants (Lato)

**Theme Configuration:**
```json
{
  "fonts": {
    "local": [
      { "family": "Lato", "css": "assets/fonts/lato/lato-font.css" },
      { "family": "Lato-Bold", "css": "assets/fonts/lato/lato-font.css" },
      { "family": "Lato-Black", "css": "assets/fonts/lato/lato-font.css" }
    ]
  },
  "themeColors": {
    "text": {
      "fontFamily": "Lato",
      "fontWeight": "900"
    }
  }
}
```

**Processing:**
```javascript
// When applying button text:
const fontInfo = FontUtils.getFontFamilyWithWeight('Lato', '900', theme);

// getFontFamilyWithWeight() checks theme.fonts.local:
// - Finds 'Lato-Black' in local fonts (maps weight 900 to 'Black')
// - Returns: { fontFamily: 'Lato-Black', fontWeight: null }

// Why fontWeight is null?
// Because the weight is already in the font family name!
// No need to specify fontWeight separately
```

**Result:**
- `fontFamily` becomes `"Lato-Black"`
- `fontWeight` is `null` (not used)
- Text element uses `"Lato-Black"` font

#### Scenario 2: Google Font (Roboto)

**Theme Configuration:**
```json
{
  "fonts": {
    "google": [
      { "family": "Roboto", "weights": ["400", "700", "900"] }
    ]
  },
  "themeColors": {
    "text": {
      "fontFamily": "Roboto",
      "fontWeight": "700"
    }
  }
}
```

**Processing:**
```javascript
// When applying button text:
const fontInfo = FontUtils.getFontFamilyWithWeight('Roboto', '700', theme);

// getFontFamilyWithWeight() checks theme.fonts.google:
// - Finds 'Roboto' in Google Fonts
// - Returns: { fontFamily: 'Roboto', fontWeight: '700' }

// Why fontWeight is included?
// Because Google Fonts support variable weights via CSS
// Phaser can apply the weight to the base font family
```

**Result:**
- `fontFamily` stays `"Roboto"`
- `fontWeight` is `"700"` (included in style)
- Text element uses `"Roboto"` with weight 700

#### Scenario 3: Mixed Usage

**Theme Configuration:**
```json
{
  "fonts": {
    "google": [
      { "family": "Anton", "weights": ["400"] }
    ],
    "local": [
      { "family": "Lato", "css": "assets/fonts/lato/lato-font.css" },
      { "family": "Lato-Bold", "css": "assets/fonts/lato/lato-font.css" }
    ]
  },
  "titleText": {
    "font": {
      "family": "Anton",
      "weight": "400"
    }
  },
  "themeColors": {
    "text": {
      "fontFamily": "Lato",
      "fontWeight": "bold"
    }
  }
}
```

**Processing:**

For Google Font (Cinzel):
```javascript
FontUtils.getFontFamilyWithWeight('Cinzel', '400', theme)
// Returns: { fontFamily: 'Cinzel', fontWeight: '400' }
```

For button text (Local Font):
```javascript
FontUtils.getFontFamilyWithWeight('Lato', 'bold', theme)
// Returns: { fontFamily: 'Lato-Bold', fontWeight: null }
```

### Weight Mapping for Local Fonts

The system maps numeric weights to variant names:

```javascript
// Weight → Variant Name Mapping
100 → 'Thin' or 'Hairline'
200 → 'ExtraLight' or 'UltraLight'
300 → 'Light'
400 → 'Regular' or 'Normal'
500 → 'Medium'
600 → 'SemiBold' or 'DemiBold'
700 → 'Bold'
800 → 'ExtraBold' or 'UltraBold'
900 → 'Black' or 'Heavy'
```

**Example:**
- `fontFamily: "Lato"` + `fontWeight: "700"` → `"Lato-Bold"`
- `fontFamily: "Lato"` + `fontWeight: "900"` → `"Lato-Black"`
- `fontFamily: "Lato"` + `fontWeight: "400"` → `"Lato-Regular"`

### Important Rules

1. **For Local Fonts with Variants:**
   - Use base name (`"Lato"`) in `fontFamily`
   - Specify weight in `fontWeight`
   - System maps to variant name (`"Lato-Bold"`)

2. **For Google Fonts:**
   - Use exact font name in `fontFamily`
   - Specify weight in `fontWeight`
   - System keeps both (fontFamily + fontWeight)

3. **Weight Must Be Loaded:**
   - For Google Fonts: Weight must be in `fonts.google[].weights` array
   - For Local Fonts: Variant must be in `fonts.local[]` array

4. **Single Weight Limitation (Google Fonts):**
   - ⚠️ When using a specific `fontWeight` in theme, the `weights` array should contain only that weight for Phaser compatibility
   - Example: If `fontWeight: "900"`, use `weights: ["900"]` not `weights: ["400", "700", "900"]`

---

## Best Practices

### Font Selection

1. **Minimize Font Count**: Use as few fonts as possible per theme (2-3 max)
2. **Weight Optimization**: Only load weights you actually use
3. **Google vs Local**: 
   - Use Google Fonts for common, well-tested fonts
   - Use local fonts for custom, branded, or unique fonts
4. **Fallback Chain**: Always have fallback fonts in mind

### Theme Configuration

1. **Complete Font Declaration**: Always include both `fonts.google` and `fonts.local` arrays (even if empty)
2. **Weight Specification**: Be explicit about weights in both font loading and usage
3. **Variant Registration**: For local fonts with variants, register all variants you'll use
4. **Case Sensitivity**: Google Font names are case-sensitive - use exact names

### Performance

1. **On-Demand Loading**: System automatically loads fonts only when needed
2. **Caching**: Fonts are cached automatically - don't worry about duplicate loads
3. **Parallel Loading**: Google and local fonts load in parallel
4. **Network Optimization**: Only loads required weights, not entire font families

### Code Usage

1. **Use FontUtils Directly**: For custom font loading, use `FontUtils` methods directly
2. **Theme Integration**: Fonts are loaded automatically in Preload scene when theme is loaded
3. **ButtonFactory Integration**: ButtonFactory automatically reads `themeColors.text` and applies fonts
4. **Verification**: Use `getSafeFontFamilySync()` in ButtonFactory since fonts are already loaded
5. **Error Handling**: Always have fallback fonts for graceful degradation (defaults to "Lato-Bold")

---

## Troubleshooting

### Font Not Loading

**Symptoms:** Font doesn't appear, falls back to default font

**Solutions:**
1. Check font name spelling (case-sensitive for Google Fonts)
2. Verify font is in `fonts.google` or `fonts.local` array
3. Check browser console for loading errors
4. Verify network connection (for Google Fonts)
5. Check CSS file path (for local fonts)

### Font Weight Not Working

**Symptoms:** Font loads but wrong weight appears

**Solutions:**
1. **For Google Fonts:**
   - Verify weight is in `weights` array
   - Check if weight exists for that font on Google Fonts
   - ⚠️ Use single weight in `weights` array if specifying `fontWeight` in theme

2. **For Local Fonts:**
   - Verify weight variant is registered in `fonts.local`
   - Check CSS file has correct `@font-face` declaration
   - Verify font file exists for that weight

### Font Caching Issues

**Symptoms:** Font changes don't appear, old font still shows

**Solutions:**
1. Clear font cache: `FontUtils.clearCache()`
2. Force reload: `FontUtils.loadFont(family, weights, { forceReload: true })`
3. Check if font is already loaded: `FontUtils.isFontLoaded(family, weights)`

### Phaser Font Issues

**Symptoms:** Font works in browser but not in Phaser

**Solutions:**
1. Use `loadFontForPhaser()` instead of `loadFont()`
2. Verify WebFont.js is loaded
3. Check font is registered with Phaser's font system
4. Use `loadFontUniversal()` for auto-detection

### Performance Issues

**Symptoms:** Slow font loading, delayed theme application

**Solutions:**
1. Reduce number of fonts per theme
2. Load only necessary weights
3. Check network speed (Google Fonts require internet)
4. Consider preloading critical fonts
5. Use local fonts for offline scenarios

---

## Summary

The font system is a comprehensive, hybrid solution that:

1. **Loads fonts on-demand** via `FontUtils` utility in Preload scene
2. **Supports both Google and local fonts** seamlessly
3. **Intelligently maps** `fontFamily` + `fontWeight` to correct font variants
4. **Caches fonts** to prevent duplicate loading
5. **Verifies fonts** before use with automatic fallbacks
6. **Integrates with themes** through Preload scene and ButtonFactory

The key to understanding the system is how `fontFamily` and `fontWeight` work together:
- **Local fonts with variants**: `fontFamily: "Lato"` + `fontWeight: "900"` → `"Lato-Black"`
- **Google Fonts**: `fontFamily: "Cinzel"` + `fontWeight: "400"` → `"Cinzel"` with weight 400

**Theme Configuration Example:**
```json
{
  "fonts": {
    "google": [{ "family": "Cinzel", "weights": ["400"] }],
    "local": [
      { "family": "Lato", "css": "assets/Fonts/Lato/lato-font.css" },
      { "family": "Lato-Black", "css": "assets/Fonts/Lato/lato-font.css" }
    ]
  },
  "themeColors": {
    "text": {
      "fontFamily": "Lato",
      "fontWeight": "900"
    }
  }
}
```

This system provides flexibility, performance, and reliability for theme-based font styling in ButtonFactory text buttons.

