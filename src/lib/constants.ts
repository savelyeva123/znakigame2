export const DISCUSSION_DURATION = 1200; // 20 minutes
export const PLACEMENT_DURATION = 120; // 2 minutes
export const TOTAL_CARDS = 12;
export const POLL_INTERVAL_MS = 2000;

export const DEBRIEF_QUESTIONS = [
  "Как вы себя чувствуете? Какие ощущения испытываете?",
  "Что помогало/мешало достичь поставленной цели?",
  "Если бы вы ещё раз выполняли подобное задание, то что бы сделали по-другому?",
  "В чём ценность игры для вас?",
];

export const BUSINESS_BRIDGE =
  "Так же, как в данной игре для достижения цели было важным командное взаимодействие, так и в рабочей ситуации нам важно уметь работать в команде, важно уметь слышать других членов команды.";

export function cardImagePath(cardId: number): string {
  return `/cards/card_${String(cardId).padStart(2, "0")}.png`;
}
