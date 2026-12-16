import type { Metadata } from "next";
import { getDataSources } from "@/lib/data/corpus";
import { PageHeader, Section } from "@/components/ui/bits";
import { VALIDATION_LABELS, VALIDATION_LEVELS } from "@/lib/labels";

export const metadata: Metadata = { title: "Méthode, sources et licences" };
export const revalidate = 86400;

export default async function MethodPage() {
  const sources = await getDataSources().catch(() => []);
  return (
    <>
      <PageHeader eyebrow="Méthode" title="Méthode, sources et licences" lead="Comment le corpus est constitué, comment les comptages sont faits, et comment les contenus sont qualifiés." />
      <Section title="Principes">
        <div className="prose-mathani max-w-3xl">
          <p>Le projet part d’une <b>hypothèse de recherche</b> : le Coran possède une architecture intentionnelle, que la présence, la répétition, la place et les relations des mots peuvent éclairer. La plateforme sert à explorer cette hypothèse et à documenter les observations — elle ne la tient jamais pour démontrée.</p>
          <p>Trois couches indépendantes sont distinguées : le <b>corpus de référence</b> (texte, mots, racines, morphologie), la <b>couche analytique</b> (occurrences, relations, statistiques, observations, hypothèses) et la <b>couche exégétique</b> (narrations, sources, chaînes de transmission, commentaires).</p>
          <p>Aucune intelligence artificielle n’est utilisée : toutes les fonctionnalités reposent sur des données structurées, des correspondances préparées par l’équipe éditoriale, des règles programmées et des calculs déterministes.</p>
        </div>
      </Section>
      <Section title="Niveaux de validation">
        <ol className="grid gap-2 md:grid-cols-5">{VALIDATION_LEVELS.map((l) => <li key={l} className="card p-4"><p className="text-xs text-muted">Niveau {VALIDATION_LABELS[l].rank}</p><p className="font-semibold">{VALIDATION_LABELS[l].label}</p></li>)}</ol>
        <p className="help mt-3">Une corrélation n’est jamais présentée comme une preuve d’intention. Une visualisation illustrative n’est jamais présentée comme un résultat.</p>
      </Section>
      <Section title="Règles de comptage">
        <ul className="prose-mathani max-w-3xl">
          <li><b>Mot (occurrence)</b> : segment du texte Tanzil uthmani 1.1 séparé par des espaces, à l’exclusion des signes de pause et marques isolés (ۖ ۗ ۚ ۛ ۩ ۞…). Total : 77 433 occurrences.</li>
          <li><b>Basmala</b> : Tanzil la place en tête du verset 1 des sourates (hors 1 et 9). Elle est affichée séparément et <b>n’est pas comptée</b> dans le verset ; la basmala de la Fātiḥa (1:1) est un verset et est comptée.</li>
          <li><b>Racine et lemme</b> : ceux du radical (STEM) de chaque mot dans le Quranic Arabic Corpus v0.4 ; les préfixes et suffixes (article, prépositions, pronoms) ne sont pas comptés comme occurrences de la racine.</li>
          <li><b>Alignement Tanzil 1.1 / QAC 0.4</b> : le QAC repose sur Tanzil 1.0.2. Dans 4 versets (2:181, 8:6, 13:37, 37:130), un mot du QAC correspond à deux mots de Tanzil 1.1 (ex. « بعد ما ») ; l’annotation est partagée. En 12:39 et 12:41, la graphie diffère légèrement (يَـٰصَـٰحِبَىِ).</li>
          <li><b>Recherche</b> : sur un index normalisé (sans voyelles ni marques, alif/hamza unifiés). Le texte affiché reste toujours le texte de référence, jamais modifié.</li>
          <li><b>Ordre de révélation et période</b> : métadonnées Tanzil, convention indicative.</li>
        </ul>
      </Section>
      <Section title="Sources et licences" id="sources">
        <ul className="grid gap-3 md:grid-cols-2">
          {sources.map((s) => (
            <li key={s.id} className="card p-5 text-sm">
              <p className="font-semibold"><a href={s.url} className="underline" target="_blank" rel="noopener">{s.name}</a></p>
              <p className="text-muted">{[s.author, s.version && `version ${s.version}`, s.imported_at && `importé le ${new Date(s.imported_at).toLocaleDateString("fr-FR")}`].filter(Boolean).join(" · ")}</p>
              <p className="mt-2"><b>Licence :</b> {s.license}</p>
              <p className="mt-1"><b>Conditions :</b> {s.reuse_terms}</p>
              {s.restrictions && <p className="mt-1"><b>Restrictions :</b> {s.restrictions}</p>}
              {s.notes && <p className="mt-1 text-muted">{s.notes}</p>}
            </li>
          ))}
        </ul>
      </Section>
      <Section title="Traductions" id="traductions">
        <div className="prose-mathani max-w-3xl">
          <p>Les traductions courantes (Hamidullah, Masson, Blachère…) sont protégées par le droit d’auteur et ne sont pas intégrées.</p>
          <p>La traduction d’Albin de Kazimirski (1840, édition Charpentier 1869) appartient au domaine public. Elle est reprise verbatim de la transcription de Wikisource et affichée sur chaque page de sourate. Kazimirski ne suit pas la numérotation koufie du texte de référence : en sourate 1, son premier verset correspond au verset 1:2 ; en sourate 55, son verset 13 correspond au verset 55:14. Ses versets sont donc présentés avec <strong>la numérotation de son édition</strong>, sans rattachement verset par verset au texte arabe. Ce rattachement exigerait une vérification humaine, verset par verset.</p>
          <p>Kazimirski est un traducteur orientaliste du XIX<sup>e</sup> siècle : sa traduction reflète les choix et le vocabulaire de son époque. Elle est donnée comme repère de lecture, et non comme interprétation de référence.</p>
        </div>
      </Section>
      <Section title="Non importé en V1">
        <ul className="prose-mathani max-w-3xl">
          <li>Treebank syntaxique : le Quranic Arabic Corpus ne publie pas ses données syntaxiques en téléchargement. La version complète diffusée par un tiers (NoorBayan, « Quranic Treebank ») est déclarée sous licence MIT alors qu’elle dérive de données sous GPL, et le sens de certaines colonnes n’est pas documenté. Elle n’est donc pas importée tant que sa licence et sa structure ne sont pas clarifiées.</li>
          <li>Variantes de lecture (qirāʾāt) : non documentées dans les sources importées.</li>
          <li>Tafsirs de l’API Quran.com : l’accès requiert une clé et des conditions d’utilisation propres ; non intégrés.</li>
        </ul>
      </Section>
    </>
  );
}
