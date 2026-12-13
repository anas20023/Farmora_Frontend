import test from 'node:test';
import assert from 'node:assert/strict';
import { localize } from '../lib/localize.ts';

test('UI copy preserves whitespace and unknown strings', () => {
    assert.equal(localize('  Shopping Cart ', 'bn'), '  কেনাকাটার কার্ট ');
    assert.equal(localize('Unknown farm', 'bn'), 'Unknown farm');
    assert.equal(localize('Orders', 'en'), 'Orders');
    assert.equal(localize('Add both languages using English || বাংলা.', 'en'), 'Add both languages using English || বাংলা.');
});

test('stored bilingual content displays the selected version', () => {
    const source = 'Fresh tomatoes || তাজা টমেটো';
    assert.equal(localize(source, 'bn'), 'তাজা টমেটো');
    assert.equal(localize(source, 'en'), 'Fresh tomatoes');
    assert.equal(localize('তাজা টমেটো', 'en'), 'তাজা টমেটো');
    assert.equal(localize('A || B', 'bn'), 'A || B');
});

test('redesigned sections translate in both directions from the same source', () => {
    for (const source of ['Buyer and farmer reviews', 'Plan your harvest', 'All Questions',
        'Cold-Chain Delivery', 'Open email draft', 'Direct Farm Dispatch', 'Contact', 'Compare',
        'How AgriAI works', 'Government price reports', 'Daily market prices', 'Retail prices by upazila',
        'Weekly prices by commodity', 'Agricultural weather bulletin', 'Department of Agricultural Extension',
        'Agriculture Information Service', 'Opens in a new tab', 'Loading seasonal crops', 'Loading notifications']) {
        assert.match(localize(source, 'bn'), /[\u0980-\u09ff]/);
        assert.equal(localize(source, 'en'), source);
    }
});

test('Bangla dynamic labels keep original values and leave identifiers alone', () => {
    assert.equal(localize('Harvest: 2026-12-31', 'bn'), 'ফসল তোলা: ৩১/১২/২০২৬');
    assert.equal(localize(' 12.5 Acres ', 'bn'), ' ১২.৫ একর ');
    assert.equal(localize('6 Active Plots', 'bn'), '৬টি সক্রিয় প্লট');
    assert.equal(localize('BD-BOG-204', 'bn'), 'BD-BOG-204');
    assert.equal(localize('Harvest: 2026-12-31', 'en'), 'Harvest: 2026-12-31');
});
