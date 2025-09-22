import type { Vault, Account } from './types';

// Access CDN libraries from the window object
declare const CryptoJS: any;
declare const Papa: any;
declare const OTPAuth: any;

// --- Crypto Service (Client-Side) ---
// This service remains on the client to enforce Zero-Knowledge.
// The server NEVER sees the master password or the unencrypted vault.
const CryptoService = {
  deriveKey: (masterPassword: string, salt: string): string => {
    return CryptoJS.PBKDF2(masterPassword, salt, { keySize: 256 / 32, iterations: 100000 }).toString(CryptoJS.enc.Hex);
  },
  encrypt: (data: string, masterPassword: string, salt: string): string => {
    const key = CryptoService.deriveKey(masterPassword, salt);
    const iv = CryptoJS.lib.WordArray.random(128 / 8);
    const encrypted = CryptoJS.AES.encrypt(data, CryptoJS.enc.Hex.parse(key), { iv: iv, padding: CryptoJS.pad.Pkcs7, mode: CryptoJS.mode.CBC });
    return iv.toString(CryptoJS.enc.Hex) + ':' + encrypted.toString();
  },
  decrypt: (encryptedData: string, masterPassword: string, salt: string): string | null => {
    try {
      const key = CryptoService.deriveKey(masterPassword, salt);
      const parts = encryptedData.split(':');
      const iv = CryptoJS.enc.Hex.parse(parts.shift()!);
      const ciphertext = parts.join(':');
      const decrypted = CryptoJS.AES.decrypt(ciphertext, CryptoJS.enc.Hex.parse(key), { iv: iv, padding: CryptoJS.pad.Pkcs7, mode: CryptoJS.mode.CBC });
      const decryptedText = decrypted.toString(CryptoJS.enc.Utf8);
      if (!decryptedText) throw new Error("Decryption resulted in empty string.");
      return decryptedText;
    } catch (error) {
      console.error('Decryption failed:', error);
      return null;
    }
  },
  generateSalt: (): string => {
    return CryptoJS.lib.WordArray.random(128 / 8).toString(CryptoJS.enc.Hex);
  },
};

// --- API Service (Client-Side) ---
// Now interacts with a real backend API instead of localStorage.
const ApiService = {
  _fetch: async (url: string, options: RequestInit = {}) => {
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers,
    };
    const response = await fetch(url, { ...options, headers });
    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.message || 'Đã xảy ra lỗi API');
    }
    return data;
  },

  register: async (email: string, loginPassword: string, encryptedVault: string, vaultSalt: string): Promise<{ success: boolean; message: string }> => {
    return ApiService._fetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email, loginPassword, encryptedVault, vaultSalt }),
    });
  },

  login: async (email: string, loginPassword: string): Promise<{ success: boolean; message: string; token: string; vaultSalt: string; user: { email: string } }> => {
    return ApiService._fetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, loginPassword }),
    });
  },

  getEncryptedVault: async (token: string): Promise<{ encryptedVault: string }> => {
    return ApiService._fetch('/api/vault', {
        headers: { 'Authorization': `Bearer ${token}` }
    });
  },

  updateEncryptedVault: async (token: string, newEncryptedVault: string): Promise<{ success: boolean }> => {
     return ApiService._fetch('/api/vault', {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ encryptedVault: newEncryptedVault }),
    });
  }
};

// --- CSV Service (No changes needed) ---
const CsvService = {
  exportCsv: (accounts: Account[]) => {
    const csvData = Papa.unparse(accounts.map(acc => ({
        serviceName: acc.serviceName, username: acc.username, password: acc.password || '',
        totpSecret: acc.totpSecret || '', backupCodes: acc.backupCodes || '',
        category: acc.category, notes: acc.notes || ''
    })));
    const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.setAttribute('href', URL.createObjectURL(blob));
    link.setAttribute('download', 'password_export.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  },
  importCsv: (file: File): Promise<Account[]> => {
    return new Promise((resolve, reject) => {
        Papa.parse(file, {
            header: true, skipEmptyLines: true,
            complete: (results: { data: any[] }) => {
                resolve(results.data.map(row => ({ id: crypto.randomUUID(), ...row })));
            },
            error: (error: Error) => reject(error)
        });
    });
  }
};

// --- TOTP Service (No changes needed) ---
const TotpService = {
  generate: (secret: string): { code: string; period: number; remaining: number } => {
    try {
      const totp = new OTPAuth.TOTP({ issuer: "PasswordManager", label: "2FA", algorithm: "SHA1", digits: 6, period: 30, secret: secret });
      const code = totp.generate();
      const period = totp.period;
      const remaining = period - (Math.floor(Date.now() / 1000) % period);
      return { code, period, remaining };
    } catch (e) {
      return { code: "Lỗi", period: 30, remaining: 0 };
    }
  }
}

export { CryptoService, ApiService, CsvService, TotpService };
