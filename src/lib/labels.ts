export const STATUS_LABELS = {
  brouillon: "Brouillon",
  a_verifier: "À vérifier",
  valide: "Validé",
  publie: "Publié",
  archive: "Archivé",
} as const;
export type ContentStatus = keyof typeof STATUS_LABELS;
export const STATUSES = Object.keys(STATUS_LABELS) as ContentStatus[];

export const VALIDATION_LABELS = {
  observation: { label: "Observation vérifiable", short: "Observation", rank: 1 },
  resultat_statistique: { label: "Résultat statistique", short: "Statistique", rank: 2 },
  relation_documentee: { label: "Relation documentée", short: "Documentée", rank: 3 },
  hypothese: { label: "Hypothèse interprétative", short: "Hypothèse", rank: 4 },
  conclusion_etayee: { label: "Conclusion étayée par des sources", short: "Conclusion étayée", rank: 5 },
} as const;
export type ValidationLevel = keyof typeof VALIDATION_LABELS;
export const VALIDATION_LEVELS = Object.keys(VALIDATION_LABELS) as ValidationLevel[];

export const VERIFICATION_LABELS = {
  a_documenter: "À documenter",
  source_identifiee: "Source identifiée",
  a_verifier: "À vérifier",
  verifiee: "Vérifiée",
  publiee: "Publiée",
} as const;
export type VerificationStatus = keyof typeof VERIFICATION_LABELS;
export const VERIFICATION_STATUSES = Object.keys(VERIFICATION_LABELS) as VerificationStatus[];

export const LAYER_LABELS = {
  zahir: { ar: "الظاهر", fr: "Sens apparent" },
  siyaq: { ar: "السياق", fr: "Contexte" },
  tawil: { ar: "التأويل", fr: "Interprétation" },
  batin: { ar: "الباطن", fr: "Dimension intérieure" },
} as const;
export type Layer = keyof typeof LAYER_LABELS;
export const LAYERS = Object.keys(LAYER_LABELS) as Layer[];

export const POS_LABELS: Record<string, string> = {
  N: "Nom", PN: "Nom propre", ADJ: "Adjectif", IMPN: "Nom verbal impératif", PRON: "Pronom",
  DEM: "Démonstratif", REL: "Pronom relatif", T: "Adverbe de temps", LOC: "Adverbe de lieu", V: "Verbe",
  P: "Préposition", EMPH: "Lām d’emphase", IMPV: "Lām de l’impératif", PRP: "Lām de but", CONJ: "Conjonction",
  SUB: "Particule subordonnante", ACC: "Particule d’accusatif", AMD: "Particule d’amendement",
  ANS: "Particule de réponse", AVR: "Particule d’aversion", CAUS: "Particule de cause",
  CERT: "Particule de certitude", CIRC: "Particule circonstancielle", COM: "Particule comitative",
  COND: "Particule conditionnelle", EQ: "Particule d’équivalence", EXH: "Particule d’exhortation",
  EXL: "Particule explicative", EXP: "Particule d’exception", FUT: "Particule du futur",
  INC: "Particule inceptive", INT: "Particule d’interprétation", INTG: "Particule interrogative",
  NEG: "Particule de négation", PREV: "Particule préventive", PRO: "Particule prohibitive",
  REM: "Particule de reprise", RES: "Particule restrictive", RET: "Particule de rétractation",
  RSLT: "Particule de résultat", SUP: "Particule supplémentaire", SUR: "Particule de surprise",
  VOC: "Particule vocative", INL: "Lettres isolées (muqaṭṭaʿāt)", DET: "Article défini",
};

export const FEATURE_LABELS: Record<string, string> = {
  NOM: "nominatif", ACC: "accusatif", GEN: "génitif", PERF: "accompli", IMPF: "inaccompli",
  IMPV: "impératif", PASS: "passif", ACT: "actif", MOOD: "mode", INDEF: "indéfini", DEF: "défini",
  M: "masculin", F: "féminin", MS: "masc. sing.", FS: "fém. sing.", MP: "masc. pluriel", FP: "fém. pluriel",
  MD: "masc. duel", FD: "fém. duel", P: "pluriel", "1S": "1re sing.", "1P": "1re plur.", "2MS": "2e masc. sing.",
  "2FS": "2e fém. sing.", "2MP": "2e masc. plur.", "2FP": "2e fém. plur.", "2D": "2e duel", "3MS": "3e masc. sing.",
  "3FS": "3e fém. sing.", "3MP": "3e masc. plur.", "3FP": "3e fém. plur.", "3MD": "3e masc. duel", "3FD": "3e fém. duel",
  PCPL: "participe", VN: "nom verbal",
};

export const RELATION_TYPES = [
  "proche", "oppose", "derive", "champ_lexical", "associe", "repetition", "symetrie",
  "progression", "thematique", "structurelle", "contextuelle", "exegetique", "numerique",
] as const;

export const PATH_FORMATS: Record<string, string> = {
  racine: "Explorer une racine",
  deux_termes: "Relations entre deux termes",
  mot_sourates: "Un mot dans plusieurs sourates",
  passage: "Correspondances d’un passage",
  thematique: "Explorer une thématique",
  interpretations: "Interprétations d’un verset",
  narration: "Une narration et le texte",
};
