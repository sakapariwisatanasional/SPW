import React from 'react';
import QRCode from 'qrcode';
import { Archive, FilePlus2, FileText, Loader2, RefreshCw, Send, ShieldCheck, XCircle } from 'lucide-react';
import { letterApi, type LetterRecord } from '../../../services/api/letter.api';

export const LettersPage: React.FC = () => {
  const [items, setItems] = React.useState<LetterRecord[]>([]);
  const [master, setMaster] = React.useState<{ types: { value: string; label: string }[]; natures: string[]; classifications: { value: string; label: string }[]; signers: { name: string; title: string }[] } | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState('');
  const [notice, setNotice] = React.useState('');
  const [qrData, setQrData] = React.useState<{ url: string; image: string; number: string } | null>(null);
  const [form, setForm] = React.useState({
    letter_type: 'UND', letter_nature: 'Biasa', classification_code: 'ORG.01',
    subject: '', recipient: '', letter_date: new Date().toISOString().slice(0, 10),
    attachment: 'Tidak ada', body_text: '', signer_name: 'Rohadi Wijaya',
    signer_title: 'Pj. Sekretaris SAKA Pariwisata Nasional',
  });

  const load = React.useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [masterResponse, response] = await Promise.all([letterApi.master(), letterApi.list()]);
      setMaster(masterResponse.data);
      setItems(Array.isArray(response.data) ? response.data : []);
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal memuat data surat dari GAS.'); }
    finally { setLoading(false); }
  }, []);
  React.useEffect(() => { void load(); }, [load]);

  const update = (key: keyof typeof form, value: string) => setForm(prev => ({ ...prev, [key]: value }));
  const createDraft = async (event: React.FormEvent) => {
    event.preventDefault(); setSaving(true); setError(''); setNotice(''); setQrData(null);
    try {
      await letterApi.createDraft(form);
      setNotice('Draft surat berhasil disimpan di database SPWN melalui GAS.');
      setForm(prev => ({ ...prev, subject: '', recipient: '', body_text: '' }));
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal menyimpan draft.'); }
    finally { setSaving(false); }
  };
  const publish = async (id: string) => {
    if (!window.confirm('Terbitkan surat ini? Nomor surat dan token verifikasi akan dibuat oleh GAS.')) return;
    setSaving(true); setError('');
    try {
      const response = await letterApi.publish(id);
      const letter = response.data;
      if (letter?.verification_url) {
        const absoluteUrl = new URL(letter.verification_url, window.location.origin).toString();
        const image = await QRCode.toDataURL(absoluteUrl, { width: 240, margin: 1, errorCorrectionLevel: 'H' });
        setQrData({ url: absoluteUrl, image, number: letter.letter_number || '' });
      }
      setNotice('Surat berhasil diterbitkan. Nomor dan token verifikasi dibuat oleh GAS.');
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal menerbitkan surat.'); }
    finally { setSaving(false); }
  };
  const cancel = async (id: string) => {
    const reason = window.prompt('Alasan pembatalan surat:');
    if (!reason?.trim()) return;
    setSaving(true); setError('');
    try { await letterApi.cancel(id, reason.trim()); setNotice('Surat dibatalkan. Token verifikasi tetap tercatat dengan status tidak berlaku.'); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Gagal membatalkan surat.'); }
    finally { setSaving(false); }
  };

  const stats = { total: items.length, drafts: items.filter(x => x.status === 'DRAFT').length, issued: items.filter(x => x.status === 'ISSUED').length, cancelled: items.filter(x => x.status === 'CANCELLED').length };
  return <div className="mx-auto max-w-7xl space-y-6 pb-12">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><div className="text-xs font-bold uppercase tracking-[.18em] text-blue-700">Administrasi Nasional • SPWN</div><h1 className="mt-1 text-2xl font-black text-slate-900">E-Surat SPWN</h1><p className="mt-1 text-sm text-slate-500">Registrasi, penerbitan, dan verifikasi surat resmi SAKA Pariwisata Nasional.</p></div><button onClick={() => void load()} className="inline-flex items-center gap-2 rounded-xl border bg-white px-4 py-2 text-sm font-semibold text-slate-700"><RefreshCw size={16}/> Muat ulang</button></div>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[{label:'Total surat',value:stats.total,icon:Archive},{label:'Draft',value:stats.drafts,icon:FileText},{label:'Diterbitkan',value:stats.issued,icon:Send},{label:'Dibatalkan',value:stats.cancelled,icon:XCircle}].map(s => <div key={s.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><s.icon className="text-blue-700" size={20}/><div className="mt-3 text-2xl font-black text-slate-900">{s.value}</div><div className="text-xs text-slate-500">{s.label}</div></div>)}</div>
    {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</div>}{notice && <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</div>}
    {qrData && <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-emerald-200 bg-white p-4"><img src={qrData.image} alt="QR verifikasi surat" className="h-32 w-32"/><div className="min-w-0 flex-1"><div className="font-bold text-slate-900">QR verifikasi diterbitkan</div><div className="mt-1 text-sm text-slate-600">{qrData.number}</div><a className="mt-2 block break-all text-xs text-blue-700 underline" href={qrData.url} target="_blank" rel="noreferrer">{qrData.url}</a></div></div>}
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <form onSubmit={createDraft} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center gap-2"><FilePlus2 className="text-blue-700"/><h2 className="font-bold text-slate-900">Buat draft surat keluar</h2></div>
        <div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-semibold text-slate-600">Jenis surat<select value={form.letter_type} onChange={e=>update('letter_type',e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-sm">{(master?.types || []).map(x=><option key={x.value} value={x.value}>{x.value} – {x.label}</option>)}</select></label><label className="text-xs font-semibold text-slate-600">Sifat surat<select value={form.letter_nature} onChange={e=>update('letter_nature',e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-sm">{(master?.natures || []).map(x=><option key={x}>{x}</option>)}</select></label></div>
        <label className="block text-xs font-semibold text-slate-600">Klasifikasi arsip<select value={form.classification_code} onChange={e=>update('classification_code',e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-sm">{(master?.classifications || []).map(x=><option key={x.value} value={x.value}>{x.label}</option>)}</select></label>
        <label className="block text-xs font-semibold text-slate-600">Perihal<input required value={form.subject} onChange={e=>update('subject',e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-sm" placeholder="Perihal surat"/></label>
        <label className="block text-xs font-semibold text-slate-600">Tujuan / penerima<textarea required rows={2} value={form.recipient} onChange={e=>update('recipient',e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-sm" placeholder="Yth. ..."/></label>
        <div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-semibold text-slate-600">Tanggal surat<input type="date" required value={form.letter_date} onChange={e=>update('letter_date',e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-sm"/></label><label className="text-xs font-semibold text-slate-600">Lampiran<select value={form.attachment} onChange={e=>update('attachment',e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-sm"><option>Tidak ada</option><option>Ada</option></select></label></div>
        <label className="block text-xs font-semibold text-slate-600">Isi surat<textarea rows={8} value={form.body_text} onChange={e=>update('body_text',e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm leading-6" placeholder="Tuliskan isi surat..."/></label>
        <div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-semibold text-slate-600">Nama penandatangan<input required value={form.signer_name} onChange={e=>update('signer_name',e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-sm"/></label><label className="text-xs font-semibold text-slate-600">Jabatan<select value={form.signer_title} onChange={e=>{ const selected = master?.signers.find(x=>x.title===e.target.value); setForm(prev=>({...prev, signer_title:e.target.value, signer_name:selected?.name || prev.signer_name})); }} className="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-sm">{(master?.signers || []).map(x=><option key={x.title} value={x.title}>{x.title}</option>)}</select></label></div>
        <div className="rounded-xl bg-blue-50 p-3 text-xs leading-5 text-blue-800">Nomor surat dan token QR belum dibuat pada tahap draft. Keduanya ditetapkan oleh GAS saat surat diterbitkan.</div>
        <button disabled={saving} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-3 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-50">{saving?<Loader2 className="animate-spin" size={16}/>:<FilePlus2 size={16}/>} Simpan draft melalui GAS</button>
      </form>
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><h2 className="font-bold text-slate-900">Agenda surat keluar</h2><span className="text-xs text-slate-500">Data dari GAS</span></div>
        {loading?<div className="flex items-center gap-2 py-8 text-sm text-slate-500"><Loader2 className="animate-spin" size={16}/> Memuat arsip surat...</div>:items.length===0?<div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">Belum ada surat yang tercatat.</div>:<div className="space-y-3">{items.map(item=><article key={item.id} className="rounded-xl border border-slate-200 p-3"><div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0"><div className="text-xs font-bold text-blue-700">{item.letter_number || 'NOMOR BELUM DITERBITKAN'}</div><h3 className="mt-1 font-semibold text-slate-900">{item.subject}</h3><p className="mt-1 text-xs text-slate-500">{item.recipient} • {item.letter_date}</p></div><span className={`rounded-full px-2 py-1 text-[10px] font-bold ${item.status==='ISSUED'?'bg-emerald-100 text-emerald-800':item.status==='CANCELLED'?'bg-rose-100 text-rose-800':'bg-amber-100 text-amber-800'}`}>{item.status}</span></div><div className="mt-3 flex flex-wrap gap-2">{item.status==='DRAFT'&&<button disabled={saving} onClick={()=>void publish(item.id)} className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">Terbitkan & buat QR</button>}{item.status==='ISSUED'&&<button disabled={saving} onClick={()=>void cancel(item.id)} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700 disabled:opacity-50">Batalkan surat</button>}{item.verification_url&&<a href={item.verification_url} target="_blank" rel="noreferrer" className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700">Lihat verifikasi</a>}</div></article>)}</div>}
      </section>
    </div>
  </div>;
};
