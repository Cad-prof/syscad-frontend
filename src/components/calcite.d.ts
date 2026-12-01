/* Déclarations JSX pour les web components Calcite utilisés (React 19).
   On utilise `any` pour les attributs afin de rester compatible avec
   les versions de Calcite sans imposer leurs types générés. */

type CalciteProps = Record<string, unknown> & { children?: React.ReactNode };

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "calcite-button": CalciteProps;
      "calcite-input": CalciteProps;
      "calcite-select": CalciteProps;
      "calcite-option": CalciteProps;
      "calcite-checkbox": CalciteProps;
      "calcite-alert": CalciteProps;
      "calcite-chip": CalciteProps;
      "calcite-badge": CalciteProps;
      "calcite-card": CalciteProps;
      "calcite-panel": CalciteProps;
      "calcite-block": CalciteProps;
      "calcite-navigation": CalciteProps;
      "calcite-shell": CalciteProps;
      "calcite-shell-panel": CalciteProps;
      "calcite-shell-center-row": CalciteProps;
      "calcite-tabs": CalciteProps;
      "calcite-tab-nav": CalciteProps;
      "calcite-tab-title": CalciteProps;
      "calcite-tab": CalciteProps;
      "calcite-modal": CalciteProps;
      "calcite-loader": CalciteProps;
      "calcite-pagination": CalciteProps;
      "calcite-notice": CalciteProps;
      "calcite-icon": CalciteProps;
      "calcite-label": CalciteProps;
      "calcite-text-area": CalciteProps;
      "calcite-switch": CalciteProps;
      "calcite-progress": CalciteProps;
      "calcite-table": CalciteProps;
      "calcite-table-row": CalciteProps;
      "calcite-table-cell": CalciteProps;
      "calcite-table-header": CalciteProps;
    }
  }
}

export {};
