/**
 * Aide : accessibilité, clavier, erreurs, confidentialité.
 * Page publique (accessible sans session).
 */
export default function AidePage() {
  return (
    <div>
      <h1 className="page-title">Aide</h1>
      <p className="page-intro">Comment utiliser SysCad, naviguer au clavier et comprendre les messages d&apos;erreur.</p>

      <section className="card" aria-labelledby="clavier">
        <h2 id="clavier">Navigation au clavier</h2>
        <ul>
          <li>
            <strong>Tab / Maj+Tab</strong> : parcourir les éléments dans l&apos;ordre visuel. Le focus est toujours visible (contour orange).
          </li>
          <li>
            <strong>Entrée / Espace</strong> : activer un bouton, une ligne de résultat ou un polygone sélectionné.
          </li>
          <li>
            <strong>Échap</strong> : fermer une boîte de dialogue de confirmation.
          </li>
          <li>
            <strong>Lien « Aller au contenu principal »</strong> : premier élément de chaque page, visible dès le premier Tab.
          </li>
        </ul>
        <p className="hint">Aucun piège au clavier : chaque dialogue peut être fermé et le focus est restauré.</p>
      </section>

      <section className="card" style={{ marginTop: "1rem" }} aria-labelledby="erreurs">
        <h2 id="erreurs">Comprendre les erreurs</h2>
        <table className="data">
          <thead>
            <tr>
              <th scope="col">Situation</th>
              <th scope="col">Ce que cela signifie</th>
              <th scope="col">Que faire</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Session expirée (401)</td>
              <td>Votre session OIDC a expiré ou le renouvellement a échoué.</td>
              <td>Reconnectez-vous. Vos saisies en cours sont conservées quand c&apos;est possible.</td>
            </tr>
            <tr>
              <td>Accès refusé (403)</td>
              <td>Votre rôle ne permet pas cette action.</td>
              <td>Contactez votre administrateur si vous pensez qu&apos;il s&apos;agit d&apos;une erreur.</td>
            </tr>
            <tr>
              <td>Introuvable (404)</td>
              <td>L&apos;élément n&apos;existe pas ou n&apos;est plus disponible.</td>
              <td>Vérifiez la référence ou retournez à la recherche.</td>
            </tr>
            <tr>
              <td>Conflit (409)</td>
              <td>L&apos;élément a été modifié par un autre utilisateur (ETag).</td>
              <td>Rechargez l&apos;élément puis réessayez. Ne forcez jamais l&apos;écrasement.</td>
            </tr>
            <tr>
              <td>Fichier trop volumineux (413)</td>
              <td>Le fichier dépasse la limite du service.</td>
              <td>Réduisez la taille (max affiché sur le formulaire) puis réessayez.</td>
            </tr>
            <tr>
              <td>Trop de requêtes (429)</td>
              <td>Vous avez fait trop d&apos;appels en peu de temps.</td>
              <td>Patientez le délai indiqué puis réessayez.</td>
            </tr>
            <tr>
              <td>Service indisponible (5xx / réseau)</td>
              <td>La gateway ne répond pas (panne, réseau lent).</td>
              <td>Vos saisies sont conservées : réessayez plus tard.</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className="card" style={{ marginTop: "1rem" }} aria-labelledby="confidentialite">
        <h2 id="confidentialite">Confidentialité et sécurité</h2>
        <ul>
          <li>Vos tokens ne sont jamais stockés dans le navigateur (cookie HttpOnly chiffré côté serveur).</li>
          <li>Aucune donnée personnelle n&apos;apparaît dans les titres de page, les URL ou les journaux applicatifs.</li>
          <li>Les données de démonstration sont fictives (étiquetées DEMO) et ne constituent ni titre ni preuve de propriété.</li>
          <li>Le masquage d&apos;une action dans l&apos;interface ne remplace jamais le contrôle d&apos;autorisation de l&apos;API.</li>
        </ul>
      </section>

      <section className="card" style={{ marginTop: "1rem" }} aria-labelledby="ecrans">
        <h2 id="ecrans">Petits écrans et tablettes</h2>
        <p>
          Sur petite largeur, la liste des résultats reste entièrement utilisable même si la carte est réduite : aucune action ne dépend
          uniquement de la carte. La navigation latérale devient un menu compact en haut de page.
        </p>
      </section>
    </div>
  );
}
