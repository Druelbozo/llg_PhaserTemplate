/**
 * Currency formatting utilities
 */

/**
 * Format pennies to dollar string (returns formatted number without dollar sign)
 * @param {number} pennies - Amount in pennies
 * @returns {string} Formatted dollar amount without $ symbol (e.g., "2,000.00")
 */
export function formatPenniesToDollars(pennies) {
    return (pennies / 100).toLocaleString('en-US', { 
        minimumFractionDigits: 2, 
        maximumFractionDigits: 2 
    });
}

/**
 * Convert dollars to cents
 * @param {number} dollars - Amount in dollars
 * @returns {number} Amount in cents
 */
export function dollarsToCents(dollars) {
    return Math.round(dollars * 100);
}

/**
 * Normalize balance value - auto-detect if in dollars or cents and convert to cents
 * @param {number} balance - Balance value (may be in dollars or cents)
 * @returns {number} Balance in cents
 */
export function normalizeBalance(balance) {
    // If balance is less than 1000, it's likely in dollars, convert to cents
    if (balance < 1000) {
        return Math.round(balance * 100);
    }
    // Otherwise, assume it's already in cents
    return Math.round(balance);
}

/**
 * Format any string to Title Case, handling multiple input formats
 * Preserves lowercase for certain words like "the" and "or"
 * Supports: kebab-case, snake_case, camelCase, PascalCase, and already-spaced strings
 * @param {string} str - String in any format (e.g., "jacks-or-better", "jacks_or_better", "jacksOrBetter", "JacksOrBetter", "JACKS Or Better123")
 * @returns {string} Formatted string in Title Case (e.g., "Jacks or Better 123")
 * @example
 * formatToTitleCase("jacks-or-better") // Returns "Jacks or Better"
 * formatToTitleCase("jacks_or_better") // Returns "Jacks or Better"
 * formatToTitleCase("jacksOrBetter") // Returns "Jacks or Better"
 * formatToTitleCase("JacksOrBetter") // Returns "Jacks or Better"
 * formatToTitleCase("JACKS Or Better123") // Returns "Jacks or Better 123"
 */
export function formatToTitleCase(str) {
    if (!str || typeof str !== 'string') {
        return 'Video Poker'; // Default fallback
    }
    
    // Words that should remain lowercase (except if first word)
    const lowercaseWords = ['the', 'or', 'of', 'and'];
    
    // First, normalize the string by detecting format and splitting into words
    let words = [];
    
    // Check for already-spaced strings (contains spaces)
    if (str.includes(' ')) {
        // Already has spaces - split by space and normalize
        words = str.split(/\s+/).filter(word => word.length > 0);
    } else if (str.includes('-')) {
        // kebab-case: split by hyphen
        words = str.split('-').filter(word => word.length > 0);
    } else if (str.includes('_')) {
        // snake_case: split by underscore
        words = str.split('_').filter(word => word.length > 0);
    } else {
        // camelCase or PascalCase: split at uppercase letter boundaries
        // This regex splits before uppercase letters (but keeps the uppercase letter)
        // Example: "jacksOrBetter" -> ["jacks", "Or", "Better"]
        // Example: "JacksOrBetter" -> ["Jacks", "Or", "Better"]
        words = str.split(/(?=[A-Z])/).filter(word => word.length > 0);
    }
    
    // Process each word - handle numbers and capitalization
    const processedTokens = [];
    for (let i = 0; i < words.length; i++) {
        let word = words[i];
        
        // Split word if it contains numbers (e.g., "Better123" -> ["Better", "123"])
        // This regex splits around numbers but keeps them as separate tokens
        const parts = word.split(/(\d+)/).filter(part => part.length > 0);
        
        for (const part of parts) {
            // If it's a pure number, keep it as-is
            if (/^\d+$/.test(part)) {
                processedTokens.push(part);
                continue;
            }
            
            // Normalize text part to lowercase for comparison
            const lowerPart = part.toLowerCase();
            
            // Track if this is the very first non-number token (for lowercase word handling)
            const isFirstWordToken = processedTokens.filter(t => !/^\d+$/.test(t)).length === 0;
            
            // Check if this is a lowercase word that should stay lowercase (but not if it's the first word)
            if (!isFirstWordToken && lowercaseWords.includes(lowerPart)) {
                processedTokens.push(lowerPart);
            } else {
                // Capitalize: first letter uppercase, rest lowercase
                const capitalized = lowerPart.charAt(0).toUpperCase() + lowerPart.slice(1);
                processedTokens.push(capitalized);
            }
        }
    }
    
    // Join with spaces and normalize multiple spaces to single space
    return processedTokens.join(' ').replace(/\s+/g, ' ').trim();
}

