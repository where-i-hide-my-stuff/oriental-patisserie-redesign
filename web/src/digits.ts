// Arabic keyboards type ٠١٢ or ۰۱۲. The server only knows 012
export const latinDigits = (text: string) => text.replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) & 15));
