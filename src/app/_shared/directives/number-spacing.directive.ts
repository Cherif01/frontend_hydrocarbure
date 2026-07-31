import {
  Directive,
  ElementRef,
  HostBinding,
  HostListener,
  Input,
  forwardRef,
  inject,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

/**
 * Directive de formatage automatique des champs numériques.
 *
 * Usage :
 *   <input matInput appNumberSpacing />               → entier (0 décimales)
 *   <input matInput [appNumberSpacing]="2" />         → 2 décimales
 *   <input matInput formControlName="montant" appNumberSpacing />
 *   <input matInput [(ngModel)]="litres" [appNumberSpacing]="1" />
 *
 * - Affiche les séparateurs de milliers (espace insécable, locale fr-FR)
 * - Le modèle reçoit et émet toujours un `number | null`
 * - Compatible FormControl (reactive) et ngModel (template-driven)
 */
@Directive({
  selector: 'input[appNumberSpacing]',
  standalone: true,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NumberSpacingDirective),
      multi: true,
    },
  ],
})
export class NumberSpacingDirective implements ControlValueAccessor {
  private readonly el = inject(ElementRef<HTMLInputElement>);

  /** Nombre de décimales affichées sur blur. 0 = entier. */
  @Input('appNumberSpacing') decimals: number | '' = 0;

  // Force le type texte afin d'accepter les caractères de formatage
  @HostBinding('type') readonly inputType = 'text';

  @HostBinding('attr.inputmode')
  get inputMode(): string {
    return +this.decimals > 0 ? 'decimal' : 'numeric';
  }

  private _onChange: (v: number | null) => void = () => {};
  private _onTouched: () => void = () => {};

  // ── ControlValueAccessor ────────────────────────────────────────────────────

  writeValue(value: unknown): void {
    const n = this.coerce(value);
    this.el.nativeElement.value = n != null ? this.format(n) : '';
  }

  registerOnChange(fn: (v: number | null) => void): void {
    this._onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this._onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.el.nativeElement.disabled = disabled;
  }

  // ── Événements DOM ──────────────────────────────────────────────────────────

  @HostListener('input', ['$event'])
  onInput(event: Event): void {
    this._onChange(this.parse((event.target as HTMLInputElement).value));
  }

  @HostListener('blur')
  onBlur(): void {
    this._onTouched();
    const n = this.parse(this.el.nativeElement.value);
    this.el.nativeElement.value = n != null ? this.format(n) : '';
  }

  // ── Helpers ─────────────────────────────────────────────────────────────────

  private coerce(v: unknown): number | null {
    if (v == null) return null;
    const n =
      typeof v === 'number'
        ? v
        : parseFloat(String(v).replace(/\s/g, '').replace(',', '.'));
    return isNaN(n) ? null : n;
  }

  private parse(s: string): number | null {
    const clean = s.replace(/\s/g, '').replace(',', '.');
    const n = parseFloat(clean);
    return isNaN(n) ? null : n;
  }

  private format(n: number): string {
    const dec =
      this.decimals === '' || this.decimals == null ? 0 : +this.decimals;
    return n.toLocaleString('fr-FR', {
      minimumFractionDigits: 0,
      maximumFractionDigits: dec,
    });
  }
}
