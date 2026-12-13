export interface VolcanoStatusItem {
  ga_code: string;
  ga_nama_gapi: string;
  ga_kab_gapi?: string;
  ga_prov_gapi?: string;
  ga_elev_gapi?: number;
  ga_lat_gapi?: number;
  ga_lon_gapi?: number;
  ga_status: number;
  since?: { date?: string };
}

export interface VolcanoStatusGroupEntry {
  name: string;
  date?: string;
}

export interface VolcanoStatusGroup {
  level: number;
  status?: string;
  jumlah?: number;
  daftar_gunungapi?: VolcanoStatusGroupEntry[];
}

export interface VolcanoStatusDateResponse {
  success?: boolean;
  data?: VolcanoStatusItem[];
  latest?: VolcanoStatusGroup[];
  url?: string;
}

export type VolcanoStatusDatePayload = VolcanoStatusDateResponse | VolcanoStatusItem[];

export interface EarthquakeLatestData {
  id?: string | number;
  judul?: string;
  local_datetime?: string;
  date?: string;
  magnitude?: number | string;
  kedalaman?: number | string;
  latitude?: number | string;
  longitude?: number | string;
  lokasi?: string;
  kota_terdekat?: string;
  intensitas?: string | null;
  berpotensi_tsunami?: boolean;
  deskripsi?: string;
  rekomendasi?: string;
}

export interface EarthquakeLatestResponse {
  success?: boolean;
  data?: EarthquakeLatestData;
}

export interface VenLatestData {
  uuid?: string;
  gunung_api?: {
    code?: string;
    nama?: string;
    status?: number;
    koordinat?: { latitude?: number; longitude?: number };
    elevation?: number;
  };
  laporan_terakhir?: {
    noticenumber?: string;
    tanggal?: string;
    rekomendasi?: string;
  };
}

export interface VenLatestResponse {
  success?: boolean;
  data?: VenLatestData;
}
