const LINK_OR_PHONE = /(https?:\/\/|www\.|\bwa\.me\b|\b[\w.-]+\.(com|net|org|gh)\b|\+?\d[\d\s()-]{6,}\d)/i;

export function reviewDisplayName(fullName: string) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "";
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0]?.toUpperCase()}.`;
}

export function reviewTextProblem(value: string) {
  if (LINK_OR_PHONE.test(value)) return "Leave out links and phone numbers.";
  return null;
}

export function averageRating(ratings: number[]) {
  if (!ratings.length) return null;
  return Math.round((ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length) * 10) / 10;
}
