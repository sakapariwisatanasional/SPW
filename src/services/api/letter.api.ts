import { apiClient } from './apiClient';

export interface LetterRecord {
  id: string;
  letter_type: string;
  sifat: string;
  subject: string;
  recipient: string;
  letter_date: string;
  classification: string;
  attachment: string;
  status: string;
  created_at: string;
  body?: string;
  letter_number?: string;
  signatory_name?: string;
  signatory_title?: string;
  revision_note?: string;
  rejection_reason?: string;
  verification_token?: string;
  published_at?: string;
}

export interface CreateLetterDraftInput {
  letter_type: string;
  sifat: string;
  subject: string;
  recipient: string;
  letter_date: string;
  classification: string;
  attachment: string;
  body: string;
}

export interface LetterMasterOption {
  value: string;
  label: string;
}

export interface LetterSignatoryOption {
  value: string;
  name: string;
  title: string;
}

export interface LetterVerificationResult {
  valid: boolean;
  status: string;
  message: string;
  nomor?: string;
  perihal?: string;
  jenis?: string;
  sifat?: string;
  tanggal?: string;
  tujuan?: string;
  penerbit?: string;
  penandatangan?: string;
  jabatan?: string;
  diterbitkan_pada?: string;
}

export interface LetterMasterData {
  letterTypes: LetterMasterOption[];
  sifat: LetterMasterOption[];
  classifications: LetterMasterOption[];
  signatories: LetterSignatoryOption[];
  attachments: LetterMasterOption[];
}

export const letterApi = {
  list: () => apiClient.get<LetterRecord[]>('letter.list'),

  master: () => apiClient.get<LetterMasterData>('letter.master'),

  createDraft: (input: CreateLetterDraftInput) =>
    apiClient.post<{ id: string; status: string }>('letter.createDraft', input),

  submit: (id: string) =>
    apiClient.post<{ id: string; status: string }>('letter.submit', { id }),

  pendingApproval: () =>
    apiClient.get<LetterRecord[]>('letter.pendingApproval'),

  approve: (id: string, note = '') =>
    apiClient.post<{ id: string; status: string; next_step?: string }>('letter.approve', { id, note }),

  returnRevision: (id: string, note: string) =>
    apiClient.post<{ id: string; status: string }>('letter.returnRevision', { id, note }),

  reject: (id: string, reason: string) =>
    apiClient.post<{ id: string; status: string }>('letter.reject', { id, reason }),

  publish: (id: string, letter_number: string, signatory_name: string, signatory_title: string) =>
    apiClient.post<{ id: string; status: string; verification_token: string; verification_url: string }>('letter.publish', { id, letter_number, signatory_name, signatory_title }),

  verify: async (token: string) => {
    const response = await apiClient.get<LetterVerificationResult>(
      'letter.verify',
      { token },
      { token: null }
    );
    return response;
  },
};
