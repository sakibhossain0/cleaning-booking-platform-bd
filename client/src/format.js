// Small helpers that many pages use

// 2340 -> "৳2,340". en-IN puts the commas the South Asian way (৳1,00,000); bn-BD also uses Bangla digits.
export function formatTaka(amount, lang = 'en') {
  return '৳' + amount.toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-IN');
}

// A date from the server -> "Sun, 20 Dec 2026, 10:00 am", always in Dhaka time
export function formatDate(date, lang = 'en') {
  return new Date(date).toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-GB', {
    timeZone: 'Asia/Dhaka',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

// Text saved in two languages, like { en: 'Home cleaning', bn: 'বাসা পরিষ্কার' }.
// Gives the chosen language, or English when there is no Bangla yet.
export function translate(field, lang) {
  if (!field) return '';
  return field[lang] || field.en;
}
