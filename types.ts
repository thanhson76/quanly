
export interface Account {
  id: string;
  serviceName: string;
  username: string;
  password?: string;
  totpSecret?: string;
  backupCodes?: string;
  category: string;
  notes?: string;
  iconUrl?: string;
}

export interface Vault {
  accounts: Account[];
  categories: string[];
}

export interface User {
  email: string;
  passwordHash: string; // Hash of the login password, stored on server
  vaultSalt: string;     // Salt for master password key derivation, stored on server, used by client
  encryptedVault: string;
}
