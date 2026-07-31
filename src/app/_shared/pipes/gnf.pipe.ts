import { Pipe, PipeTransform } from '@angular/core';

/**
 * Formate un montant en GNF (ou autre unité) avec séparateur de milliers fr-GN.
 *
 * Usages :
 *   {{ 125000 | gnf }}            → "125 000 GNF"
 *   {{ 125000 | gnf:'' }}         → "125 000"          (sans unité)
 *   {{ 12500.5 | gnf:'L':1 }}     → "12 500,5 L"
 *   {{ '11500.00' | gnf }}        → "11 500 GNF"       (string API accepté)
 *   {{ null | gnf }}              → "—"
 */
@Pipe({ name: 'gnf', standalone: true, pure: true })
export class GnfPipe implements PipeTransform {
  transform(
    value: number | string | null | undefined,
    unit = 'GNF',
    decimals = 0,
  ): string {
    if (value === null || value === undefined || value === '') return '—';

    const num = typeof value === 'string' ? parseFloat(value) : value;
    if (isNaN(num)) return '—';

    const formatted = num.toLocaleString('fr-GN', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });

    return unit ? `${formatted} ${unit}` : formatted;
  }
}
