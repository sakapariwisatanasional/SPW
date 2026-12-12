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

  verify: (token: string) =>
    apiClient.get<Record<string, unknown>>('letter.verify', { token }),
};
