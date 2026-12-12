import { apiClient } from './apiClient';

export interface LetterVerificationResult {
  valid: boolean; status: string; message: string; nomor?: string; perihal?: string;
  jenis?: string; sifat?: string; tanggal?: string; penerbit?: string;
  penandatangan?: string; jabatan?: string; diterbitkan_pada?: string;
}
export const letterVerificationApi = {
  verify: async (token: string) => {
    const response = await apiClient.get<LetterVerificationResult>('letter.verify', { token }, { token: null });
    return response.data;
  }
};
