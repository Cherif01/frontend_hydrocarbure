/**
 * DemoMaterialModule — Angular Material 19 + CDK 19
 * Référence centralisée de tous les modules Material/CDK disponibles.
 * À importer dans les modules NgModule legacy ou les specs de test.
 *
 * Angular 19 : dans les applications standalone, préférer importer
 * chaque module directement dans le tableau `imports` du composant.
 */

import { NgModule }           from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

// ── Angular CDK ───────────────────────────────────────────────────────────────
import { A11yModule }         from '@angular/cdk/a11y';
import { CdkAccordionModule } from '@angular/cdk/accordion';
import { BidiModule }         from '@angular/cdk/bidi';
import { ClipboardModule }    from '@angular/cdk/clipboard';
import { DragDropModule }     from '@angular/cdk/drag-drop';
import { CdkListboxModule }   from '@angular/cdk/listbox';
import { ObserversModule }    from '@angular/cdk/observers';
import { OverlayModule }      from '@angular/cdk/overlay';
import { PlatformModule }     from '@angular/cdk/platform';
import { PortalModule }       from '@angular/cdk/portal';
import { ScrollingModule }    from '@angular/cdk/scrolling';
import { CdkStepperModule }   from '@angular/cdk/stepper';
import { CdkTableModule }     from '@angular/cdk/table';
import { TextFieldModule }    from '@angular/cdk/text-field';
import { CdkTreeModule }      from '@angular/cdk/tree';

// ── Angular Material ──────────────────────────────────────────────────────────
import { MatAutocompleteModule }   from '@angular/material/autocomplete';
import { MatBadgeModule }          from '@angular/material/badge';
import { MatBottomSheetModule }    from '@angular/material/bottom-sheet';
import { MatButtonModule }         from '@angular/material/button';
import { MatButtonToggleModule }   from '@angular/material/button-toggle';
import { MatCardModule }           from '@angular/material/card';
import { MatCheckboxModule }       from '@angular/material/checkbox';
import { MatChipsModule }          from '@angular/material/chips';
import { MatNativeDateModule }     from '@angular/material/core';
import { MatDatepickerModule }     from '@angular/material/datepicker';
import { MatDialogModule }         from '@angular/material/dialog';
import { MatDividerModule }        from '@angular/material/divider';
import { MatExpansionModule }      from '@angular/material/expansion';
import { MatFormFieldModule }      from '@angular/material/form-field';
import { MatGridListModule }       from '@angular/material/grid-list';
import { MatIconModule }           from '@angular/material/icon';
import { MatInputModule }          from '@angular/material/input';
import { MatListModule }           from '@angular/material/list';
import { MatMenuModule }           from '@angular/material/menu';
import { MatPaginatorModule }      from '@angular/material/paginator';
import { MatProgressBarModule }    from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatRadioModule }          from '@angular/material/radio';
import { MatRippleModule }         from '@angular/material/core';
import { MatSelectModule }         from '@angular/material/select';
import { MatSidenavModule }        from '@angular/material/sidenav';
import { MatSlideToggleModule }    from '@angular/material/slide-toggle';
import { MatSliderModule }         from '@angular/material/slider';
import { MatSnackBarModule }       from '@angular/material/snack-bar';
import { MatSortModule }           from '@angular/material/sort';
import { MatStepperModule }        from '@angular/material/stepper';
import { MatTableModule }          from '@angular/material/table';
import { MatTabsModule }           from '@angular/material/tabs';
import { MatTimepickerModule }     from '@angular/material/timepicker';  // ← nouveau Material 19
import { MatToolbarModule }        from '@angular/material/toolbar';
import { MatTooltipModule }        from '@angular/material/tooltip';
import { MatTreeModule }           from '@angular/material/tree';

const MATERIAL_MODULES = [
  // Forms
  FormsModule,
  ReactiveFormsModule,

  // CDK
  A11yModule,
  BidiModule,
  CdkAccordionModule,
  CdkListboxModule,
  CdkStepperModule,
  CdkTableModule,
  CdkTreeModule,
  ClipboardModule,
  DragDropModule,
  ObserversModule,
  OverlayModule,
  PlatformModule,
  PortalModule,
  ScrollingModule,
  TextFieldModule,

  // Material
  MatAutocompleteModule,
  MatBadgeModule,
  MatBottomSheetModule,
  MatButtonModule,
  MatButtonToggleModule,
  MatCardModule,
  MatCheckboxModule,
  MatChipsModule,
  MatNativeDateModule,
  MatDatepickerModule,
  MatTimepickerModule,
  MatDialogModule,
  MatDividerModule,
  MatExpansionModule,
  MatFormFieldModule,
  MatGridListModule,
  MatIconModule,
  MatInputModule,
  MatListModule,
  MatMenuModule,
  MatPaginatorModule,
  MatProgressBarModule,
  MatProgressSpinnerModule,
  MatRadioModule,
  MatRippleModule,
  MatSelectModule,
  MatSidenavModule,
  MatSlideToggleModule,
  MatSliderModule,
  MatSnackBarModule,
  MatSortModule,
  MatStepperModule,
  MatTableModule,
  MatTabsModule,
  MatToolbarModule,
  MatTooltipModule,
  MatTreeModule,
];

@NgModule({
  imports:  MATERIAL_MODULES,
  exports:  MATERIAL_MODULES,
})
export class DemoMaterialModule {}
