import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { ToastrService } from 'ngx-toastr';

import { AffectationPistoletService } from '../../../../_shared/services/affectation-pistolet.service';
import { PistoletService }            from '../../../../_shared/services/pistolet.service';
import { EmployeeService }            from '../../../../_shared/services/employee.service';
import { ClientService }              from '../../../../_shared/services/client.service';
import { CreanceService }             from '../../../../_shared/services/creance.service';
import { OperationService }           from '../../../../_shared/services/operation.service';
import { CuveService }                from '../../../../_shared/services/cuve.service';
import { CuveJaugeageService }        from '../../../../_shared/services/cuve-jaugeage.service';
import { ApprovisionService }         from '../../../../_shared/services/approvision.service';
import { ListPageData }               from '../../../../_shared/components/app-list-page/app-list-page.component';
import {
  AffectationPistolet, Pistolet, Employee,
  Client, Creance, Cuve, CuveJaugeage,
} from '../../../../_shared/api/models';

const C = '#388e3c';

const empty = (overrides: Partial<ListPageData>): ListPageData => ({
  title: '', icon: '', color: C, stats: [], actions: [], columns: [], rows: [], ...overrides,
});

const fmt     = (n: number, dec = 0) => n.toLocaleString('fr-FR', { maximumFractionDigits: dec });
const isToday = (iso: string) => new Date(iso).toDateString() === new Date().toDateString();

// ── Shifts ─────────────────────────────────────────────────────────
export const shiftsResolver: ResolveFn<ListPageData> = () => {
  const affSvc  = inject(AffectationPistoletService);
  const pistSvc = inject(PistoletService);
  const empSvc  = inject(EmployeeService);
  const toast   = inject(ToastrService);

  return forkJoin({
    affs:      affSvc.list().pipe(catchError((e) => { toast.error(e?.error?.message || 'Impossible de charger les shifts', 'Erreur serveur'); return of([] as AffectationPistolet[]); })),
    pistolets: pistSvc.list().pipe(catchError(() => of([] as Pistolet[]))),
    employees: empSvc.list().pipe(catchError(() => of([] as Employee[]))),
  }).pipe(
    map(({ affs, pistolets, employees }) => {
      const pMap = Object.fromEntries(pistolets.map(p => [p.id, p]));
      const eMap = Object.fromEntries(employees.map(e => [e.id, e]));

      // trier du plus récent au plus ancien
      const sorted = [...affs].sort((a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );

      const enCours      = affs.filter(a => a.is_active).length;
      const today        = affs.filter(a => isToday(a.created_at));
      const volAujourd   = today.reduce((s, a) => s + (a.litre_vendu ?? 0), 0);
      const caAujourd    = today.reduce((s, a) => s + (a.montant_recu ?? 0), 0);
      const operateurs   = new Set(affs.map(a => a.employee_id)).size;

      return {
        title: 'Gestion des shifts',
        icon: 'schedule',
        color: C,
        stats: [
          { label: "Shifts aujourd'hui", value: String(today.length),               icon: 'schedule',    color: C         },
          { label: 'En cours',           value: String(enCours),                    icon: 'play_circle', color: '#10b981' },
          { label: "Volume du jour",     value: fmt(volAujourd, 1) + ' L',         icon: 'water_drop',  color: '#1976d2' },
          { label: "CA du jour",         value: fmt(caAujourd) + ' GNF',           icon: 'payments',    color: '#f97316' },
        ],
        actions: [],
        columns: [
          { key: 'pistolet',    header: 'Pistolet'                                              },
          { key: 'produit',     header: 'Produit'                                               },
          { key: 'operateur',   header: 'Pompiste'                                              },
          { key: 'debut',       header: 'Ouverture'                                             },
          { key: 'fin',         header: 'Fermeture'                                             },
          { key: 'idxOuv',      header: 'Index ouv.',   align: 'right', type: 'amount' as const },
          { key: 'idxFer',      header: 'Index fer.',   align: 'right', type: 'amount' as const },
          { key: 'volume',      header: 'Litres vendus', align: 'right', type: 'amount' as const },
          { key: 'prixJour',    header: 'Prix/L (GNF)', align: 'right', type: 'amount' as const },
          { key: 'montant',     header: 'Montant attendu', align: 'right', type: 'amount' as const },
          { key: 'recu',        header: 'Montant reçu',   align: 'right', type: 'amount' as const },
          { key: 'ecart',       header: 'Écart',          align: 'right', type: 'amount' as const },
          { key: 'statut',      header: 'Statut',                         type: 'status'  as const },
        ],
        rows: sorted.map(a => {
          const p     = pMap[a.pistolet_id];
          const e     = eMap[a.employee_id];
          const ecart = a.montant_recu != null && a.montant_attentu != null
            ? a.montant_recu - a.montant_attentu
            : null;
          return {
            pistolet:  p?.libelle                    ?? `Pistolet #${a.pistolet_id}`,
            produit:   p?.hydrocarbure?.libelle      ?? '—',
            operateur: e?.name                       ?? `Employé #${a.employee_id}`,
            debut:     a.created_at,
            fin:       !a.is_active ? a.updated_at   : '—',
            idxOuv:    fmt(a.index_ouverture, 1),
            idxFer:    a.index_fermeture != null ? fmt(a.index_fermeture, 1) : '—',
            volume:    a.litre_vendu    != null ? fmt(a.litre_vendu, 1)     : '—',
            prixJour:  a.prix_vente_jour != null ? fmt(a.prix_vente_jour)   : '—',
            montant:   a.montant_attentu != null ? fmt(a.montant_attentu)   : '—',
            recu:      a.montant_recu   != null ? fmt(a.montant_recu)       : '—',
            ecart:     ecart != null ? fmt(ecart)                            : '—',
            statut:    a.is_active ? 'En cours' : 'Clôturé',
          };
        }),
      } as ListPageData;
    }),
    catchError(() => of(empty({ title: 'Gestion des shifts', icon: 'schedule' }))),
  );
};

// ── Relevés d'index ────────────────────────────────────────────────
export const relevesResolver: ResolveFn<ListPageData> = () => {
  const affSvc  = inject(AffectationPistoletService);
  const pistSvc = inject(PistoletService);
  const toast   = inject(ToastrService);

  return forkJoin({
    affs:      affSvc.list().pipe(catchError((e) => { toast.error(e?.error?.message || 'Impossible de charger les relevés', 'Erreur serveur'); return of([] as AffectationPistolet[]); })),
    pistolets: pistSvc.list().pipe(catchError(() => of([] as Pistolet[]))),
  }).pipe(
    map(({ affs, pistolets }) => {
      const pMap    = Object.fromEntries(pistolets.map(p => [p.id, p]));
      const totalL  = affs.reduce((s, a) => s + (a.litre_vendu ?? 0), 0);
      const enCours = affs.filter(a => a.is_active).length;
      const actifP  = pistolets.filter(p => p.is_active).length;

      return {
        title: "Relevés d'index",
        icon: 'speed',
        color: C,
        stats: [
          { label: 'Relevés totaux',   value: String(affs.length),        icon: 'speed',             color: C         },
          { label: 'Volume total',     value: fmt(totalL) + ' L',         icon: 'water_drop',        color: '#1976d2' },
          { label: 'En cours',         value: String(enCours),             icon: 'play_circle',       color: '#10b981' },
          { label: 'Pistolets actifs', value: String(actifP),              icon: 'local_gas_station', color: '#f97316' },
        ],
        actions: [],
        columns: [
          { key: 'pistolet',    header: 'Pistolet'                                              },
          { key: 'produit',     header: 'Produit'                                               },
          { key: 'indexDebut',  header: 'Index ouverture',  align: 'right', type: 'amount'      },
          { key: 'indexFin',    header: 'Index fermeture',  align: 'right', type: 'amount'      },
          { key: 'volume',      header: 'Volume (L)',        align: 'right', type: 'amount'      },
          { key: 'montant',     header: 'Montant (GNF)',     align: 'right', type: 'amount'      },
          { key: 'date',        header: 'Ouverture'                                              },
          { key: 'statut',      header: 'Statut',                           type: 'status'       },
        ],
        rows: affs.map(a => {
          const p = pMap[a.pistolet_id];
          return {
            pistolet:   p?.libelle ?? `Pistolet #${a.pistolet_id}`,
            produit:    p?.hydrocarbure?.libelle ?? '—',
            indexDebut: fmt(a.index_ouverture, 1),
            indexFin:   a.index_fermeture != null ? fmt(a.index_fermeture, 1) : '—',
            volume:     a.litre_vendu     != null ? fmt(a.litre_vendu, 1) : '—',
            montant:    a.montant_attentu != null ? fmt(a.montant_attentu) : '—',
            date:       a.created_at,
            statut:     a.is_active ? 'En cours' : 'Clôturé',
          };
        }),
      } as ListPageData;
    }),
    catchError(() => of(empty({ title: "Relevés d'index", icon: 'speed' }))),
  );
};

// ── Clients crédit ─────────────────────────────────────────────────
export const clientsResolver: ResolveFn<ListPageData> = () => {
  const clientSvc  = inject(ClientService);

  return clientSvc.list().pipe(
    map(clients => {
      const actifs     = clients.filter(c => c.is_active).length;
      const avecHydro  = clients.filter(c => (c.hydrocarbures?.length ?? 0) > 0).length;

      return {
        title: 'Clients crédit',
        icon: 'people',
        color: C,
        stats: [
          { label: 'Total clients',  value: String(clients.length), icon: 'people',               color: C         },
          { label: 'Actifs',         value: String(actifs),          icon: 'check_circle',         color: '#10b981' },
          { label: 'Inactifs',       value: String(clients.length - actifs), icon: 'cancel',       color: '#ef4444' },
          { label: 'Avec crédit',    value: String(avecHydro),       icon: 'account_balance_wallet', color: '#f59e0b' },
        ],
        actions: [
          { label: 'Nouveau client', icon: 'person_add', primary: true },
          { label: 'Exporter',       icon: 'download' },
        ],
        columns: [
          { key: 'client',     header: 'Client'                              },
          { key: 'telephone',  header: 'Téléphone'                          },
          { key: 'adresse',    header: 'Adresse'                             },
          { key: 'produits',   header: 'Produits autorisés'                  },
          { key: 'statut',     header: 'Statut', type: 'status' as const    },
        ],
        rows: clients.map(c => ({
          client:    c.name,
          telephone: c.telephone,
          adresse:   c.adresse ?? '—',
          produits:  c.hydrocarbures?.map(h => h.hydrocarbure?.libelle).filter(Boolean).join(', ') || '—',
          statut:    c.is_active ? 'Actif' : 'Inactif',
        })),
      } as ListPageData;
    }),
    catchError(() => of(empty({ title: 'Clients crédit', icon: 'people' }))),
  );
};

// ── Créances ───────────────────────────────────────────────────────
export const creancesResolver: ResolveFn<ListPageData> = () => {
  const creanceSvc = inject(CreanceService);
  const clientSvc  = inject(ClientService);

  return forkJoin({
    creances: creanceSvc.list().pipe(catchError(() => of([] as Creance[]))),
    clients:  clientSvc.list().pipe(catchError(() => of([] as Client[]))),
  }).pipe(
    map(({ creances, clients }) => {
      const cMap       = Object.fromEntries(clients.map(c => [c.id, c]));
      const totalMont  = creances.reduce((s, c) => s + c.montant, 0);
      const totalPaye  = creances.reduce((s, c) => s + (c.paiements?.reduce((p, pmt) => p + pmt.montant, 0) ?? 0), 0);
      const impayees   = creances.filter(c => !(c.paiements?.length)).length;

      return {
        title: 'Gestion des créances',
        icon: 'money_off',
        color: C,
        stats: [
          { label: 'Total créances',  value: fmt(totalMont) + ' GNF', icon: 'money_off', color: C         },
          { label: 'Impayées',        value: String(impayees),         icon: 'warning',   color: '#ef4444' },
          { label: 'Partiellement',   value: String(creances.length - impayees), icon: 'check', color: '#10b981' },
          { label: 'Total payé',      value: fmt(totalPaye) + ' GNF', icon: 'payments',  color: '#1976d2' },
        ],
        actions: [
          { label: 'Encaisser',        icon: 'payments', primary: true },
          { label: 'Relancer clients', icon: 'email',    warn: true    },
        ],
        columns: [
          { key: 'client',   header: 'Client'                                        },
          { key: 'date',     header: 'Date',           type: 'date' as const         },
          { key: 'litres',   header: 'Litres (L)',      align: 'right', type: 'amount' as const },
          { key: 'montant',  header: 'Montant (GNF)',   align: 'right', type: 'amount' as const },
          { key: 'paye',     header: 'Payé (GNF)',      align: 'right', type: 'amount' as const },
          { key: 'resteDu',  header: 'Reste dû (GNF)', align: 'right', type: 'amount' as const },
          { key: 'statut',   header: 'Statut',          type: 'status' as const      },
        ],
        rows: creances.map(c => {
          const paye   = c.paiements?.reduce((s, p) => s + p.montant, 0) ?? 0;
          const reste  = c.montant - paye;
          return {
            client:  cMap[c.client_id]?.name ?? `Client #${c.client_id}`,
            date:    c.date_creance,
            litres:  fmt(c.total_litre, 1),
            montant: fmt(c.montant),
            paye:    fmt(paye),
            resteDu: fmt(reste),
            statut:  reste <= 0 ? 'Soldé' : paye > 0 ? 'En cours' : 'Impayé',
          };
        }),
      } as ListPageData;
    }),
    catchError(() => of(empty({ title: 'Gestion des créances', icon: 'money_off' }))),
  );
};

// ── Caisse ─────────────────────────────────────────────────────────
export const caisseResolver: ResolveFn<ListPageData> = () => {
  const opSvc = inject(OperationService);

  return opSvc.list().pipe(
    map(ops => {
      const entrees = ops.filter(o => o.type_operation?.nature === true);
      const sorties = ops.filter(o => o.type_operation?.nature === false);
      const totalE  = entrees.reduce((s, o) => s + o.montant, 0);
      const totalS  = sorties.reduce((s, o) => s + o.montant, 0);

      return {
        title: 'Caisse journalière',
        icon: 'point_of_sale',
        color: C,
        stats: [
          { label: 'Opérations',    value: String(ops.length),   icon: 'receipt',      color: C         },
          { label: 'Total entrées', value: fmt(totalE) + ' GNF', icon: 'trending_up',  color: '#10b981' },
          { label: 'Total sorties', value: fmt(totalS) + ' GNF', icon: 'trending_down', color: '#ef4444' },
          { label: 'Solde net',     value: fmt(totalE - totalS) + ' GNF', icon: 'account_balance', color: '#1976d2' },
        ],
        actions: [
          { label: 'Nouvelle opération', icon: 'add',  primary: true },
          { label: 'Clôturer caisse',    icon: 'lock', warn: true    },
        ],
        columns: [
          { key: 'date',        header: 'Date / Heure'                              },
          { key: 'operation',   header: "Type d'opération"                          },
          { key: 'montant',     header: 'Montant (GNF)', align: 'right', type: 'amount' as const },
          { key: 'caisse',      header: 'Caisse'                                    },
          { key: 'commentaire', header: 'Commentaire'                               },
          { key: 'nature',      header: 'Nature',         type: 'status' as const   },
        ],
        rows: ops.map(o => ({
          date:        o.date_operation,
          operation:   o.type_operation?.libelle ?? '—',
          montant:     fmt(o.montant),
          caisse:      o.caisse?.libelle ?? '—',
          commentaire: o.commentaire ?? '—',
          nature:      o.type_operation?.nature ? 'Entrée' : 'Sortie',
        })),
      } as ListPageData;
    }),
    catchError(() => of(empty({ title: 'Caisse journalière', icon: 'point_of_sale' }))),
  );
};

// ── Jaugeages des cuves ────────────────────────────────────────────
export const jaugeagesResolver: ResolveFn<ListPageData> = () => {
  const jaugSvc = inject(CuveJaugeageService);
  const cuveSvc = inject(CuveService);

  return forkJoin({
    jaugeages: jaugSvc.list().pipe(catchError(() => of([] as CuveJaugeage[]))),
    cuves:     cuveSvc.list().pipe(catchError(() => of([] as Cuve[]))),
  }).pipe(
    map(({ jaugeages, cuves }) => {
      const cMap      = Object.fromEntries(cuves.map(c => [c.id, c]));
      const totalEcart = jaugeages.reduce((s, j) => s + j.ecart, 0);
      const anomalies  = jaugeages.filter(j => Math.abs(j.ecart) > 50).length;

      return {
        title: 'Jaugeages des cuves',
        icon: 'water_drop',
        color: C,
        stats: [
          { label: 'Jaugeages total',  value: String(jaugeages.length),          icon: 'water_drop',  color: C         },
          { label: 'Cuves surveillées', value: String(cuves.length),              icon: 'propane_tank', color: '#1976d2' },
          { label: 'Anomalies (>50L)', value: String(anomalies),                  icon: 'warning',     color: '#ef4444' },
          { label: 'Écart cumulé',     value: fmt(Math.abs(totalEcart), 1) + ' L', icon: 'compare_arrows', color: '#f97316' },
        ],
        actions: [
          { label: 'Nouveau jaugeage', icon: 'add', primary: true },
          { label: 'Exporter',         icon: 'download' },
        ],
        columns: [
          { key: 'cuve',       header: 'Cuve'                                               },
          { key: 'produit',    header: 'Produit'                                             },
          { key: 'date',       header: 'Date jaugeage'                                       },
          { key: 'volReel',    header: 'Volume réel (L)',      align: 'right', type: 'amount' as const },
          { key: 'volTheo',    header: 'Volume théorique (L)', align: 'right', type: 'amount' as const },
          { key: 'ecart',      header: 'Écart (L)',            align: 'right', type: 'amount' as const },
          { key: 'capacite',   header: 'Capacité (L)',         align: 'right', type: 'amount' as const },
          { key: 'statut',     header: 'Alerte',                               type: 'status' as const },
        ],
        rows: jaugeages.map(j => {
          const cuve = cMap[j.cuve_id] ?? j.cuve;
          return {
            cuve:     cuve?.libelle     ?? `Cuve #${j.cuve_id}`,
            produit:  cuve?.hydrocarbure?.libelle ?? '—',
            date:     j.date_jauge,
            volReel:  fmt(j.volume_reel, 1),
            volTheo:  fmt(j.volume_theorique, 1),
            ecart:    fmt(j.ecart, 1),
            capacite: cuve?.capacite != null ? fmt(cuve.capacite) : '—',
            statut:   Math.abs(j.ecart) > 50 ? 'Anomalie' : 'Normal',
          };
        }),
      } as ListPageData;
    }),
    catchError(() => of(empty({ title: 'Jaugeages des cuves', icon: 'water_drop' }))),
  );
};

// ── Stock des cuves ────────────────────────────────────────────────
export const stockCuvesResolver: ResolveFn<ListPageData> = () => {
  const cuveSvc = inject(CuveService);
  const jaugSvc = inject(CuveJaugeageService);

  return forkJoin({
    cuves:     cuveSvc.list().pipe(catchError(() => of([] as Cuve[]))),
    jaugeages: jaugSvc.list().pipe(catchError(() => of([] as CuveJaugeage[]))),
  }).pipe(
    map(({ cuves, jaugeages }) => {
      const actives   = cuves.filter(c => c.is_active).length;
      const totalCap  = cuves.reduce((s, c) => s + c.capacite, 0);

      const lastJauge = (cuveId: number) => {
        const relevant = jaugeages.filter(j => j.cuve_id === cuveId);
        if (!relevant.length) return null;
        return relevant.sort((a, b) => new Date(b.date_jauge).getTime() - new Date(a.date_jauge).getTime())[0];
      };

      const totalStock = cuves.reduce((s, c) => {
        const j = lastJauge(c.id);
        return s + (j?.volume_reel ?? 0);
      }, 0);

      return {
        title: 'Stock des cuves',
        icon: 'propane_tank',
        color: C,
        stats: [
          { label: 'Cuves totales', value: String(cuves.length),      icon: 'propane_tank',  color: C         },
          { label: 'Actives',       value: String(actives),             icon: 'check_circle', color: '#10b981' },
          { label: 'Stock total',   value: fmt(totalStock, 0) + ' L',  icon: 'water_drop',   color: '#1976d2' },
          { label: 'Capacité totale', value: fmt(totalCap) + ' L',     icon: 'storage',      color: '#f97316' },
        ],
        actions: [
          { label: 'Nouveau jaugeage', icon: 'add',      primary: true },
          { label: 'Approvisionnement', icon: 'local_shipping' },
        ],
        columns: [
          { key: 'cuve',       header: 'Cuve'                                               },
          { key: 'reference',  header: 'Référence'                                          },
          { key: 'produit',    header: 'Produit'                                             },
          { key: 'stockActuel', header: 'Stock actuel (L)', align: 'right', type: 'amount' as const },
          { key: 'capacite',   header: 'Capacité (L)',      align: 'right', type: 'amount' as const },
          { key: 'taux',       header: '% remplissage',     align: 'center'                 },
          { key: 'dernierJauge', header: 'Dernier jaugeage'                                 },
          { key: 'statut',     header: 'Statut',             type: 'status' as const        },
        ],
        rows: cuves.map(c => {
          const j     = lastJauge(c.id);
          const stock = j?.volume_reel ?? 0;
          const taux  = c.capacite > 0 ? Math.round((stock / c.capacite) * 100) : 0;
          return {
            cuve:        c.libelle,
            reference:   c.reference,
            produit:     c.hydrocarbure?.libelle ?? '—',
            stockActuel: fmt(stock, 0),
            capacite:    fmt(c.capacite),
            taux:        `${taux}%`,
            dernierJauge: j ? j.date_jauge : '—',
            statut:      !c.is_active ? 'Inactif' : taux < 20 ? 'Critique' : taux < 40 ? 'Faible' : 'Normal',
          };
        }),
      } as ListPageData;
    }),
    catchError(() => of(empty({ title: 'Stock des cuves', icon: 'propane_tank' }))),
  );
};

// ── Approvisionnements ─────────────────────────────────────────────
export const approvisionsResolver: ResolveFn<ListPageData> = () => {
  const approSvc = inject(ApprovisionService);

  return approSvc.list().pipe(
    map(appros => {
      const totalTheo = appros.reduce((s, a) => s + a.total_litre_theorique, 0);
      const totalReel = appros.reduce((s, a) => s + a.total_litre_reel, 0);
      const ecartTotal = appros.reduce((s, a) => s + a.ecart, 0);

      return {
        title: 'Approvisionnements',
        icon: 'local_shipping',
        color: C,
        stats: [
          { label: 'Livraisons totales', value: String(appros.length),          icon: 'local_shipping',  color: C         },
          { label: 'Vol. théorique',     value: fmt(totalTheo, 0) + ' L',       icon: 'water_drop',      color: '#1976d2' },
          { label: 'Vol. réel livré',    value: fmt(totalReel, 0) + ' L',       icon: 'check_circle',    color: '#10b981' },
          { label: 'Écart cumulé',       value: fmt(Math.abs(ecartTotal), 1) + ' L', icon: 'compare_arrows', color: '#f97316' },
        ],
        actions: [
          { label: 'Nouvel appro', icon: 'add',      primary: true },
          { label: 'Exporter',     icon: 'download'               },
        ],
        columns: [
          { key: 'reference',  header: 'Référence'                                                  },
          { key: 'date',       header: 'Date livraison'                                              },
          { key: 'citerne',    header: 'Citerne'                                                     },
          { key: 'chauffeur',  header: 'Chauffeur'                                                   },
          { key: 'volTheo',    header: 'Vol. théorique (L)', align: 'right', type: 'amount' as const },
          { key: 'volReel',    header: 'Vol. réel (L)',      align: 'right', type: 'amount' as const },
          { key: 'ecart',      header: 'Écart (L)',          align: 'right', type: 'amount' as const },
          { key: 'statut',     header: 'Statut',              type: 'status' as const               },
        ],
        rows: appros.map(a => {
          const aff     = a.affectation_citerne;
          const ecartAbs = Math.abs(a.ecart);
          return {
            reference: a.reference,
            date:      a.date_approvision,
            citerne:   aff?.citerne?.immatriculation ?? '—',
            chauffeur: aff?.employee?.name           ?? '—',
            volTheo:   fmt(a.total_litre_theorique, 0),
            volReel:   fmt(a.total_litre_reel, 0),
            ecart:     fmt(a.ecart, 1),
            statut:    ecartAbs > 100 ? 'Anomalie' : ecartAbs > 0 ? 'Écart mineur' : 'Conforme',
          };
        }),
      } as ListPageData;
    }),
    catchError(() => of(empty({ title: 'Approvisionnements', icon: 'local_shipping' }))),
  );
};
