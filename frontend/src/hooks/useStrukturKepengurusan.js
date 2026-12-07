import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getErrorMessage } from '../services/api';
import {
  getPublicKepengurusan,
  getPublicPeriode,
  getPublicUnits,
} from '../services/kepengurusanService';
import { susunStruktur } from '../utils/strukturKepengurusan';

// Data bersama halaman Kepengurusan & Detail Unit (FR-PUB-04, Anggota 2).
// Periode dipilih lewat ?periode=id; tanpa parameter = periode aktif / terbaru.

export default function useStrukturKepengurusan() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [units, setUnits] = useState([]);
  const [periodeList, setPeriodeList] = useState([]);
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const periodeAktif = periodeList.find((p) => p.aktif) || periodeList[0] || null;
  const periodeId = Number(searchParams.get('periode')) || periodeAktif?.id || null;
  const periode = periodeList.find((p) => p.id === periodeId) || null;

  useEffect(() => {
    Promise.all([getPublicUnits(), getPublicPeriode()])
      .then(([unitData, periodeData]) => {
        setUnits(unitData);
        setPeriodeList(periodeData);
        if (periodeData.length === 0) setLoading(false);
      })
      .catch((err) => {
        setError(getErrorMessage(err, 'Gagal memuat data kepengurusan.'));
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (!periodeId) return undefined;
    let cancelled = false;
    setLoading(true);
    getPublicKepengurusan(periodeId)
      .then((data) => {
        if (!cancelled) setList(data);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, 'Gagal memuat data kepengurusan.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [periodeId]);

  const struktur = useMemo(() => {
    const { roots, tanpaUnit } = susunStruktur(units, list);
    const nodeById = new Map();
    const walk = (nodes, parent) =>
      nodes.forEach((n) => {
        n.parent = parent;
        nodeById.set(n.id, n);
        walk(n.children, n);
      });
    walk(roots, null);
    return { roots, tanpaUnit, nodeById };
  }, [units, list]);

  const pilihPeriode = (p) =>
    setSearchParams(p.id === periodeAktif?.id ? {} : { periode: String(p.id) });

  // Query string periode yang ikut dibawa saat berpindah halaman
  const periodeQuery = periodeId && periodeId !== periodeAktif?.id ? `?periode=${periodeId}` : '';

  return {
    ...struktur,
    list,
    periodeList,
    periodeAktif,
    periodeId,
    periode,
    pilihPeriode,
    periodeQuery,
    loading,
    error,
  };
}
