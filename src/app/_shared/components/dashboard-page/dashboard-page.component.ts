import { Component, inject } from '@angular/core';
import { ActivatedRoute }   from '@angular/router';
import { toSignal }         from '@angular/core/rxjs-interop';
import { map }              from 'rxjs/operators';
import { MatIconModule }    from '@angular/material/icon';
import { MatButtonModule }  from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';

/* ═══════════════════════════════════════════════════════════════
   Interfaces publiques — importables depuis les routes
═══════════════════════════════════════════════════════════════ */
export interface DashKPI {
  label: string; value: string; subvalue?: string;
  icon: string; color: string; trend?: string; trendUp?: boolean;
}
export interface ChartBar {
  label: string; pct: number; displayVal: string; color: string; sub?: string;
}
export interface GaugeItem {
  label: string; pct: number; display: string; max: string;
  color: string; alert?: boolean;
}
export interface ActivityEvent {
  time: string; title: string; sub?: string;
  type: 'success' | 'warning' | 'error' | 'info'; icon: string;
}
export interface StatusItem {
  label: string; value: string; icon: string;
  type: 'success' | 'warning' | 'error' | 'info' | 'neutral';
}
export interface DashboardPageData {
  title: string; icon: string; color: string; period: string;
  kpis:     DashKPI[];
  chart:    { title: string; icon: string; bars: ChartBar[]; };
  gauges:   { title: string; icon: string; items: GaugeItem[]; };
  activity: { title: string; icon: string; events: ActivityEvent[]; };
  status:   { title: string; icon: string; items: StatusItem[]; };
}

/* ═══════════════════════════════════════════════════════════════
   Component
═══════════════════════════════════════════════════════════════ */
@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [MatIconModule, MatButtonModule, MatTooltipModule],
  template: `
<div class="dash-wrap">
@if (pd(); as pd) {

  <!-- ══ HEADER ══════════════════════════════════════════════ -->
  <div class="dash-header">
    <div class="dh-left">
      <div class="dh-icon-wrap" [style.background]="pd.color + '1a'">
        <mat-icon [style.color]="pd.color">{{ pd.icon }}</mat-icon>
      </div>
      <div class="dh-text">
        <h1 class="dh-title">{{ pd.title }}</h1>
        <span class="dh-period">
          <mat-icon class="period-ic">calendar_today</mat-icon>
          {{ pd.period }}
        </span>
      </div>
    </div>
  </div>

  <!-- ══ KPIs ════════════════════════════════════════════════ -->
  <div class="kpi-row">
    @for (k of pd.kpis; track k.label) {
      <div class="kpi-card" [style.border-top]="'3px solid ' + k.color">
        <div class="kpi-icon-wrap" [style.background]="k.color + '18'">
          <mat-icon [style.color]="k.color">{{ k.icon }}</mat-icon>
        </div>
        <div class="kpi-body">
          <div class="kpi-value">{{ k.value }}</div>
          <div class="kpi-label">{{ k.label }}</div>
          @if (k.subvalue) {
            <div class="kpi-sub">{{ k.subvalue }}</div>
          }
          @if (k.trend) {
            <span class="kpi-trend"
                  [class.trend-up]="k.trendUp === true"
                  [class.trend-down]="k.trendUp === false">
              <mat-icon class="tr-ic">
                {{ k.trendUp === true ? 'arrow_upward' : (k.trendUp === false ? 'arrow_downward' : 'remove') }}
              </mat-icon>
              {{ k.trend }}
            </span>
          }
        </div>
      </div>
    }
  </div>

  <!-- ══ LIGNE CENTRALE : Chart + Activité ═══════════════════ -->
  <div class="mid-row">

    <!-- ── Graphique en barres ─────────────────────────────── -->
    <div class="dash-card chart-card">
      <div class="card-hdr" [style.border-bottom-color]="pd.color + '30'">
        <div class="card-hdr-left">
          <mat-icon [style.color]="pd.color">{{ pd.chart.icon }}</mat-icon>
          <span class="card-hdr-title">{{ pd.chart.title }}</span>
        </div>
      </div>
      <div class="bar-list">
        @for (bar of pd.chart.bars; track bar.label) {
          <div class="bar-row">
            <div class="bar-label-col">
              <span class="bar-lbl">{{ bar.label }}</span>
              @if (bar.sub) { <span class="bar-sub">{{ bar.sub }}</span> }
            </div>
            <div class="bar-track-col">
              <div class="bar-track">
                <div class="bar-fill"
                     [style.width.%]="bar.pct"
                     [style.background]="bar.color">
                </div>
              </div>
            </div>
            <div class="bar-val-col">{{ bar.displayVal }}</div>
          </div>
        }
      </div>
    </div>

    <!-- ── Flux d'activité ─────────────────────────────────── -->
    <div class="dash-card activity-card">
      <div class="card-hdr" [style.border-bottom-color]="pd.color + '30'">
        <div class="card-hdr-left">
          <mat-icon [style.color]="pd.color">{{ pd.activity.icon }}</mat-icon>
          <span class="card-hdr-title">{{ pd.activity.title }}</span>
        </div>
      </div>
      <div class="act-list">
        @for (ev of pd.activity.events; track ev.time + ev.title) {
          <div class="act-item">
            <div class="act-dot-wrap">
              <div class="act-dot" [style.background]="actBg(ev.type)">
                <mat-icon class="act-ic" [style.color]="actColor(ev.type)">{{ ev.icon }}</mat-icon>
              </div>
              <div class="act-line"></div>
            </div>
            <div class="act-body">
              <div class="act-title">{{ ev.title }}</div>
              @if (ev.sub) { <div class="act-sub">{{ ev.sub }}</div> }
              <div class="act-time">{{ ev.time }}</div>
            </div>
          </div>
        }
      </div>
    </div>

  </div><!-- /mid-row -->

  <!-- ══ LIGNE BAS : Jauges + Statuts ════════════════════════ -->
  <div class="bot-row">

    <!-- ── Jauges / Niveaux ────────────────────────────────── -->
    <div class="dash-card gauges-card">
      <div class="card-hdr" [style.border-bottom-color]="pd.color + '30'">
        <div class="card-hdr-left">
          <mat-icon [style.color]="pd.color">{{ pd.gauges.icon }}</mat-icon>
          <span class="card-hdr-title">{{ pd.gauges.title }}</span>
        </div>
      </div>
      <div class="gauge-list">
        @for (g of pd.gauges.items; track g.label) {
          <div class="gauge-item">
            <div class="gauge-hdr">
              <span class="g-lbl">{{ g.label }}</span>
              <span class="g-pct-badge"
                    [class.gauge-ok]="!g.alert && g.pct >= 40"
                    [class.gauge-warn]="!g.alert && g.pct >= 20 && g.pct < 40"
                    [class.gauge-crit]="g.alert || g.pct < 20">
                {{ g.pct }}%
              </span>
            </div>
            <div class="gauge-track">
              <div class="gauge-fill"
                   [style.width.%]="g.pct"
                   [style.background]="gaugeColor(g)">
              </div>
            </div>
            <div class="gauge-footer">
              <span class="g-current" [style.color]="gaugeColor(g)">{{ g.display }}</span>
              <span class="g-max">/ {{ g.max }}</span>
              @if (g.alert) {
                <span class="alert-chip">⚠ Alerte</span>
              }
            </div>
          </div>
        }
      </div>
    </div>

    <!-- ── Grille de statuts ───────────────────────────────── -->
    <div class="dash-card status-card">
      <div class="card-hdr" [style.border-bottom-color]="pd.color + '30'">
        <div class="card-hdr-left">
          <mat-icon [style.color]="pd.color">{{ pd.status.icon }}</mat-icon>
          <span class="card-hdr-title">{{ pd.status.title }}</span>
        </div>
      </div>
      <div class="status-grid">
        @for (s of pd.status.items; track s.label) {
          <div class="status-item" [class]="'si-' + s.type">
            <div class="si-icon-wrap">
              <mat-icon class="si-icon">{{ s.icon }}</mat-icon>
            </div>
            <div class="si-body">
              <div class="si-value">{{ s.value }}</div>
              <div class="si-label">{{ s.label }}</div>
            </div>
          </div>
        }
      </div>
    </div>

  </div><!-- /bot-row -->

}
</div>
  `,
  styles: [`
/* ── Wrapper ────────────────────────────────────────────────── */
.dash-wrap {
  padding: 1.5rem;
  max-width: 1400px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

/* ── Header ─────────────────────────────────────────────────── */
.dash-header { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1rem; }
.dh-left     { display: flex; align-items: center; gap: 1rem; }
.dh-icon-wrap {
  width: 56px; height: 56px; border-radius: 16px;
  display: flex; align-items: center; justify-content: center; flex-shrink: 0;
  mat-icon { font-size: 28px; width: 28px; height: 28px; }
}
.dh-text    { display: flex; flex-direction: column; gap: 4px; }
.dh-title   { margin: 0; font-size: 1.45rem; font-weight: 700; color: #0f172a; line-height: 1.2; }
.dh-period  {
  display: inline-flex; align-items: center; gap: 5px;
  font-size: 0.8rem; color: #64748b;
  .period-ic { font-size: 14px; width: 14px; height: 14px; vertical-align: middle; }
}

/* ── KPI Row ─────────────────────────────────────────────────── */
.kpi-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1rem;
}
.kpi-card {
  background: #fff;
  border-radius: 14px;
  box-shadow: 0 1px 3px rgba(0,0,0,.08), 0 1px 2px rgba(0,0,0,.04);
  padding: 1.25rem;
  display: flex;
  align-items: flex-start;
  gap: 1rem;
  transition: box-shadow .2s, transform .2s;
  &:hover { box-shadow: 0 6px 20px rgba(0,0,0,.1); transform: translateY(-2px); }
}
.kpi-icon-wrap {
  width: 48px; height: 48px; border-radius: 12px;
  display: flex; align-items: center; justify-content: center; flex-shrink: 0;
  mat-icon { font-size: 24px; width: 24px; height: 24px; }
}
.kpi-body  { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1; }
.kpi-value {
  font-size: 1.6rem; font-weight: 800; color: #0f172a; line-height: 1.1;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.kpi-label { font-size: 0.77rem; color: #64748b; font-weight: 500; }
.kpi-sub   { font-size: 0.7rem; color: #94a3b8; }
.kpi-trend {
  display: inline-flex; align-items: center; gap: 3px;
  margin-top: 6px; padding: 2px 8px; border-radius: 100px;
  font-size: 0.7rem; font-weight: 600;
  background: #f1f5f9; color: #64748b;
  .tr-ic { font-size: 12px; width: 12px; height: 12px; }
  &.trend-up   { background: #dcfce7; color: #15803d; }
  &.trend-down { background: #fee2e2; color: #dc2626; }
}

/* ── Card base ───────────────────────────────────────────────── */
.dash-card {
  background: #fff;
  border-radius: 14px;
  box-shadow: 0 1px 3px rgba(0,0,0,.08), 0 1px 2px rgba(0,0,0,.04);
  padding: 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.card-hdr {
  display: flex; align-items: center; justify-content: space-between;
  padding-bottom: 0.875rem;
  border-bottom: 2px solid;
}
.card-hdr-left {
  display: flex; align-items: center; gap: 8px;
  mat-icon { font-size: 20px; width: 20px; height: 20px; }
}
.card-hdr-title { font-size: 0.88rem; font-weight: 700; color: #1e293b; }

/* ── Mid Row ─────────────────────────────────────────────────── */
.mid-row {
  display: grid;
  grid-template-columns: 3fr 2fr;
  gap: 1.25rem;
  align-items: start;
}

/* ── Bar Chart ───────────────────────────────────────────────── */
.bar-list { display: flex; flex-direction: column; gap: 0.75rem; }
.bar-row  {
  display: grid;
  grid-template-columns: 170px 1fr 100px;
  align-items: center;
  gap: 0.75rem;
}
.bar-label-col {
  display: flex; flex-direction: column; gap: 1px;
}
.bar-lbl {
  font-size: 0.8rem; font-weight: 600; color: #1e293b;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.bar-sub { font-size: 0.67rem; color: #94a3b8; }
.bar-track-col {}
.bar-track {
  height: 11px; background: #f1f5f9; border-radius: 100px; overflow: hidden;
}
.bar-fill {
  height: 100%; border-radius: 100px;
  transition: width .6s cubic-bezier(.34,1.56,.64,1);
}
.bar-val-col {
  font-size: 0.78rem; font-weight: 700; color: #1e293b;
  text-align: right; white-space: nowrap;
}

/* ── Activity Feed ───────────────────────────────────────────── */
.act-list { display: flex; flex-direction: column; }
.act-item {
  display: flex; align-items: flex-start; gap: 0.625rem;
  padding-bottom: 0.75rem;
}
.act-dot-wrap {
  display: flex; flex-direction: column; align-items: center; flex-shrink: 0;
}
.act-dot {
  width: 30px; height: 30px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
  .act-ic { font-size: 15px; width: 15px; height: 15px; }
}
.act-line {
  width: 2px; flex: 1; min-height: 8px; background: #f1f5f9; margin-top: 3px;
}
.act-item:last-child .act-line { display: none; }
.act-body { display: flex; flex-direction: column; gap: 2px; flex: 1; min-width: 0; padding-top: 4px; }
.act-title { font-size: 0.8rem; font-weight: 600; color: #1e293b; line-height: 1.3; }
.act-sub   { font-size: 0.71rem; color: #475569; }
.act-time  { font-size: 0.67rem; color: #94a3b8; margin-top: 2px; }

/* ── Bottom Row ─────────────────────────────────────────────── */
.bot-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.25rem;
  align-items: start;
}

/* ── Gauges ─────────────────────────────────────────────────── */
.gauge-list { display: flex; flex-direction: column; gap: 1.1rem; }
.gauge-item { display: flex; flex-direction: column; gap: 5px; }
.gauge-hdr  { display: flex; justify-content: space-between; align-items: center; }
.g-lbl { font-size: 0.8rem; font-weight: 600; color: #1e293b; }
.g-pct-badge {
  font-size: 0.72rem; font-weight: 700; padding: 2px 8px;
  border-radius: 100px; flex-shrink: 0;
}
.gauge-ok   { background: #dcfce7; color: #15803d; }
.gauge-warn { background: #fef9c3; color: #92400e; }
.gauge-crit { background: #fee2e2; color: #991b1b; }

.gauge-track {
  height: 9px; background: #f1f5f9; border-radius: 100px; overflow: hidden;
}
.gauge-fill {
  height: 100%; border-radius: 100px;
  transition: width .5s ease;
}
.gauge-footer {
  display: flex; align-items: center; gap: 6px; font-size: 0.7rem;
}
.g-current { font-weight: 700; }
.g-max     { color: #94a3b8; }
.alert-chip {
  background: #fee2e2; color: #dc2626;
  padding: 1px 7px; border-radius: 100px; font-size: 0.65rem; font-weight: 700;
}

/* ── Status Grid ─────────────────────────────────────────────── */
.status-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.625rem;
}
.status-item {
  display: flex; align-items: center; gap: 0.625rem;
  padding: 0.75rem 0.875rem; border-radius: 10px;
  transition: filter .15s;
  &:hover { filter: brightness(.97); }
}
.si-icon-wrap { flex-shrink: 0; }
.si-icon { font-size: 20px; width: 20px; height: 20px; }
.si-body   { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.si-value  { font-size: 0.88rem; font-weight: 700; line-height: 1.2; }
.si-label  { font-size: 0.67rem; opacity: 0.75; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.si-success { background: #f0fdf4; color: #166534; .si-icon { color: #16a34a; } }
.si-warning { background: #fffbeb; color: #92400e; .si-icon { color: #d97706; } }
.si-error   { background: #fef2f2; color: #991b1b; .si-icon { color: #dc2626; } }
.si-info    { background: #eff6ff; color: #1e40af; .si-icon { color: #3b82f6; } }
.si-neutral { background: #f8fafc; color: #475569; .si-icon { color: #64748b; } }

/* ── Responsive ─────────────────────────────────────────────── */
@media (max-width: 1280px) {
  .bar-row { grid-template-columns: 140px 1fr 90px; }
}
@media (max-width: 1100px) {
  .mid-row { grid-template-columns: 1fr; }
}
@media (max-width: 1024px) {
  .kpi-row { grid-template-columns: repeat(2, 1fr); }
  .bot-row { grid-template-columns: 1fr; }
}
@media (max-width: 768px) {
  .dash-wrap { padding: 1rem; gap: 1rem; }
  .kpi-row   { gap: 0.75rem; }
  .kpi-value { font-size: 1.2rem; }
  .bar-row   { grid-template-columns: 100px 1fr 80px; }
  .dh-title  { font-size: 1.15rem; }
}
@media (max-width: 520px) {
  .kpi-row    { grid-template-columns: repeat(2, 1fr); gap: 0.625rem; }
  .status-grid { grid-template-columns: 1fr; }
  .bar-row    { grid-template-columns: 85px 1fr 75px; }
}
  `],
})
export class DashboardPageComponent {
  private route = inject(ActivatedRoute);

  readonly pd = toSignal(
    this.route.data.pipe(map(d => d as DashboardPageData))
  );

  gaugeColor(g: GaugeItem): string {
    if (g.alert)    return '#ef4444';
    if (g.pct < 20) return '#ef4444';
    if (g.pct < 40) return '#f59e0b';
    return g.color;
  }

  actBg(type: ActivityEvent['type']): string {
    switch (type) {
      case 'success': return '#dcfce7';
      case 'warning': return '#fef9c3';
      case 'error':   return '#fee2e2';
      default:        return '#dbeafe';
    }
  }

  actColor(type: ActivityEvent['type']): string {
    switch (type) {
      case 'success': return '#16a34a';
      case 'warning': return '#d97706';
      case 'error':   return '#dc2626';
      default:        return '#3b82f6';
    }
  }
}
