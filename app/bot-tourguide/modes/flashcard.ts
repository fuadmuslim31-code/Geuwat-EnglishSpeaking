// Dummy file - vocabulary feature removed
import type { GuideAction, GuideModeResult } from '../types';

const FLASHCARD_DEFAULT_ROUTE = '/skill/speaking'; // Redirect to speaking since vocabulary is removed

const normalizeText = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9/\-\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const getFlashcardAction = (): GuideAction => ({
  kind: 'route',
  label: 'Speaking Roadmap',
  path: FLASHCARD_DEFAULT_ROUTE,
});

const baseSuggestions = [
  'speaking roadmap',
  'latihan speaking',
  'buka dashboard',
];

export const resolveFlashcardMode = (query: string): GuideModeResult => {
  return {
    mode: 'flashcard',
    reply:
      'Maaf, fitur Flashcard Vocabulary sudah tidak tersedia. Silakan gunakan fitur Speaking untuk latihan.',
    actions: [getFlashcardAction()],
    suggestions: baseSuggestions,
  };
};
