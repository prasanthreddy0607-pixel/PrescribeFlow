import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fs from 'fs';
import path from 'path';
import { DB, seedDatabase, encryptText, decryptText } from '../database.ts';

const TEST_DB_DIR = path.join(process.cwd(), 'db_data_test');

describe('Database Layer Tests', () => {
  beforeAll(() => {
    process.env.NODE_ENV = 'test';
    // Clean up test database directory
    if (fs.existsSync(TEST_DB_DIR)) {
      fs.rmSync(TEST_DB_DIR, { recursive: true, force: true });
    }
  });

  afterAll(() => {
    // Clean up test database directory
    if (fs.existsSync(TEST_DB_DIR)) {
      fs.rmSync(TEST_DB_DIR, { recursive: true, force: true });
    }
  });

  it('should encrypt and decrypt text successfully', () => {
    const originalText = 'Patient Secret medical history';
    const encrypted = encryptText(originalText);
    expect(encrypted).not.toBe(originalText);
    expect(encrypted).toContain(':');

    const decrypted = decryptText(encrypted);
    expect(decrypted).toBe(originalText);
  });

  it('should fallback gracefully if decryption fails or gets unencrypted text', () => {
    const plain = 'unencrypted-text';
    expect(decryptText(plain)).toBe(plain);
    expect(decryptText('')).toBe('');
  });

  it('should correctly store and retrieve user records in the local cache/file system', () => {
    DB.saveUsers([]);
    expect(DB.getUsers().length).toBe(0);

    const mockUser = {
      id: 'test-u1',
      name: 'Dr. Test',
      email: 'test@example.com',
      phone: '123-456-7890',
      passwordHash: 'hashedpassword',
      role: 'doctor' as const,
      createdAt: new Date().toISOString(),
    };

    DB.saveUsers([mockUser]);
    const retrieved = DB.getUsers();
    expect(retrieved.length).toBe(1);
    expect(retrieved[0].name).toBe('Dr. Test');
    expect(retrieved[0].email).toBe('test@example.com');
  });

  it('should seed database with sample data if it is empty', async () => {
    DB.saveUsers([]);
    DB.saveDoctors([]);
    DB.saveAppointments([]);
    DB.savePrescriptions([]);

    expect(DB.getUsers().length).toBe(0);
    expect(DB.getDoctors().length).toBe(0);

    await seedDatabase();

    expect(DB.getUsers().length).toBeGreaterThan(0);
    expect(DB.getDoctors().length).toBeGreaterThan(0);
  });
});
