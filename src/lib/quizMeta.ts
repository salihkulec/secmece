// Testlerle ilgili sabitler (tarayıcıya da gider; ağır bağımlılık içermez)
export const QUIZ_LIMITS = { minQ: 2, maxQ: 50, minA: 2, maxA: 6, minR: 2, maxR: 12 };

export const QUIZ_TYPE_NAME = { PERSONALITY: "Kişilik testi", TRIVIA: "Bilgi testi" } as const;
