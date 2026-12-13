import React, { useEffect, useState } from 'react';
import { ShieldCheck, ShieldAlert } from 'lucide-react';
import { letterApi, type LetterVerificationResult } from '../../../services/api/letter.api';

export const LetterVerificationPage: React.FC = () => {
  const [data, setData] = useState<LetterVerificationResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const pathToken = window.location.pathname.match(/^\\/verifikasi-surat\\/([^/]+)\\/?$/i)?.[1];
    const token = decodeURIComponent(pathToken || new URLSearchParams(window.location.search).get('token') || '');
    if (!token) {
      setError('Token verifikasi tidak tersedia.');
      setLoading(false);
      return;
    }
    let active = true;
    letterApi.verify(token)
      .then(response => {
        if (active) setData(response.data as LetterVerificationResult);
      })
      .catch(reason => {
        if (active) setError(reason instanceof Error ? reason.message : 'Verifikasi gagal.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const published = data?.status === 'PUBLISHED' && data.valid === true;
  const rows: Array<[string, string]> = [
    ['Nomor surat', data?.nomor || 'Belum diterbitkan'],
    ['Perihal', data?.perihal || '-'],
    ['Jenis', data?.jenis || '-'],
    ['Sifat', data?.sifat || '-'],
    ['Tanggal surat', data?.tanggal || '-'],
    ['Penerbit', data?.penerbit || 'SAKA PARIWISATA NASIONAL'],
    ['Nama penandatangan', data?.penandatangan || (published ? '-' : 'Belum ditampilkan')],
    ['Jabatan', data?.jabatan || (published ? '-' : 'Belum ditampilkan')],
    ['Tanggal penerbitan', data?.diterbitkan_pada || '-'],
  ];

  return (
    <main className="min-h-screen bg-[#F5F7FA] px-4 py-10">
      <section className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 shadow-xl sm:p-9">
        <div className="text-center">
          {published
            ? <ShieldCheck className="mx-auto h-12 w-12 text-emerald-600" />
            : <ShieldAlert className="mx-auto h-12 w-12 text-amber-600" />}
          <p className="mt-3 text-xs font-bold tracking-[.2em] text-blue-700">SAKA PARIWISATA NASIONAL</p>
          <h1 className="mt-2 text-2xl font-black text-slate-900">Verifikasi Surat Digital</h1>
          <p className="mt-2 text-sm text-slate-500">Pemeriksaan status dokumen pada database resmi SPWN.</p>
        </div>

        <div className="my-6 rounded-2xl bg-slate-50 p-4 text-center">
          {loading ? <p className="text-slate-600">Memeriksa dokumen...</p>
            : error ? <p className="text-red-700">{error}</p>
            : <>
                <span className={`inline-flex rounded-full px-4 py-2 text-sm font-bold ${published ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                  {published ? 'DOKUMEN VALID' : (data?.status || 'TIDAK DITEMUKAN')}
                </span>
                <p className="mt-3 text-sm text-slate-600">{data?.message || 'Status dokumen tidak tersedia.'}</p>
              </>}
        </div>

        {!loading && !error && data && (
          <dl className="divide-y divide-slate-100">
            {rows.map(([label, value]) => (
              <div key={label} className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-[180px_1fr]">
                <dt className="text-sm text-slate-500">{label}</dt>
                <dd className="text-sm font-semibold text-slate-800">{value}</dd>
              </div>
            ))}
          </dl>
        )}

        <p className="mt-6 border-t border-slate-100 pt-4 text-center text-xs text-slate-400">
          Hasil verifikasi berdasarkan data yang tercatat pada sistem E-Surat SPWN. QR bukan tanda tangan elektronik tersertifikasi.
        </p>
      </section>
    </main>
  );
};
