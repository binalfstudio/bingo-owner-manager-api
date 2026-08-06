// Type declarations for bcryptjs@2.4.3 (no bundled types, @types/bcryptjs@3 is a stub)
declare module 'bcryptjs' {
  export function genSaltSync(rounds?: number, minor?: string): string;
  export function genSalt(rounds?: number, minor?: string): Promise<string>;
  export function genSalt(rounds: number, minor: string, cb: (err: Error | null, salt: string) => void): void;

  export function hashSync(data: string | Buffer, saltOrRounds: string | number): string;
  export function hash(data: string | Buffer, saltOrRounds: string | number): Promise<string>;
  export function hash(data: string | Buffer, saltOrRounds: string | number, cb: (err: Error | null, encrypted: string) => void): void;

  export function compareSync(data: string | Buffer, encrypted: string): boolean;
  export function compare(data: string | Buffer, encrypted: string): Promise<boolean>;
  export function compare(data: string | Buffer, encrypted: string, cb: (err: Error | null, same: boolean) => void): void;

  export function getRounds(encrypted: string): number;

  const bcrypt: {
    genSaltSync: typeof genSaltSync;
    genSalt: typeof genSalt;
    hashSync: typeof hashSync;
    hash: typeof hash;
    compareSync: typeof compareSync;
    compare: typeof compare;
    getRounds: typeof getRounds;
  };
  export default bcrypt;
}
