import React, { useCallback, useEffect, useState } from 'react';
import { FileText, Plus, RefreshCw, Eye, Printer, Send, X } from 'lucide-react';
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
  const [selectedLetter, setSelectedLetter] = useState<LetterRecord | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState('');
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

  const submitExistingDraft = async (letter: LetterRecord) => {
    if (!letter.id) return;
    const confirmed = window.confirm(
      'Ajukan surat ini kepada Pj. Sekretaris untuk diperiksa? Setelah diajukan, surat masuk antrean persetujuan.'
    );
    if (!confirmed) return;

    setActionLoading(true);
    setActionError('');
    try {
      await letterApi.submit(letter.id);
      setSelectedLetter(null);
      await loadLetters();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Gagal mengajukan surat.');
    } finally {
      setActionLoading(false);
    }
  };

  const printSelectedLetter = () => {
    window.print();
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
                <thead className="bg-slate-50 text-left"><tr><th className="p-3">Perihal</th><th className="p-3">Jenis</th><th className="p-3">Tanggal</th><th className="p-3">Status</th><th className="p-3">Aksi</th></tr></thead>
                <tbody>{items.map(item => (
                  <tr key={item.id} className="border-t">
                    <td className="p-3">{item.subject}</td>
                    <td className="p-3">{item.letter_type}</td>
                    <td className="p-3">{item.letter_date}</td>
                    <td className="p-3">
                      <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-medium">{item.status}</span>
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={() => { setActionError(''); setSelectedLetter(item); }}
                          className="inline-flex items-center gap-1 rounded-md border px-2 py-1.5 text-xs">
                          <Eye className="h-3.5 w-3.5" /> Detail / Preview
                        </button>
                        {canManage && (item.status === 'DRAFT' || item.status === 'REVISION') && (
                          <button type="button" disabled={actionLoading}
                            onClick={() => void submitExistingDraft(item)}
                            className="inline-flex items-center gap-1 rounded-md bg-blue-700 px-2 py-1.5 text-xs text-white disabled:opacity-50">
                            <Send className="h-3.5 w-3.5" /> Ajukan
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}</tbody>
              </table>
            </div>}
      </div>

      {actionError && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {actionError}
        </div>
      )}

      {selectedLetter && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4 md:p-8">
          <section className="my-auto w-full max-w-4xl rounded-xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b p-4">
              <div>
                <h2 className="font-semibold text-slate-900">Detail dan preview surat</h2>
                <p className="text-xs text-slate-500">Data draft dari agenda surat keluar</p>
              </div>
              <button type="button" aria-label="Tutup" onClick={() => setSelectedLetter(null)} className="rounded-md p-2 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div id="letter-print-area" className="max-h-[70vh] overflow-y-auto p-6 md:p-10">
              <div className="mx-auto max-w-3xl text-slate-900">
                <div className="border-b-2 border-slate-900 pb-3 text-center">
                  <h3 className="text-lg font-bold uppercase">SAKA PARIWISATA NASIONAL</h3>
                  <p className="text-sm">Sekretariat SAKA Pariwisata Nasional</p>
                </div>
                <div className="my-5 text-center">
                  <h3 className="font-bold uppercase">DRAFT SURAT</h3>
                  <p className="text-sm">Nomor: Belum diterbitkan</p>
                </div>
                <div className="space-y-2 text-sm">
                  <p><strong>Perihal:</strong> {selectedLetter.subject || '-'}</p>
                  <p><strong>Jenis:</strong> {selectedLetter.letter_type || '-'}</p>
                  <p><strong>Sifat:</strong> {selectedLetter.sifat || '-'}</p>
                  <p><strong>Klasifikasi:</strong> {selectedLetter.classification || '-'}</p>
                  <p><strong>Lampiran:</strong> {selectedLetter.attachment || 'Tidak ada'}</p>
                  <p><strong>Tanggal:</strong> {selectedLetter.letter_date || '-'}</p>
                  <p className="pt-4 whitespace-pre-wrap">{selectedLetter.recipient || '-'}</p>
                  <div className="min-h-40 whitespace-pre-wrap pt-4">{selectedLetter.body || 'Isi surat belum tersedia pada data daftar. Periksa apakah endpoint letter.list mengembalikan field body.'}</div>
                  <div className="pt-8">
                    <p>Hormat kami,</p>
                    <p className="mt-16 font-semibold">{selectedLetter.signatory_name || 'Penandatangan belum ditetapkan'}</p>
                    <p>{selectedLetter.signatory_title || 'Jabatan belum ditetapkan'}</p>
                  </div>
                </div>
                <p className="mt-8 border-t pt-3 text-center text-xs text-slate-500">
                  Pratinjau internal. Dokumen ini belum disahkan dan belum menjadi surat resmi SPWN.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 border-t p-4">
              <button type="button" onClick={printSelectedLetter} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm">
                <Printer className="h-4 w-4" /> Cetak preview
              </button>
              {canManage && (selectedLetter.status === 'DRAFT' || selectedLetter.status === 'REVISION') && (
                <button type="button" disabled={actionLoading} onClick={() => void submitExistingDraft(selectedLetter)}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-3 py-2 text-sm text-white disabled:opacity-50">
                  <Send className="h-4 w-4" /> Ajukan persetujuan
                </button>
              )}
              <button type="button" onClick={() => setSelectedLetter(null)} className="rounded-lg border px-3 py-2 text-sm">Tutup</button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
