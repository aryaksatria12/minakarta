import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  createEtalaseItem,
  createHarvestLog,
  deleteEtalaseItem,
  fetchAllMarketplaceData,
  registerPokdakanAccount,
  restoreCurrentSession,
  signInWithEmail,
  signOutAccount,
  togglePokdakanVerification,
  updateEtalaseStatusOrItem,
  updatePokdakanProfile,
} from '../lib/dataService';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabaseClient';
import type {
  EtalaseProduksi,
  LogRealisasiPanen,
  Pokdakan,
  SertifikasiEnum,
  TipePelakuEnum,
  UserSession,
} from '../types/database';

interface MinaKartaContextValue {
  pokdakanList: Pokdakan[];
  etalaseList: EtalaseProduksi[];
  logsList: LogRealisasiPanen[];
  session: UserSession | null;
  activePokdakan: Pokdakan | null;
  loading: boolean;
  error: string | null;
  refreshData: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerAccount: (params: {
    email: string;
    password: string;
    tipe_pelaku?: TipePelakuEnum;
    nama_kelompok: string;
    nama_ketua: string;
    no_wa: string;
    kecamatan: string;
    desa: string;
    alamat_lengkap?: string | null;
    tanggal_terdata?: string | null;
    jenis_kolam: string;
    sertifikasi?: SertifikasiEnum;
    nomor_sertifikat?: string | null;
    latitude?: number | null;
    longitude?: number | null;
  }) => Promise<void>;
  logout: () => void;
  addEtalase: (payload: Omit<EtalaseProduksi, 'id' | 'updated_at'>) => Promise<EtalaseProduksi>;
  updateEtalase: (
    id: string,
    patch: Partial<Omit<EtalaseProduksi, 'id' | 'pokdakan_id'>>
  ) => Promise<EtalaseProduksi>;
  removeEtalase: (id: string) => Promise<void>;
  addHarvestLog: (payload: Omit<LogRealisasiPanen, 'id' | 'created_at'>) => Promise<LogRealisasiPanen>;
  setPokdakanVerification: (pokdakanId: string, verified: boolean) => Promise<void>;
  savePokdakanProfile: (
    pokdakanId: string,
    patch: Partial<
      Pick<
        Pokdakan,
        | 'tipe_pelaku'
        | 'nama_kelompok'
        | 'nama_ketua'
        | 'no_wa'
        | 'kecamatan'
        | 'desa'
        | 'alamat_lengkap'
        | 'tanggal_terdata'
        | 'jenis_kolam'
        | 'sertifikasi'
        | 'nomor_sertifikat'
        | 'latitude'
        | 'longitude'
      >
    >
  ) => Promise<void>;
}

const MinaKartaContext = createContext<MinaKartaContextValue | null>(null);

export function MinaKartaProvider({ children }: { children: React.ReactNode }) {
  const [pokdakanList, setPokdakanList] = useState<Pokdakan[]>([]);
  const [etalaseList, setEtalaseList] = useState<EtalaseProduksi[]>([]);
  const [logsList, setLogsList] = useState<LogRealisasiPanen[]>([]);
  const [session, setSession] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMarketplaceData = useCallback(async (silent = false) => {
    if (!silent) {
      setLoading(true);
      setError(null);
    }
    try {
      const data = await fetchAllMarketplaceData();
      setPokdakanList(data.pokdakan);
      setEtalaseList(data.etalase);
      setLogsList(data.logs);
      setError(null);
    } catch (err) {
      setPokdakanList([]);
      setEtalaseList([]);
      setLogsList([]);
      setError(err instanceof Error ? err.message : 'Gagal memuat data MinaKarta.');
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, []);

  const refreshData = useCallback(async () => {
    await loadMarketplaceData(false);
  }, [loadMarketplaceData]);

  useEffect(() => {
    void loadMarketplaceData(false);

    void restoreCurrentSession().then((res) => {
      if (res.session) {
        setSession(res.session);
      }
    });

    const supabase = getSupabaseClient();
    if (!supabase || !isSupabaseConfigured) {
      return;
    }

    const channel = supabase
      .channel('minakarta-live-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'pokdakan' },
        () => {
          void loadMarketplaceData(true);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'etalase_produksi' },
        () => {
          void loadMarketplaceData(true);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'log_realisasi_panen' },
        () => {
          void loadMarketplaceData(true);
        }
      )
      .subscribe();

    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setSession(null);
      } else if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        void restoreCurrentSession().then((res) => {
          setSession(res.session);
        });
      }
    });

    return () => {
      void supabase.removeChannel(channel);
      authListener.subscription.unsubscribe();
    };
  }, [loadMarketplaceData]);

  const activePokdakan = useMemo(() => {
    if (!session?.pokdakanId) return null;
    return pokdakanList.find((p) => p.id === session.pokdakanId) ?? null;
  }, [pokdakanList, session]);

  const loginWithEmail = useCallback(async (email: string, password: string) => {
    const res = await signInWithEmail(email, password);
    setSession(res.session);
    if (res.pokdakan) {
      setPokdakanList((prev) =>
        prev.some((p) => p.id === res.pokdakan!.id) ? prev : [res.pokdakan!, ...prev]
      );
    }
  }, []);

  const registerAccount = useCallback(
    async (params: {
      email: string;
      password: string;
      tipe_pelaku?: TipePelakuEnum;
      nama_kelompok: string;
      nama_ketua: string;
      no_wa: string;
      kecamatan: string;
      desa: string;
      alamat_lengkap?: string | null;
      tanggal_terdata?: string | null;
      jenis_kolam: string;
      sertifikasi?: SertifikasiEnum;
      nomor_sertifikat?: string | null;
      latitude?: number | null;
      longitude?: number | null;
    }) => {
      const res = await registerPokdakanAccount(params);
      setPokdakanList((prev) => [res.pokdakan, ...prev]);
      setSession(res.session);
    },
    []
  );

  const logout = useCallback(() => {
    void signOutAccount();
    setSession(null);
  }, []);

  const addEtalase = useCallback(
    async (payload: Omit<EtalaseProduksi, 'id' | 'updated_at'>) => {
      const created = await createEtalaseItem(payload);
      setEtalaseList((prev) => [created, ...prev]);
      return created;
    },
    []
  );

  const updateEtalase = useCallback(
    async (id: string, patch: Partial<Omit<EtalaseProduksi, 'id' | 'pokdakan_id'>>) => {
      const updated = await updateEtalaseStatusOrItem(id, patch);
      setEtalaseList((prev) => prev.map((row) => (row.id === id ? updated : row)));
      return updated;
    },
    []
  );

  const removeEtalase = useCallback(async (id: string) => {
    await deleteEtalaseItem(id);
    setEtalaseList((prev) => prev.filter((row) => row.id !== id));
  }, []);

  const addHarvestLog = useCallback(
    async (payload: Omit<LogRealisasiPanen, 'id' | 'created_at'>) => {
      const created = await createHarvestLog(payload);
      setLogsList((prev) => [created, ...prev]);
      return created;
    },
    []
  );

  const setPokdakanVerification = useCallback(async (pokdakanId: string, verified: boolean) => {
    const updated = await togglePokdakanVerification(pokdakanId, verified);
    setPokdakanList((prev) => prev.map((p) => (p.id === pokdakanId ? updated : p)));
  }, []);

  const savePokdakanProfile = useCallback(
    async (
      pokdakanId: string,
      patch: Partial<
        Pick<
          Pokdakan,
          | 'tipe_pelaku'
          | 'nama_kelompok'
          | 'nama_ketua'
          | 'no_wa'
          | 'kecamatan'
          | 'desa'
          | 'alamat_lengkap'
          | 'tanggal_terdata'
          | 'jenis_kolam'
          | 'sertifikasi'
          | 'nomor_sertifikat'
          | 'latitude'
          | 'longitude'
        >
      >
    ) => {
      const updated = await updatePokdakanProfile(pokdakanId, patch);
      setPokdakanList((prev) => prev.map((p) => (p.id === pokdakanId ? updated : p)));
    },
    []
  );

  const value = useMemo<MinaKartaContextValue>(
    () => ({
      pokdakanList,
      etalaseList,
      logsList,
      session,
      activePokdakan,
      loading,
      error,
      refreshData,
      loginWithEmail,
      registerAccount,
      logout,
      addEtalase,
      updateEtalase,
      removeEtalase,
      addHarvestLog,
      setPokdakanVerification,
      savePokdakanProfile,
    }),
    [
      pokdakanList,
      etalaseList,
      logsList,
      session,
      activePokdakan,
      loading,
      error,
      refreshData,
      loginWithEmail,
      registerAccount,
      logout,
      addEtalase,
      updateEtalase,
      removeEtalase,
      addHarvestLog,
      setPokdakanVerification,
      savePokdakanProfile,
    ]
  );

  return <MinaKartaContext.Provider value={value}>{children}</MinaKartaContext.Provider>;
}

export function useMinaKarta(): MinaKartaContextValue {
  const ctx = useContext(MinaKartaContext);
  if (!ctx) {
    throw new Error('useMinaKarta must be used inside MinaKartaProvider');
  }
  return ctx;
}
