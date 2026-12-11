import React from 'react';
import { AlertTriangle, CheckCircle2, FileText, Loader2, ShieldCheck, XCircle } from 'lucide-react';
import { letterApi, type LetterRecord } from '../../../services/api/letter.api';

export const LetterVerificationPage: React.FC = () => {
  const token = decodeURIComponent(window.location.pathname.split('/').filter(Boolean).pop() || '');
  const [letter, setLetter] = React.useState<LetterRecord | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');
  React.useEffect(() => {
    let active = true;
    letterApi.verify(token).then(r => { if (active) setLetter(r.data); })
      .catch(e => { if (active) setError(e instanceof Error ? e.message : 'Dokumen tidak ditemukan.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token]);
  const valid = letter?.status === 'ISSUED';
  return <main className="min-h-screen bg-slate-50 px-4 py-10"><div className="mx-auto max-w-2xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl">
    <header className="bg-[#123B65] px-6 py-8 text-center text-white"><ShieldCheck className="mx-auto" size={42}/><h1 className="mt-3 text-xl font-black tracking-wide">VERIFIKASI SURAT SPWN</h1><p className="mt-1 text-xs text-blue-100">GERAKAN PRAMUKA • PIMPINAN SAKA PARIWISATA TINGKAT NASIONAL</p></header>
    <div className="p-6 sm:p-8">{loading?<div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500"><Loader2 className="animate-spin"/> Memeriksa dokumen...</div>:error?<div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-800"><XCircle className="mb-2"/><strong>Dokumen tidak dapat diverifikasi</strong><p className="mt-1 text-sm">{error}</p></div>:letter?<><div className={`flex items-center gap-3 rounded-2xl p-4 ${valid?'bg-emerald-50 text-emerald-800':'bg-rose-50 text-rose-800'}`}>{valid?<CheckCircle2 size={28}/>:<AlertTriangle size={28}/>}<div><div className="font-black">{valid?'DOKUMEN VALID':'DOKUMEN TIDAK BERLAKU'}</div><p className="text-xs">{valid?'Dokumen tercatat sebagai surat yang diterbitkan SPWN.':'Surat ini telah dibatalkan atau tidak berlaku.'}</p></div></div><div className="mt-6 flex items-center gap-2 font-bold text-slate-900"><FileText size={19}/> Informasi dokumen</div><dl className="mt-3 divide-y divide-slate-100">{[['Nomor',letter.letter_number||'-'],['Perihal',letter.subject],['Penerima',letter.recipient],['Jenis',letter.letter_type],['Sifat',letter.letter_nature],['Tanggal',letter.letter_date],['Penandatangan',letter.signer_name],['Jabatan',letter.signer_title],['Status',letter.status]].map(([k,v])=><div key={k} className="grid grid-cols-[120px_1fr] gap-3 py-3 text-sm"><dt className="text-slate-500">{k}</dt><dd className="font-semibold text-slate-800">{v}</dd></div>)}</dl><p className="mt-5 rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-500">Halaman ini memeriksa registrasi dan status penerbitan surat pada database SPWN. Ini bukan validasi tanda tangan elektronik tersertifikasi.</p></>:null}</div>
    <footer className="border-t border-slate-100 px-6 py-4 text-center text-[11px] text-slate-400">SPWN Digital Document Verification</footer>
  </div></main>;
};
