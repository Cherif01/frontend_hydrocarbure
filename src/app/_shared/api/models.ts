// ═══════════════════════════════════════════════════════════════
//  HydroGest — Types API centralisés
//  Toutes les interfaces correspondent exactement aux réponses
//  du backend Laravel (voir documentation API).
// ═══════════════════════════════════════════════════════════════

// ─── Enveloppe générique ────────────────────────────────────────
export interface ApiResponse<T> {
  status: 0 | 1;
  message: string;
  data?: T;
  token?: string;
  error?: unknown[];
}

// ─── Utilisateurs ───────────────────────────────────────────────
export type UserRole = 'user' | 'admin' | 'super_admin' | 'client';

export interface UserModule {
  id: number;
  module_id: number;
  name: string;
  description: string;
  code_acces: string;
  is_active: boolean;
}

export interface StationMini {
  reference: string;
  libelle: string;
  description: string;
  addresse: string;
  ville: string;
}

export interface UserAffectation {
  id: number;
  station_id: number;
  is_active: boolean;
  station: StationMini;
}

export interface User {
  id: number;
  name: string;
  telephone: string;
  email?: string | null;
  avatar_url?: string | null;
  role: UserRole;
  is_active?: boolean;
  user_modules: UserModule[];
  affectations: UserAffectation[];
  created_at: string;
  updated_at: string;
}

// ─── Stations ───────────────────────────────────────────────────
export interface ActorRef {
  id: number | null;
  name: string | null;
  telephone?: string | null;
}

export interface Station {
  id: number;
  reference: string;
  libelle: string;
  description?: string | null;
  adresse?: string | null;
  ville?: string | null;
  longitude?: number | null;
  latitude?: number | null;
  image?: string | null;
  image_url?: string | null;
  is_active: boolean;
  created_by: ActorRef;
  updated_by: ActorRef;
  created_at: string;
  updated_at: string;
}

// ─── Modules ────────────────────────────────────────────────────
export interface Module {
  id: number;
  name: string;
  description?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// ─── Affectation user-module ────────────────────────────────────
export interface UserModuleRecord {
  id: number;
  user_id: number;
  module_id: number;
  code_acces: string;
  is_active: boolean;
  user?: { id: number; name: string };
  module?: { id: number; name: string };
  created_by?: number;
  created_at?: string;
  updated_at?: string;
}

// ─── Affectation station-user ───────────────────────────────────
export interface AffectationStation {
  id: number;
  station_id: number;
  user_id: number;
  is_active: boolean;
  station: {
    id: number;
    reference: string;
    libelle: string;
    description?: string | null;
    adresse?: string | null;
    ville?: string | null;
  };
  user: {
    id: number;
    name: string;
    telephone: string;
    email?: string | null;
  };
  created_by: ActorRef;
  updated_by: ActorRef;
  created_at: string;
  updated_at: string;
}

// ─── Payloads de requêtes ───────────────────────────────────────
export interface LoginPayload {
  telephone: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  telephone: string;
  email?: string;
  role?: UserRole;
  password: string;
  password_confirmation: string;
  avatar?: File;
}

export interface UpdateProfilePayload {
  name?: string;
  telephone?: string;
  email?: string;
  avatar?: File;
}

export interface UpdatePasswordPayload {
  current_password: string;
  new_password: string;
  new_password_confirmation: string;
}

export interface CreateStationPayload {
  libelle: string;
  reference?: string;
  description?: string;
  adresse?: string;
  ville?: string;
  longitude?: number;
  latitude?: number;
  is_active?: boolean;
  image?: File;
}

export interface CreateModulePayload {
  name: string;
  description?: string;
}

export interface CreateUserModulePayload {
  module_id: number;
  user_id: number;
}

export interface CreateAffectationPayload {
  station_id: number;
  user_id: number;
}

export interface VerifyAccessCodePayload {
  code_acces: string;
}

// ─── Hydrocarbure ────────────────────────────────────────────────
export interface Hydrocarbure {
  id: number;
  libelle: string;
  prix_achat: string;
  prix_vente: string;
  created_by: ActorRef;
  updated_by: ActorRef;
  created_at: string;
  updated_at: string;
}

export interface CreateHydrocarburePayload {
  libelle: string;
  prix_achat: number;
  prix_vente: number;
}

// ─── Pompe ───────────────────────────────────────────────────────
export interface Pompe {
  id: number;
  reference: string;
  station_id: number;
  libelle: string;
  description?: string | null;
  is_active: boolean;
  station?: { id: number; reference: string; libelle: string; adresse?: string | null; ville?: string | null };
  created_by: ActorRef;
  updated_by: ActorRef;
  created_at: string;
  updated_at: string;
}

export interface CreatePompePayload {
  station_id?: number;
  libelle: string;
  description?: string;
  reference?: string;
  is_active?: boolean;
}

// ─── Pistolet ────────────────────────────────────────────────────
export interface Pistolet {
  id: number;
  pompe_id: number;
  hydrocarbure_id: number;
  libelle: string;
  is_active: boolean;
  latest_index?: number | null;
  pompe?: { id: number; reference: string; station_id: number; libelle: string; station?: { id: number; reference: string; libelle: string } };
  hydrocarbure?: { id: number; libelle: string; prix_achat: string; prix_vente: string };
  created_by: ActorRef;
  updated_by: ActorRef;
  created_at: string;
  updated_at: string;
}

export interface CreatePistoletPayload {
  pompe_id: number;
  hydrocarbure_id: number;
  libelle: string;
  is_active?: boolean;
}

// ─── Affectation Pistolet ────────────────────────────────────────
export interface CreancePaiement {
  id: number;
  reference: string;
  montant: number;
  mode_paiement?: string | null;
  date_paiement?: string | null;
  commentaire?: string | null;
}

export interface AffectationPistoletCreance {
  id: number;
  client_id: number;
  affectation_pistolet_id: number;
  date_creance: string;
  total_litre: number;
  montant: number;
  commentaire?: string | null;
  paiements?: CreancePaiement[];
}

export interface AffectationPistolet {
  id: number;
  employee_id: number;
  pistolet_id: number;
  index_ouverture: number;
  index_fermeture?: number | null;
  litre_vendu?: number | null;
  prix_vente_jour?: number | null;
  litre_retouner?: number | null;
  montant_attentu?: number | null;
  montant_recu?: number | null;
  commentaire?: string | null;
  is_active: boolean;
  sum_total_litre?: number;
  sum_montant_paye?: number;
  creances?: AffectationPistoletCreance[];
  created_at: string;
  updated_at: string;
}

export interface CreateAffectationPistoletPayload {
  employee_id: number;
  pistolet_id: number;
  index_ouverture: number;
}

export interface CloseAffectationPistoletPayload {
  is_active: false;
  index_fermeture: number;
  litre_retouner: number;
  montant_recu: number;
  commentaire?: string;
}

// ─── Client ──────────────────────────────────────────────────────
export interface ClientHydrocarbureItem {
  id: number;
  client_id: number;
  hydrocarbure_id: number;
  max_litre?: number | null;
  prix?: number | null;
  is_active: boolean;
  hydrocarbure?: { id: number; libelle: string; prix_achat: string; prix_vente: string };
}

export interface Client {
  id: number;
  name: string;
  telephone: string;
  email?: string | null;
  adresse?: string | null;
  avatar?: string | null;
  avatar_url?: string | null;
  is_active: boolean;
  hydrocarbures?: ClientHydrocarbureItem[];
  created_at: string;
  updated_at: string;
}

export interface CreateClientPayload {
  name: string;
  telephone: string;
  email?: string;
  adresse?: string;
  is_active?: boolean;
  hydrocarbure?: { hydrocarbure_id: number; max_litre?: number; prix?: number }[];
}

// ─── Créance ─────────────────────────────────────────────────────
export interface Creance {
  id: number;
  client_id: number;
  affectation_pistolet_id: number;
  date_creance: string;
  total_litre: number;
  montant: number;
  commentaire?: string | null;
  paiements?: CreancePaiement[];
}

export interface CreateCreancePayload {
  client_id: number;
  affectation_pistolet_id: number;
  date_creance: string;
  total_litre: number;
  commentaire?: string;
}

// ─── RH ──────────────────────────────────────────────────────────
export interface Post {
  id: number;
  libelle: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Employee {
  id: number;
  name: string;
  post_id?: number | null;
  station_id?: number | null;
  telephone: string;
  adresse?: string | null;
  salaire_base?: number | null;
  is_active: boolean;
  avatar?: string | null;
  avatar_url?: string | null;
  post?: Post;
  station?: { id: number; reference: string; libelle: string };
  created_at: string;
  updated_at: string;
}

export interface CreateEmployeePayload {
  name: string;
  post_id?: number;
  station_id?: number;
  telephone: string;
  adresse?: string;
  salaire_base?: number;
  is_active?: boolean;
}

// ─── Comptabilité ────────────────────────────────────────────────
export interface TypeOperation {
  id: number;
  libelle: string;
  description?: string | null;
  nature: boolean;
  nature_libelle?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Caisse {
  id: number;
  station_id: number;
  reference: string;
  libelle: string;
  solde_initial?: number;
  is_active: boolean;
  station?: { id: number; reference: string; libelle: string };
  created_at: string;
  updated_at: string;
}

export interface Operation {
  id: number;
  type_operation_id: number;
  station_id?: number | null;
  caisse_id?: number | null;
  montant: number;
  commentaire?: string | null;
  date_operation: string;
  type_operation?: TypeOperation;
  caisse?: Caisse;
  created_at: string;
  updated_at: string;
}

export interface PaiementCreance {
  id: number;
  reference?: string | null;
  client_id: number;
  creance_id: number;
  montant: number;
  mode_paiement?: string | null;
  date_paiement?: string | null;
  commentaire?: string | null;
  client?: { id: number; name: string; telephone: string };
  creance?: Creance;
  created_at: string;
  updated_at: string;
}

// ─── Comptabilité — Comptes ──────────────────────────────────────
export interface Compte {
  id: number;
  numero_compte: string;
  libelle: string;
  solde_initial?: number | null;
  devise?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// ─── Comptabilité — Versements ───────────────────────────────────
export interface Versement {
  id: number;
  caisse_id: number;
  compte_id: number;
  type: string;
  user_id?: number | null;
  montant: number;
  date_versement: string;
  status: string;
  commentaire?: string | null;
  caisse?: Caisse;
  compte?: Compte;
  created_at: string;
  updated_at: string;
}

// ─── Gestions — Cuves ───────────────────────────────────────────
export interface Cuve {
  id: number;
  station_id: number;
  hydrocarbure_id: number;
  reference: string;
  libelle: string;
  capacite: number;
  is_active: boolean;
  hydrocarbure?: { id: number; libelle: string; prix_achat: string; prix_vente: string };
  station?: { id: number; reference: string; libelle: string };
  created_at: string;
  updated_at: string;
}

// ─── Gestions — Cuve Jaugeages ──────────────────────────────────
export interface CuveJaugeage {
  id: number;
  cuve_id: number;
  date_jauge: string;
  valeur_jauge?: number | null;
  volume_reel: number;
  volume_theorique: number;
  ecart: number;
  commentaire?: string | null;
  cuve?: Cuve;
  created_at: string;
  updated_at: string;
}

// ─── Transport — Citernes ────────────────────────────────────────
export interface Citerne {
  id: number;
  immatriculation: string;
  type_citerne: string;
  marque?: string | null;
  modele?: string | null;
  statut: string;
  etat: string;
  annee_fabrication?: number | null;
  capacite_nominale_litres: number;
  capacite_utile_litres?: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// ─── Transport — Citerne Compartiments ──────────────────────────
export interface CiterneCompartiment {
  id: number;
  citerne_id: number;
  hydrocarbure_id: number;
  numero_compartiment: number;
  capacite_litres: number;
  hydrocarbure?: { id: number; libelle: string };
  citerne?: { id: number; immatriculation: string };
  created_at: string;
  updated_at: string;
}

// ─── Transport — Citerne Documents ──────────────────────────────
export interface CiterneDocument {
  id: number;
  citerne_id: number;
  type_document: string;
  numero_document: string;
  date_emission?: string | null;
  date_expiration?: string | null;
  fichier_scan?: string | null;
  created_at: string;
  updated_at: string;
}

// ─── Transport — Maintenances Citerne ───────────────────────────
export interface MaintenanceCiterne {
  id: number;
  citerne_id: number;
  type_maintenance: string;
  nature: string;
  description?: string | null;
  date_prevue?: string | null;
  date_fin?: string | null;
  cout?: number | null;
  prestataire?: string | null;
  facture_scan?: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

// ─── Transport — Affectation Citernes ───────────────────────────
export interface AffectationCiterne {
  id: number;
  station_id?: number;
  employee_id: number;
  citerne_id: number;
  date_affectation: string;
  ville_depart?: string | null;
  ville_destination?: string | null;
  date_retour_prevu?: string | null;
  date_retour_reel?: string | null;
  status: string;
  employee?: { id: number; name: string; telephone: string };
  citerne?: { id: number; immatriculation: string };
  created_at: string;
  updated_at: string;
}

// ─── Transport — Affectation Citerne Depenses ───────────────────
export interface AffectationCiterneDepense {
  id: number;
  affectation_citerne_id: number;
  libelle: string;
  description?: string | null;
  montant: number;
  date_depense: string;
  facture?: string | null;
  created_at: string;
  updated_at: string;
}

// ─── Transport — Approvisions ────────────────────────────────────
export interface Approvision {
  id: number;
  reference: string;
  station_id: number;
  affectation_citerne_id: number;
  date_approvision: string;
  total_litre_theorique: number;
  total_litre_reel: number;
  ecart: number;
  station?: { id: number; reference: string; libelle: string };
  affectation_citerne?: AffectationCiterne;
  created_at: string;
  updated_at: string;
}

// ─── Transport — Appro Compartiment Jauges ──────────────────────
export interface ApproCompartimentJauge {
  id: number;
  approvision_id: number;
  hydrocarbure_id: number;
  num_compartiment: number;
  valeur_jauge?: number | null;
  volume_reel: number;
  volume_theorique: number;
  ecart: number;
  hydrocarbure?: { id: number; libelle: string };
  created_at: string;
  updated_at: string;
}
