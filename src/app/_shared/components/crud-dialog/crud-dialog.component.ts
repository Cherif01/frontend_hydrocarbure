import { Component, OnInit, inject } from '@angular/core';
import { CommonModule }              from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, AbstractControl } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule }      from '@angular/material/button';
import { MatFormFieldModule }   from '@angular/material/form-field';
import { MatInputModule }       from '@angular/material/input';
import { MatSelectModule }      from '@angular/material/select';
import { MatIconModule }        from '@angular/material/icon';
import { MatTooltipModule }     from '@angular/material/tooltip';
import { MatDividerModule }     from '@angular/material/divider';
import { ToastrService }        from 'ngx-toastr';

/* ─────────────────────────── Public types ─────────────────────────── */
export type FieldType = 'text' | 'number' | 'select' | 'textarea' | 'email' | 'tel' | 'date';

export interface SelectOption { value: string; label: string; }

export interface FormField {
  key:          string;
  label:        string;
  type:         FieldType;
  placeholder?: string;
  required?:    boolean;
  options?:     string[] | SelectOption[];
  hint?:        string;
  icon?:        string;
  cols?:        1 | 2;
  readonly?:    boolean;
}

export interface CrudDialogData {
  mode:        'create' | 'edit' | 'view';
  title:       string;
  icon:        string;
  color:       string;
  entityLabel: string;
  fields:      FormField[];
  values?:     Record<string, unknown>;
}

/* ─────────────────────────── Component ────────────────────────────── */
@Component({
  selector: 'app-crud-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatIconModule,
    MatTooltipModule,
    MatDividerModule,
  ],
  template: `
<div class="dialog-wrapper">

  <!-- ── Header ─────────────────────────────────────────── -->
  <div class="dialog-header" [style.background]="data.color">
    <div class="header-left">
      <div class="header-icon-wrap">
        <mat-icon class="header-icon">{{ data.icon }}</mat-icon>
      </div>
      <div class="header-text">
        <h2 class="header-title">{{ data.title }}</h2>
        <span class="header-mode">{{ modeLabel }}</span>
      </div>
    </div>
    <button mat-icon-button class="close-btn" mat-dialog-close matTooltip="Fermer">
      <mat-icon>close</mat-icon>
    </button>
  </div>

  <!-- ── Body / Form ────────────────────────────────────── -->
  <mat-dialog-content class="dialog-body">
    <form [formGroup]="form" class="crud-form" (ngSubmit)="onSave()">
      <div class="form-grid">
        @for (field of data.fields; track field.key) {
          <div class="field-wrap"
               [class.full-width]="field.cols === 2 || field.type === 'textarea'">

            @if (field.type === 'select') {
              <mat-form-field appearance="outline" class="w-full">
                <mat-label>{{ field.label }}</mat-label>
                @if (field.icon) {
                  <mat-icon matPrefix class="field-prefix-icon">{{ field.icon }}</mat-icon>
                }
                <mat-select [formControlName]="field.key">
                  @for (opt of normalizeOpts(field.options ?? []); track opt.value) {
                    <mat-option [value]="opt.value">{{ opt.label }}</mat-option>
                  }
                </mat-select>
                @if (field.hint) { <mat-hint>{{ field.hint }}</mat-hint> }
                @if (ctrl(field.key)?.invalid && ctrl(field.key)?.touched) {
                  <mat-error>Champ requis</mat-error>
                }
              </mat-form-field>

            } @else if (field.type === 'textarea') {
              <mat-form-field appearance="outline" class="w-full">
                <mat-label>{{ field.label }}</mat-label>
                <textarea matInput [formControlName]="field.key"
                          [placeholder]="field.placeholder ?? ''"
                          [readonly]="isView || !!field.readonly"
                          rows="3"></textarea>
                @if (field.hint) { <mat-hint>{{ field.hint }}</mat-hint> }
                @if (ctrl(field.key)?.invalid && ctrl(field.key)?.touched) {
                  <mat-error>Champ requis</mat-error>
                }
              </mat-form-field>

            } @else {
              <mat-form-field appearance="outline" class="w-full">
                <mat-label>{{ field.label }}</mat-label>
                @if (field.icon) {
                  <mat-icon matPrefix class="field-prefix-icon">{{ field.icon }}</mat-icon>
                }
                <input matInput
                       [formControlName]="field.key"
                       [type]="inputType(field.type)"
                       [placeholder]="field.placeholder ?? ''"
                       [readonly]="isView || !!field.readonly" />
                @if (field.hint) { <mat-hint>{{ field.hint }}</mat-hint> }
                @if (ctrl(field.key)?.invalid && ctrl(field.key)?.touched) {
                  <mat-error>Champ requis</mat-error>
                }
              </mat-form-field>
            }

          </div>
        }
      </div>
    </form>
  </mat-dialog-content>

  <!-- ── Actions ────────────────────────────────────────── -->
  <mat-divider></mat-divider>
  <mat-dialog-actions class="dialog-actions">
    <button mat-stroked-button mat-dialog-close class="cancel-btn">
      <mat-icon>close</mat-icon>
      {{ isView ? 'Fermer' : 'Annuler' }}
    </button>
    @if (!isView) {
      <button mat-raised-button class="save-btn"
              [style.background]="data.color"
              [disabled]="form.invalid"
              (click)="onSave()">
        <mat-icon>{{ data.mode === 'create' ? 'add_circle' : 'save' }}</mat-icon>
        {{ data.mode === 'create' ? 'Créer ' + data.entityLabel : 'Enregistrer' }}
      </button>
    }
  </mat-dialog-actions>

</div>
  `,
  styles: [`
    .dialog-wrapper { display: flex; flex-direction: column; min-width: 480px; max-width: 720px; }

    /* Header */
    .dialog-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 1.25rem 1.5rem;
      color: #fff;
      border-radius: 0;
    }
    .header-left { display: flex; align-items: center; gap: 1rem; }
    .header-icon-wrap {
      width: 44px; height: 44px;
      border-radius: 12px;
      background: rgba(255,255,255,.2);
      display: flex; align-items: center; justify-content: center;
    }
    .header-icon { font-size: 24px; width: 24px; height: 24px; color: #fff; }
    .header-title { margin: 0; font-size: 1.15rem; font-weight: 700; line-height: 1.2; }
    .header-mode  {
      font-size: 0.72rem; font-weight: 600;
      background: rgba(255,255,255,.25);
      border-radius: 100px;
      padding: 2px 10px;
      letter-spacing: .04em;
    }
    .close-btn { color: #fff !important; opacity: .8; }
    .close-btn:hover { opacity: 1; }

    /* Body */
    .dialog-body { padding: 1.5rem 1.5rem 0.5rem !important; }

    /* Form grid — 2 equal columns */
    .form-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0 1rem;
    }
    .field-wrap { display: flex; flex-direction: column; }
    .field-wrap.full-width { grid-column: 1 / -1; }
    .w-full { width: 100%; }

    .field-prefix-icon { color: #64748b; font-size: 18px; width: 18px; height: 18px; margin-right: 4px; }

    /* Actions */
    .dialog-actions {
      padding: 1rem 1.5rem !important;
      gap: 0.75rem;
      justify-content: flex-end !important;
    }
    .cancel-btn { color: #64748b !important; }
    .save-btn   { color: #fff !important; }
    .save-btn mat-icon { margin-right: 4px; font-size: 18px; width: 18px; height: 18px; }
    .cancel-btn mat-icon { margin-right: 4px; font-size: 18px; width: 18px; height: 18px; }

    /* Responsive */
    @media (max-width: 560px) {
      .dialog-wrapper { min-width: unset; }
      .form-grid { grid-template-columns: 1fr; }
      .field-wrap.full-width { grid-column: auto; }
    }
  `],
})
export class CrudDialogComponent implements OnInit {

  readonly data     = inject<CrudDialogData>(MAT_DIALOG_DATA);
  readonly dialogRef = inject(MatDialogRef<CrudDialogComponent>);
  private readonly fb     = inject(FormBuilder);
  private readonly toastr = inject(ToastrService);

  form!: FormGroup;

  get isView(): boolean { return this.data.mode === 'view'; }

  get modeLabel(): string {
    return this.data.mode === 'create' ? 'Nouveau' :
           this.data.mode === 'edit'   ? 'Modification' : 'Consultation';
  }

  ngOnInit(): void {
    const controls: Record<string, AbstractControl> = {};
    for (const f of this.data.fields) {
      const val = this.data.values?.[f.key] ?? '';
      controls[f.key] = this.fb.control(
        { value: val, disabled: this.isView || !!f.readonly },
        f.required ? Validators.required : []
      );
    }
    this.form = this.fb.group(controls);
  }

  ctrl(key: string) { return this.form.get(key); }

  normalizeOpts(opts: string[] | SelectOption[]): SelectOption[] {
    if (!opts.length) return [];
    if (typeof opts[0] === 'string') {
      return (opts as string[]).map(s => ({ value: s, label: s }));
    }
    return opts as SelectOption[];
  }

  inputType(type: FieldType): string {
    const map: Record<string, string> = {
      number: 'number', email: 'email', tel: 'tel', date: 'date',
    };
    return map[type] ?? 'text';
  }

  onSave(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const result = this.form.getRawValue();
    const verb = this.data.mode === 'create' ? 'créé' : 'modifié';
    this.toastr.success(`${this.data.entityLabel} ${verb} avec succès`, this.data.title);
    this.dialogRef.close(result);
  }
}
