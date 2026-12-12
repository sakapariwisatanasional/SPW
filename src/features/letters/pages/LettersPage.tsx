import React, { useCallback, useEffect, useState } from 'react';
import { FileText, Plus, RefreshCw } from 'lucide-react';
import {
  letterApi,
  type LetterRecord,
  type LetterMasterData,
  type CreateLetterDraftInput,
} from '../../../services/api/letter.api';
import { useAuthStore } from '../../../stores/authStore';

const emptyMaster: LetterMasterData = {
  letterTypes: [],
  sifat: [],
  classifications: [],
  signatories: [],
  attachments: [],
};

const today = () => new Date().toISOString().slice(0, 10);

export const LettersPage: React.FC = () => {
  const { hasPermission } = useAuthStore();
  const [items, setItems] = useState<LetterRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [masterLoading, setMasterLoading] = useState(false);
  const [error, setError] = useState('');
  const [masterError, setMasterError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [master, setMaster] = useState<LetterMasterData>(emptyMaster);
  const [form, setForm] = useState<CreateLetterDraftInput>({
    letter_type: '',
    sifat: '',
    subject: '',
    recipient: '',
    letter_date: today(),
    classification: '',
    attachment: '',
    body: '',
  });

  const canManage = hasPermission('LETTER_MANAGE');

  const loadLetters = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await letterApi.list();
      setItems(Array.isArray(response.data) ? response.data : []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar surat.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMaster = useCallback(async () => {
    setMasterLoading(true);
    setMasterError('');
    try {
      const response = await letterApi.master();
      const data = response?.data as Partial<LetterMasterData> | undefined;

      if (!data || !Array.isArray(data.letterTypes) ||
          !Array.isArray(data.sifat) ||
          !Array.isArray(data.classifications) ||
          !Array.isArray(data.attachments)) {
        throw new Error('Format respons letter.master tidak sesuai. Periksa respons GAS.');
      }

      const nextMaster: LetterMasterData = {
        letterTypes: data.letterTypes,
        sifat: data.sifat,
        classifications: data.classifications,
        signatories: Array.isArray(data.signatories) ? data.signatories : [],
        attachments: data.attachments,
      };

      setMaster(nextMaster);
      setForm(current => ({
        ...current,
        letter_type: nextMaster.letterTypes.some(x => x.value === current.letter_type)
          ? current.letter_type : (nextMaster.letterTypes[0]?.value ?? ''),
        sifat: nextMaster.sifat.some(x => x.value === current.sifat)
          ? current.sifat : (nextMaster.sifat[0]?.value ?? ''),
        classification: nextMaster.classifications.some(x => x.value === current.classification)
          ? current.classification : (nextMaster.classifications[0]?.value ?? ''),
        attachment: nextMaster.attachments.some(x => x.value === current.attachment)
          ? current.attachment : (nextMaster.attachments[0]?.value ?? ''),
      }));
    } catch (err: unknown) {
      setMasterError(err instanceof Error ? err.message : 'Gagal memuat master E-Surat.');
    } finally {
      setMasterLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLetters();
    void loadMaster();
  }, [loadLetters, loadMaster]);

  const updateForm = <K extends keyof CreateLetterDraftInput>(
    key: K,
    value: CreateLetterDraftInput[K],
  ) => setForm(current => ({ ...current, [key]: value }));

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    try {
      await letterApi.createDraft(form);
      setShowForm(false);
      setForm(current => ({ ...current, subject: '', recipient: '', body: '' }));
      await loadLetters();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan draft surat.');
    }
  };

  const selectClass = 'mt-1 w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-800 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100';
  const inputClass = 'mt-1 w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-800 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100';

  return (
    <div className="space-y-6 p-5 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-700">SPWN · Administrasi Nasional</p>
          <h1 className="text-2xl font-bold text-slate-900">E-Surat Nasional</h1>
          <p className="mt-1 text-sm text-slate-500">Pengelolaan surat masuk, surat keluar, dan verifikasi dokumen.</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => { void loadLetters(); void loadMaster(); }} className="rounded-lg border px-3 py-2 text-sm">
            <RefreshCw className="mr-1 inline h-4 w-4" /> Muat ulang
          </button>
          {canManage && (
            <button type="button" onClick={() => setShowForm(value => !value)} className="rounded-lg bg-blue-700 px-3 py-2 text-sm text-white">
              <Plus className="mr-1 inline h-4 w-4" /> Buat draft
            </button>
          )}
        </div>
      </div>

      {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {masterError && (
        <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          Master pilihan belum dapat dimuat: {masterError}
          <button type="button" onClick={() => void loadMaster()} className="ml-2 font-semibold underline">Coba lagi</button>
        </div>
      )}

      {showForm && (
        <form onSubmit={submit} className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 md:grid-cols-2">
          <div className="flex items-center gap-2 md:col-span-2">
            <FileText className="h-6 w-6 text-blue-700" />
            <h2 className="font-semibold text-slate-900">Buat draft surat keluar</h2>
            {masterLoading && <span className="text-xs text-slate-500">Memuat pilihan...</span>}
          </div>

          <label className="text-sm text-slate-700">
            Jenis surat
            <select required disabled={masterLoading || master.letterTypes.length === 0} className={selectClass}
              value={form.letter_type} onChange={event => updateForm('letter_type', event.target.value)}>
              <option value="">Pilih jenis surat</option>
              {master.letterTypes.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>

          <label className="text-sm text-slate-700">
            Sifat surat
            <select required disabled={masterLoading || master.sifat.length === 0} className={selectClass}
              value={form.sifat} onChange={event => updateForm('sifat', event.target.value)}>
              <option value="">Pilih sifat surat</option>
              {master.sifat.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>

          <label className="text-sm text-slate-700 md:col-span-2">
            Klasifikasi arsip
            <select required disabled={masterLoading || master.classifications.length === 0} className={selectClass}
              value={form.classification} onChange={event => updateForm('classification', event.target.value)}>
              <option value="">Pilih klasifikasi arsip</option>
              {master.classifications.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>

          <label className="text-sm text-slate-700 md:col-span-2">
            Perihal
            <input required className={inputClass} placeholder="Perihal surat" value={form.subject}
              onChange={event => updateForm('subject', event.target.value)} />
          </label>

          <label className="text-sm text-slate-700 md:col-span-2">
            Tujuan / penerima
            <textarea required rows={3} className={inputClass} placeholder="Yth. ..."
              value={form.recipient} onChange={event => updateForm('recipient', event.target.value)} />
          </label>

          <label className="text-sm text-slate-700">
            Tanggal surat
            <input type="date" required className={inputClass} value={form.letter_date}
              onChange={event => updateForm('letter_date', event.target.value)} />
          </label>

          <label className="text-sm text-slate-700">
            Lampiran
            <select required disabled={masterLoading || master.attachments.length === 0} className={selectClass}
              value={form.attachment} onChange={event => updateForm('attachment', event.target.value)}>
              <option value="">Pilih lampiran</option>
              {master.attachments.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>

          <label className="text-sm text-slate-700 md:col-span-2">
            Isi surat
            <textarea rows={7} className={inputClass} placeholder="Tuliskan isi surat..."
              value={form.body} onChange={event => updateForm('body', event.target.value)} />
          </label>

          <div className="flex justify-end gap-2 md:col-span-2">
            <button type="button" onClick={() => setShowForm(false)} className="rounded-lg border px-4 py-2">Batal</button>
            <button type="submit" disabled={masterLoading || !master.letterTypes.length || !master.sifat.length || !master.classifications.length || !master.attachments.length}
              className="rounded-lg bg-blue-700 px-4 py-2 text-white disabled:cursor-not-allowed disabled:opacity-50">Simpan draft</button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center gap-2 border-b p-4">
          <FileText className="h-5 w-5 text-blue-700" />
          <h2 className="font-semibold">Agenda surat keluar</h2>
        </div>
        {loading ? <p className="p-5 text-sm text-slate-500">Memuat data...</p>
          : items.length === 0 ? <p className="p-8 text-center text-sm text-slate-500">Belum ada draft surat.</p>
          : <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left"><tr><th className="p-3">Perihal</th><th className="p-3">Jenis</th><th className="p-3">Tanggal</th><th className="p-3">Status</th></tr></thead>
                <tbody>{items.map(item => (
                  <tr key={item.id} className="border-t">
                    <td className="p-3">{item.subject}</td><td className="p-3">{item.letter_type}</td>
                    <td className="p-3">{item.letter_date}</td><td className="p-3">{item.status}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>}
      </div>
    </div>
  );
};
