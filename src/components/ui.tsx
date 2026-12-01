"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { problemMessage } from "@/lib/api-client";

/**
 * Composants d'état accessibles (WCAG 2.2 AA) : chargement, vide, erreur,
 * accès refusé, introuvable. Les messages ne dépendent jamais uniquement
 * de la couleur (icône + texte + rôle ARIA).
 */

export function LoadingState({ label = "Chargement en cours…" }: { label?: string }) {
  return (
    <div className="state state--loading" role="status" aria-live="polite">
      <calcite-loader label={label} scale="m" />
      <p>{label}</p>
    </div>
  );
}

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="state" role="status">
      <h3>{title}</h3>
      {description ? <p>{description}</p> : null}
      {action}
    </div>
  );
}

export function ErrorState({ error, onRetry, title = "Une erreur est survenue" }: { error: unknown; onRetry?: () => void; title?: string }) {
  const msg = problemMessage(error);
  const status = error && typeof error === "object" && "status" in error ? Number((error as { status: unknown }).status) : null;
  if (status === 403) return <ForbiddenState onRetry={onRetry} />;
  if (status === 404) return <NotFoundState onRetry={onRetry} />;
  return (
    <div className="state state--error" role="alert">
      <h3>{title}</h3>
      <p>{msg}</p>
      <p className="hint">Vos saisies sont conservées. Vous pouvez réessayer sans tout recommencer.</p>
      {onRetry ? (
        <calcite-button kind="brand" onClick={onRetry}>
          Réessayer
        </calcite-button>
      ) : null}
    </div>
  );
}

export function ForbiddenState({ onRetry }: { onRetry?: () => void }) {
  return (
    <div className="state state--error" role="alert">
      <h3>Accès refusé</h3>
      <p>Votre rôle ne permet pas d&apos;accéder à cet élément. Si vous pensez qu&apos;il s&apos;agit d&apos;une erreur, contactez votre administrateur.</p>
      <p className="hint">Le masquage dans l&apos;interface ne remplace jamais le contrôle d&apos;autorisation de l&apos;API.</p>
      {onRetry ? (
        <calcite-button kind="brand" onClick={onRetry}>
          Réessayer
        </calcite-button>
      ) : null}
      <p>
        <Link href="/">Retour à l&apos;accueil</Link>
      </p>
    </div>
  );
}

export function NotFoundState({ onRetry }: { onRetry?: () => void }) {
  return (
    <div className="state" role="status">
      <h3>Élément introuvable</h3>
      <p>Cet élément n&apos;existe pas ou n&apos;est plus disponible.</p>
      {onRetry ? (
        <calcite-button kind="brand" onClick={onRetry}>
          Réessayer
        </calcite-button>
      ) : null}
      <p>
        <Link href="/recherche">Retour à la recherche</Link>
      </p>
    </div>
  );
}

export function DemoNotice({ children }: { children?: ReactNode }) {
  return (
    <calcite-notice open kind="warning" heading="Données de démonstration" closable={false}>
      <span slot="message">
        {children ?? "Données fictives étiquetées DEMO. Ne constituent ni un titre, ni une décision, ni une preuve de propriété. Les modifications en mode démonstration restent locales et ne sont pas transmises à l'API."}
      </span>
    </calcite-notice>
  );
}

export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="field-error" role="alert">
      {message}
    </p>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div className="dialog-backdrop" role="presentation">
      <div className="dialog" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-desc">
        <h2 id="confirm-title">{title}</h2>
        <p id="confirm-desc">{description}</p>
        <div className="dialog-actions">
          <calcite-button kind="neutral" onClick={onCancel}>
            Annuler
          </calcite-button>
          <calcite-button kind="danger" onClick={onConfirm}>
            {confirmLabel}
          </calcite-button>
        </div>
      </div>
    </div>
  );
}
