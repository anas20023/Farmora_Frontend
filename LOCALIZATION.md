# English and Bangla

Edit `src/lib/bn.json` to pair an exact English display string with its Bangla version. Whitespace is normalized for lookup. Rebuild after catalog edits. The public navigation has its own typed menu labels in Navbar.tsx.

For public record text such as farm descriptions, listing descriptions and review comments, enter both versions in the same field, English first, separated by a space, two vertical bars and another space.

    Fresh winter tomatoes || শীতের তাজা টমেটো

Both versions share the field length limit and are visible during editing. Both are stored and returned by the API. Use this only for display text, never IDs, credentials, addresses or structured fields. The browser selects a version after hydration. Truncated excerpts, exports and non-browser clients may show the combined text. A single-language value without a catalog match stays unchanged.

The display layer handles text nodes, placeholders, alt text, titles and accessible labels. Use explicit option values on selects. Mark literal content with translate="no". Add translations for new labels, including conditional messages, and test both languages with npm test.
