# Sync Scene File from Code

This script automatically syncs button and background configurations from `Level.js` code to the `Level.scene` file, preserving all manual Phaser Editor edits (script nodes, IDs, custom properties).

## Usage

```bash
node scripts/sync-scene-from-code.js
```

## What It Does

1. **Extracts button configurations** from `ButtonFactory.createButton()` calls in `Level.js`
2. **Extracts background configuration** from background image creation code
3. **Generates scene file definitions** using the same logic as `ButtonFactory.createSceneDefinition()`
4. **Merges with existing scene file**, preserving:
   - Existing UUIDs (IDs) - maintains Phaser Editor references
   - Script nodes and their configurations
   - Manual position/layout adjustments
   - Custom properties added in Phaser Editor

## Workflow

1. **Make changes in code** (e.g., change `aspectRatio: 3.0` in `Level.js`)
2. **Run sync script**: `node scripts/sync-scene-from-code.js`
3. **Refresh Phaser Editor** - the scene file will reflect your code changes
4. **Visual developer can continue editing** - their script nodes and custom edits are preserved

## Example

```javascript
// In Level.js, change:
aspectRatio: 1.0

// To:
aspectRatio: 3.0

// Run sync script
node scripts/sync-scene-from-code.js

// Scene file is updated with new button dimensions (450x150 instead of 150x150)
// All script nodes and IDs are preserved
```

## Integration Options

### Manual Run
Just run the script when you make code changes:
```bash
node scripts/sync-scene-from-code.js
```

### Watch Mode (Future Enhancement)
Could be extended to watch `Level.js` for changes and auto-sync.

### Git Hook (Future Enhancement)
Could be added as a pre-commit hook to ensure scene files are synced before committing.

## Limitations

- Currently handles `ButtonFactory.createButton()` calls
- Position extraction works for common patterns (`this.scale.width / 2`, `this.scale.height - insetY`)
- Complex expressions may need manual adjustment in scene file
- Only syncs objects created via `ButtonFactory` - other objects need manual scene file editing

