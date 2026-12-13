import bangla from './bn.json' with { type: 'json' };

const messages = new Map(Object.entries(bangla));

const digits = (text: string) => text.replace(/[0-9]/g, digit => '০১২৩৪৫৬৭৮৯'[Number(digit)]);

// Only match known display formats. IDs, addresses and free text must remain intact.
function formatBangla(text: string) {
    const area = text.match(/^(?:(.+?) • )?([\d,.]+) Acres?$/);
    if (area) {
        const place = area[1] ? (messages.get(area[1]) ?? area[1]) + ' • ' : '';
        return place + digits(area[2]) + ' একর';
    }
    const plots = text.match(/^(\d+) Active Plots?$/);
    if (plots) return digits(plots[1]) + 'টি সক্রিয় প্লট';
    const harvest = text.match(/^Harvest: (\d{4})-(\d\d)-(\d\d)$/);
    if (harvest) return 'ফসল তোলা: ' + digits([harvest[3], harvest[2], harvest[1]].join('/'));
    if (/^\d+(?:\.\d+)?(?:%|°C)$/.test(text)) return digits(text);
    const review = text.match(/^Well packed (.+), arrived right on schedule\.$/);
    if (review && messages.has(review[1])) return messages.get(review[1]) + ' ভালোভাবে প্যাক করা ছিল, ঠিক সময়ে পৌঁছেছে।';
    const listing = text.match(/^Fresh Grade-A (.+) sourced directly from (.+)\.$/);
    if (listing && messages.has(listing[1])) {
        return (messages.get(listing[2]) ?? listing[2]) + ' থেকে সরাসরি আনা প্রথম শ্রেণির তাজা ' + messages.get(listing[1]) + '।';
    }
    const grower = text.match(/^Verified commercial grower #(\d+) supplying fresh produce directly from farm to buyer\.$/);
    if (grower) return 'যাচাইকৃত বাণিজ্যিক চাষি #' + digits(grower[1]) + ' সরাসরি খামার থেকে ক্রেতাকে তাজা পণ্য সরবরাহ করেন।';
}

export function localize(source: string, locale: 'en' | 'bn') {
    const text = source.trim();
    const parts = text.split(' || ');
    let result: string | undefined;
    if (!messages.has(text) && parts.length === 2 && /[a-z]/i.test(parts[0]) && /[\u0980-\u09ff]/.test(parts[1])) {
        result = parts[locale === 'bn' ? 1 : 0].trim();
    } else if (locale === 'bn') {
        const normalized = text.replace(/\s+/g, ' ');
        result = messages.get(normalized) ?? formatBangla(normalized);
    }
    return result ? source.replace(text, () => result) : source;
}
