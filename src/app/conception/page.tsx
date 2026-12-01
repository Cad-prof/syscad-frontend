import Link from "next/link";
import { OPEN_QUESTIONS } from "@/lib/permissions";

/**
 * Page Conception : synthèse visible des décisions de Design Thinking.
 * Le détail complet est dans docs/DESIGN_THINKING.md.
 */
export default function ConceptionPage() {
  return (
    <div>
      <h1 className="page-title">Conception</h1>
      <p className="page-intro">
        Synthèse des décisions de conception (Design Thinking). Le prototype utilise des données de démonstration et ne constitue ni un
        titre, ni une décision, ni une preuve de propriété.
      </p>

      <section className="card" aria-labelledby="personas">
        <h2 id="personas">1. Empathie — proto-personas (à valider sur le terrain)</h2>
        <ol>
          <li>
            <strong>Agent de contrôle</strong> : recherche une parcelle, contrôle attributs et géométrie, suit un import, documente les
            anomalies. Irritants : vocabulaire métier incertain, réseau lent, erreurs peu explicites.
          </li>
          <li>
            <strong>Autorité de validation</strong> : consulte l&apos;historique, compare les versions, valide ou rejette un lot selon ses
            droits. Conséquence d&apos;erreur : validation abusive.
          </li>
          <li>
            <strong>Gestionnaire de dossiers</strong> : ouvre un dossier, vérifie les pièces, met à jour un statut, traite extrait /
            réattribution. Conséquence d&apos;erreur : perte de pièce, statut incorrect.
          </li>
          <li>
            <strong>Utilisateur autorisé</strong> : consulte les parcelles, suit ses propres demandes, contact privé. Conséquence
            d&apos;erreur : exposition de données d&apos;autrui.
          </li>
          <li>
            <strong>Administrateur</strong> : accès transversal contrôlé, opérations d&apos;administration prévues par les services.
            Conséquence d&apos;erreur : accès excessif.
          </li>
        </ol>
        <p className="hint">Ces personas sont provisoires et ne remplacent pas une recherche de terrain. Voir questions de recherche dans docs/DESIGN_THINKING.md.</p>
      </section>

      <section className="card" style={{ marginTop: "1rem" }} aria-labelledby="hmw">
        <h2 id="hmw">2. Définition — « Comment pourrions-nous… »</h2>
        <ul>
          <li>…ouvrir une session et savoir immédiatement quel rôle est actif ? → badge de rôle + page Profil.</li>
          <li>…rechercher par référence, commune, statut et bbox, sans perdre les saisies ? → filtres conservés, états d&apos;erreur explicites.</li>
          <li>…explorer la couche GeoJSON avec une alternative sans carte ? → carte + table synchronisées.</li>
          <li>…consulter l&apos;historique et décider en connaissance de cause ? → historique + confirmation descriptive.</li>
          <li>…gérer dossiers, pièces et demandes selon les droits, sans simuler le backend ? → matrice des permissions + états « non disponible ».</li>
        </ul>
      </section>

      <section className="card" style={{ marginTop: "1rem" }} aria-labelledby="ideation">
        <h2 id="ideation">3. Idéation — concepts comparés</h2>
        <p>
          <strong>Concept A (retenu)</strong> : navigation latérale persistante + barre supérieure (fil d&apos;Ariane, rôle, déconnexion) +
          liste/carte synchronisées + panneau de détails séparé. Facilité d&apos;apprentissage élevée, efficacité élevée, accessibilité
          élevée, risque d&apos;erreur faible.
        </p>
        <p>
          <strong>Concept B (écarté)</strong> : carte plein écran avec panneaux flottants et menu radial. Efficace pour experts SIG, mais
          apprentissage difficile, accessibilité faible (cible, contraste, clavier), risque d&apos;erreur élevé (actions masquées par la
          carte). Écarté pour une application administrative destinée à des agents non experts SIG.
        </p>
        <p className="hint">Système visuel : Calcite Design System (@esri/calcite-components), contrastes WCAG 2.2 AA, focus visible, messages non dépendants de la couleur.</p>
      </section>

      <section className="card" style={{ marginTop: "1rem" }} aria-labelledby="questions">
        <h2 id="questions">Hypothèses et questions à valider</h2>
        <ul>
          {OPEN_QUESTIONS.map((q) => (
            <li key={q.id}>
              <strong>{q.id}</strong> : {q.question} <span className="hint">— {q.impact}</span>
            </li>
          ))}
        </ul>
        <p>
          Voir aussi : <Link href="/contrats">Contrats API</Link> (lecture à l&apos;exécution) et docs/PERMISSIONS.md.
        </p>
      </section>

      <section className="card" style={{ marginTop: "1rem" }} aria-labelledby="limites">
        <h2 id="limites">Limites connues</h2>
        <ul>
          <li>Fond de carte neutre : aucune tuile externe tant qu&apos;aucune source n&apos;est choisie et autorisée.</li>
          <li>Production réelle de fichiers d&apos;export/extrait, notifications et administration des utilisateurs : non garanties, non simulées.</li>
          <li>Données cadastrales de production : absentes du prototype (démonstration uniquement).</li>
          <li>Format exact d&apos;upload d&apos;import : à confirmer via <code>/docs/traitement.json</code>.</li>
        </ul>
      </section>
    </div>
  );
}
