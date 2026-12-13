import React, { useCallback, useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { FileText, Plus, RefreshCw, Eye, Printer, Send, X, ClipboardCheck, CheckCircle2, RotateCcw, Ban } from 'lucide-react';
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
  const { hasPermission, currentUser } = useAuthStore();
  const [items, setItems] = useState<LetterRecord[]>([]);
  const [pendingItems, setPendingItems] = useState<LetterRecord[]>([]);
  const [activeTab, setActiveTab] = useState<'agenda' | 'approval'>('agenda');
  const [pendingLoading, setPendingLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [masterLoading, setMasterLoading] = useState(false);
  const [error, setError] = useState('');
  const [masterError, setMasterError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selectedLetter, setSelectedLetter] = useState<LetterRecord | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState('');
  const [decisionNote, setDecisionNote] = useState('');
  const [publishSignatoryName, setPublishSignatoryName] = useState('');
  const [publishSignatoryTitle, setPublishSignatoryTitle] = useState('');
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

  const isSuperAdmin = String(currentUser?.role || '').toUpperCase() === 'SUPER_ADMIN';
  const canManage = isSuperAdmin || hasPermission('LETTER_MANAGE');
  // Super Admin diberi akses UI approval; backend tetap wajib memvalidasi role/permission.
  const canApprove = isSuperAdmin || hasPermission('LETTER_APPROVE');
  const [letterQrDataUrl, setLetterQrDataUrl] = useState('');
  const [letterQrError, setLetterQrError] = useState('');

  useEffect(() => {
    let active = true;
    const token = String(selectedLetter?.verification_token || '').trim();
    setLetterQrDataUrl('');
    setLetterQrError('');
    if (!token) return;
    const verificationUrl = `${window.location.origin}/verifikasi-surat/${encodeURIComponent(token)}`;
    QRCode.toDataURL(verificationUrl, {
      width: 320,
      margin: 2,
      errorCorrectionLevel: 'H',
      color: { dark: '#123B2E', light: '#FFFFFF' },
    }).then(url => {
      if (active) setLetterQrDataUrl(url);
    }).catch(error => {
      if (active) setLetterQrError(error instanceof Error ? error.message : 'QR Code gagal dibuat.');
    });
    return () => { active = false; };
  }, [selectedLetter?.verification_token]);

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

  const loadPending = useCallback(async () => {
    if (!canApprove) return;
    setPendingLoading(true);
    setActionError('');
    try {
      const response = await letterApi.pendingApproval();
      setPendingItems(Array.isArray(response.data) ? response.data : []);
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Gagal memuat antrean persetujuan.');
    } finally {
      setPendingLoading(false);
    }
  }, [canApprove]);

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
    if (canApprove) void loadPending();
  }, [loadLetters, loadMaster, loadPending, canApprove]);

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

  const approveLetter = async (letter: LetterRecord) => {
    if (!window.confirm('Setujui surat ini? Setelah disetujui, surat dapat dilanjutkan ke tahap penerbitan.')) return;
    setActionLoading(true);
    setActionError('');
    try {
      await letterApi.approve(letter.id, decisionNote);
      setSelectedLetter(null);
      setDecisionNote('');
      await Promise.all([loadLetters(), loadPending()]);
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Gagal menyetujui surat.');
    } finally {
      setActionLoading(false);
    }
  };

  const returnLetterForRevision = async (letter: LetterRecord) => {
    const note = decisionNote.trim();
    if (!note) {
      setActionError('Catatan revisi wajib diisi sebelum mengembalikan surat.');
      return;
    }
    setActionLoading(true);
    setActionError('');
    try {
      await letterApi.returnRevision(letter.id, note);
      setSelectedLetter(null);
      setDecisionNote('');
      await Promise.all([loadLetters(), loadPending()]);
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Gagal mengembalikan surat.');
    } finally {
      setActionLoading(false);
    }
  };

  const rejectLetter = async (letter: LetterRecord) => {
    const reason = decisionNote.trim();
    if (!reason) {
      setActionError('Alasan penolakan wajib diisi.');
      return;
    }
    if (!window.confirm('Tolak surat ini? Tindakan ini akan dicatat dalam riwayat audit.')) return;
    setActionLoading(true);
    setActionError('');
    try {
      await letterApi.reject(letter.id, reason);
      setSelectedLetter(null);
      setDecisionNote('');
      await Promise.all([loadLetters(), loadPending()]);
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Gagal menolak surat.');
    } finally {
      setActionLoading(false);
    }
  };

  const publishLetter = async (letter: LetterRecord) => {
    if (!publishSignatoryName.trim() || !publishSignatoryTitle.trim()) {
      setActionError('Nama dan jabatan penandatangan wajib diisi. Nomor surat akan dibuat otomatis oleh sistem.');
      return;
    }
    if (!window.confirm('Terbitkan surat ini? Setelah diterbitkan, status verifikasi publik menjadi DOKUMEN VALID.')) return;
    setActionLoading(true);
    setActionError('');
    try {
      const response = await letterApi.publish(
        letter.id,
        publishSignatoryName.trim(),
        publishSignatoryTitle.trim()
      );
      const generatedNumber = response.data?.letter_number || '';
      if (!generatedNumber) throw new Error('Surat berhasil diproses tetapi nomor otomatis tidak diterima. Periksa backend sebelum mencoba menerbitkan ulang.');
      const updated: LetterRecord = {
        ...letter,
        status: 'PUBLISHED',
        letter_number: generatedNumber,
        signatory_name: publishSignatoryName.trim(),
        signatory_title: publishSignatoryTitle.trim(),
        verification_token: response.data?.verification_token || letter.verification_token,
        published_at: new Date().toISOString(),
      };
      setSelectedLetter(updated);
      setItems(current => current.map(item => item.id === letter.id ? updated : item));
      setPublishSignatoryName('');
      setPublishSignatoryTitle('');
      await loadLetters();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Gagal menerbitkan surat.');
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

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setActiveTab('agenda')}
          className={`rounded-lg px-4 py-2 text-sm font-medium ${activeTab === 'agenda' ? 'bg-blue-700 text-white' : 'border bg-white text-slate-700'}`}>
          <FileText className="mr-2 inline h-4 w-4" /> Agenda Surat Keluar
        </button>
        {canApprove && (
          <button type="button" onClick={() => { setActiveTab('approval'); void loadPending(); }}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${activeTab === 'approval' ? 'bg-blue-700 text-white' : 'border bg-white text-slate-700'}`}>
            <ClipboardCheck className="mr-2 inline h-4 w-4" /> Antrean Persetujuan
            {pendingItems.length > 0 && <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">{pendingItems.length}</span>}
          </button>
        )}
      </div>

      {showForm && activeTab === 'agenda' && (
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

      {activeTab === 'agenda' && <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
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
      </div>}

      {activeTab === 'approval' && canApprove && (
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b p-4">
            <div>
              <h2 className="font-semibold text-slate-900">Antrean Persetujuan Pj. Sekretaris</h2>
              <p className="text-sm text-slate-500">Surat yang menunggu pemeriksaan dan keputusan.</p>
            </div>
            <button type="button" onClick={() => void loadPending()} className="rounded-lg border px-3 py-2 text-sm">
              <RefreshCw className="mr-1 inline h-4 w-4" /> Muat ulang
            </button>
          </div>
          {pendingLoading ? <p className="p-6 text-sm text-slate-500">Memuat antrean persetujuan...</p>
            : pendingItems.length === 0 ? <p className="p-8 text-center text-sm text-slate-500">Tidak ada surat yang menunggu persetujuan.</p>
            : <div className="divide-y">
              {pendingItems.map(letter => (
                <div key={letter.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-slate-900">{letter.subject}</p>
                    <p className="mt-1 text-xs text-slate-500">{letter.letter_type} · {letter.sifat} · {letter.letter_date}</p>
                    <span className="mt-2 inline-block rounded-full bg-amber-100 px-2 py-1 text-xs font-medium text-amber-800">SUBMITTED</span>
                  </div>
                  <button type="button" onClick={() => { setSelectedLetter(letter); setDecisionNote(''); setActionError(''); }}
                    className="rounded-lg bg-blue-700 px-3 py-2 text-sm text-white">
                    <Eye className="mr-1 inline h-4 w-4" /> Periksa surat
                  </button>
                </div>
              ))}
            </div>}
        </section>
      )}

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
                  <h3 className="font-bold uppercase">{selectedLetter.status === 'PUBLISHED' ? 'SURAT RESMI' : selectedLetter.status === 'APPROVED' ? 'SURAT DISETUJUI' : 'DRAFT SURAT'}</h3>
                  <p className="text-sm">Nomor: {selectedLetter.letter_number || 'Belum diterbitkan'}</p>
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
                {selectedLetter.verification_token && (
                  <div className="mt-8 border-t border-slate-300 pt-5 text-center">
                    <h4 className="font-semibold">QR Verifikasi Surat SPWN</h4>
                    {letterQrDataUrl ? (
                      <img src={letterQrDataUrl} alt="QR verifikasi surat SPWN" className="mx-auto mt-3 h-40 w-40" />
                    ) : letterQrError ? (
                      <p className="mt-2 text-sm text-red-600">{letterQrError}</p>
                    ) : (
                      <p className="mt-2 text-sm text-slate-500">Menyiapkan QR Code...</p>
                    )}
                    <p className="mt-2 break-all text-xs text-slate-500">
                      https://spwapp.vercel.app/verifikasi-surat/{selectedLetter.verification_token}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Status verifikasi mengikuti database SPWN. Hanya PUBLISHED yang dinyatakan valid.
                    </p>
                  </div>
                )}
                <p className="mt-8 border-t pt-3 text-center text-xs text-slate-500">
                  {selectedLetter.status === 'PUBLISHED'
                    ? 'Dokumen telah diterbitkan oleh SPWN. Periksa keabsahannya melalui QR Code.'
                    : 'Pratinjau internal. Dokumen belum berstatus PUBLISHED dan belum dinyatakan sebagai surat resmi.'}
                </p>
              </div>
            </div>

            {canApprove && selectedLetter.status === 'SUBMITTED' && (
              <div className="border-t bg-slate-50 p-4">
                <label className="block text-sm font-medium text-slate-700">
                  Catatan pemeriksaan (wajib untuk revisi/penolakan)
                  <textarea value={decisionNote} onChange={event => setDecisionNote(event.target.value)}
                    rows={3} className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-3"
                    placeholder="Tuliskan catatan untuk admin..." />
                </label>
                <div className="mt-3 flex flex-wrap justify-end gap-2">
                  <button type="button" disabled={actionLoading} onClick={() => void returnLetterForRevision(selectedLetter)}
                    className="rounded-lg border border-amber-300 px-3 py-2 text-sm text-amber-800 disabled:opacity-50">
                    <RotateCcw className="mr-1 inline h-4 w-4" /> Kembalikan revisi
                  </button>
                  <button type="button" disabled={actionLoading} onClick={() => void rejectLetter(selectedLetter)}
                    className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700 disabled:opacity-50">
                    <Ban className="mr-1 inline h-4 w-4" /> Tolak
                  </button>
                  <button type="button" disabled={actionLoading} onClick={() => void approveLetter(selectedLetter)}
                    className="rounded-lg bg-green-700 px-3 py-2 text-sm text-white disabled:opacity-50">
                    <CheckCircle2 className="mr-1 inline h-4 w-4" /> Setujui
                  </button>
                </div>
                <p className="mt-2 text-xs text-slate-500">Setelah disetujui, formulir penerbitan akan tersedia di bawah ini.</p>
              </div>
            )}

            {canApprove && selectedLetter.status === 'APPROVED' && (
              <div className="border-t bg-blue-50 p-4">
                <h3 className="font-semibold text-slate-900">Penerbitan surat</h3>
                <p className="mt-1 text-sm text-slate-600">
                  Nomor surat akan dibuat otomatis berdasarkan jenis surat, klasifikasi arsip, dan tahun penerbitan. Nama dan jabatan penandatangan tetap diisi manual.
                </p>
                <div className="mt-3 rounded-lg border border-blue-200 bg-white p-3 text-sm text-blue-900">
                  <strong>Nomor surat:</strong> dibuat otomatis saat tombol Terbitkan ditekan.
                  <span className="mt-1 block text-xs text-blue-700">Format: nomor urut / SPWN / jenis / klasifikasi / bulan Romawi / tahun.</span>
                </div>
                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  <label className="text-sm font-medium text-slate-700">
                    Nama penandatangan
                    <input value={publishSignatoryName} onChange={event => setPublishSignatoryName(event.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-3"
                      placeholder="Nama lengkap" />
                  </label>
                  <label className="text-sm font-medium text-slate-700">
                    Jabatan penandatangan
                    <input value={publishSignatoryTitle} onChange={event => setPublishSignatoryTitle(event.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-3"
                      placeholder="Jabatan" />
                  </label>
                </div>
                <div className="mt-3 flex justify-end">
                  <button type="button" disabled={actionLoading}
                    onClick={() => void publishLetter(selectedLetter)}
                    className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                    <CheckCircle2 className="mr-1 inline h-4 w-4" /> Terbitkan surat & aktifkan verifikasi
                  </button>
                </div>
              </div>
            )}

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
