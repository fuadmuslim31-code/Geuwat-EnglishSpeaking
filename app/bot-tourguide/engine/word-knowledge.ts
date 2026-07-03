// Simplified - vocabulary, pronunciation, and grammar features removed
import { PRONUNCIATION_TERM_SEEDS } from '../data/pronunciation-terms';
import { GUIDE_QA_MAP, GUIDE_ROUTE_MAP } from '../routeMap';
import { normalizeGuideText, normalizeGuideTokenForLookup, toGuideTokens } from './nlu';
import type { WordKnowledgeEntry } from '../types';

const phraseIndex = new Map<string, WordKnowledgeEntry[]>();
const tokenIndex = new Map<string, WordKnowledgeEntry[]>();
const allEntries: WordKnowledgeEntry[] = [];
const seenEntryIds = new Set<string>();

const pushUnique = (bucket: WordKnowledgeEntry[], entry: WordKnowledgeEntry) => {
  if (!bucket.some((item) => item.id === entry.id)) {
    bucket.push(entry);
  }
};

const upsertPhrase = (phrase: string, entry: WordKnowledgeEntry) => {
  const normalized = normalizeGuideText(phrase);
  if (!normalized) return;
  const bucket = phraseIndex.get(normalized) ?? [];
  pushUnique(bucket, entry);
  phraseIndex.set(normalized, bucket);

  const lookupBucket = phraseIndex.get(normalizeGuideTokenForLookup(normalized)) ?? [];
  pushUnique(lookupBucket, entry);
  phraseIndex.set(normalizeGuideTokenForLookup(normalized), lookupBucket);
};

const upsertToken = (token: string, entry: WordKnowledgeEntry) => {
  const normalized = normalizeGuideTokenForLookup(token);
  if (!normalized) return;
  const bucket = tokenIndex.get(normalized) ?? [];
  pushUnique(bucket, entry);
  tokenIndex.set(normalized, bucket);
};

const addEntryToIndexes = (entry: WordKnowledgeEntry) => {
  if (seenEntryIds.has(entry.id)) return;
  seenEntryIds.add(entry.id);
  allEntries.push(entry);

  upsertPhrase(entry.term, entry);
  upsertPhrase(entry.normalizedTerm, entry);

  for (const alias of entry.aliases) {
    const aliasTokens = toGuideTokens(alias);
    const aliasNormalized = normalizeGuideText(alias);
    const entryTermNormalized = normalizeGuideText(entry.term);
    const shouldIndexAliasAsPhrase =
      entry.sourceType !== 'route-term' ||
      aliasTokens.length > 1 ||
      aliasNormalized === entryTermNormalized;

    if (shouldIndexAliasAsPhrase) {
      upsertPhrase(alias, entry);
    }

    for (const token of aliasTokens) {
      upsertToken(token, entry);
    }
  }

  for (const token of toGuideTokens(entry.term)) {
    upsertToken(token, entry);
  }
};

// All features removed - keeping only basic structure
const buildVocabularyEntries = () => {
  // No-op - vocabulary feature removed
};

const buildPronunciationTermEntries = () => {
  for (const term of PRONUNCIATION_TERM_SEEDS) {
    addEntryToIndexes({
      id: `pronunciation-term:${term.id}`,
      sourceType: 'pronunciation-term',
      term: term.term,
      normalizedTerm: normalizeGuideText(term.term),
      aliases: [term.term, ...term.aliases],
      definitionId: term.definitionId,
      coachingTipId: term.coachingTipId,
      exampleEn: term.exampleEn,
      exampleTranslation: term.exampleTranslationId,
      shortAnswer: term.definitionId,
      route: term.route,
    });
  }
};

const buildGrammarTermEntries = () => {
  // No-op - grammar feature removed
};

const buildQaEntries = () => {
  for (const entry of GUIDE_QA_MAP) {
    addEntryToIndexes({
      id: `qa:${entry.topicId}`,
      sourceType: 'qa-term',
      term: entry.title,
      normalizedTerm: normalizeGuideText(entry.title),
      aliases: [entry.title, entry.topicId, ...entry.keywords],
      shortAnswer: entry.shortAnswer,
      route: entry.route,
    });
  }
};

const buildRouteEntries = () => {
  for (const route of GUIDE_ROUTE_MAP) {
    addEntryToIndexes({
      id: `route:${route.path}`,
      sourceType: 'route-term',
      term: route.label,
      normalizedTerm: normalizeGuideText(route.label),
      aliases: [route.label, route.path, ...route.keywords],
      shortAnswer: `Halaman ${route.label} berisi materi sesuai topik ${route.scope}.`,
      route: route.path,
    });
  }
};

buildVocabularyEntries();
buildPronunciationTermEntries();
buildGrammarTermEntries();
buildQaEntries();
buildRouteEntries();

export const getWordKnowledgeEntries = (): WordKnowledgeEntry[] => allEntries;

export const getWordKnowledgePhraseMatches = (phrase: string): WordKnowledgeEntry[] =>
  phraseIndex.get(normalizeGuideText(phrase)) ?? [];

export const getWordKnowledgeTokenMatches = (token: string): WordKnowledgeEntry[] =>
  tokenIndex.get(normalizeGuideTokenForLookup(token)) ?? [];
