import { apiClient, type ApiResponse } from './apiClient';

export interface LetterRecord {
  id: string;
  direction: 'OUTGOING' | 'INCOMING';
  status: 'DRAFT' | 'ISSUED' | 'CANCELLED';
  letter_number?: string;
  letter_type: string;
  letter_nature: string;
  classification_code: string;
  subject: string;
  recipient: string;
  letter_date: string;
  attachment: string;
  body_text?: string;
  signer_name: string;
  signer_title: string;
  qr_token?: string;
  verification_url?: string;
  created_at: string;
  issued_at?: string;
}

export interface LetterDraftPayload {
  letter_type: string;
  letter_nature: string;
  classification_code: string;
  subject: string;
  recipient: string;
  letter_date: string;
  attachment: string;
  body_text: string;
  signer_name: string;
  signer_title: string;
}

export interface LetterMaster { types: { value: string; label: string }[]; natures: string[]; classifications: { value: string; label: string }[]; signers: { name: string; title: string }[]; }

export const letterApi = {
  master: () => apiClient.get<LetterMaster>('letter.master'),
  list: () => apiClient.get<LetterRecord[]>('letter.list'),
  createDraft: (payload: LetterDraftPayload) =>
    apiClient.post<LetterRecord>('letter.createDraft', payload),
  publish: (id: string) => apiClient.post<LetterRecord>('letter.publish', { id }),
  cancel: (id: string, reason: string) => apiClient.post<LetterRecord>('letter.cancel', { id, reason }),
  verify: (token: string) => apiClient.get<LetterRecord>('letter.verify', { token }),
};
