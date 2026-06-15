process.env.NODE_ENV = 'test';

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../server.ts';
import { DB } from '../database.ts';
import fs from 'fs';
import path from 'path';

const TEST_DB_DIR = path.join(process.cwd(), 'db_data_test');

describe('REST API Endpoints Integration Tests', () => {
  beforeAll(async () => {
    if (fs.existsSync(TEST_DB_DIR)) {
      fs.rmSync(TEST_DB_DIR, { recursive: true, force: true });
    }
    await DB.connect();
  });

  afterAll(() => {
    if (fs.existsSync(TEST_DB_DIR)) {
      fs.rmSync(TEST_DB_DIR, { recursive: true, force: true });
    }
  });

  describe('POST /api/auth/register', () => {
    it('should register a new patient successfully with ABHA ID', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Jane Doe',
          phone: '555-1234',
          password: 'password123',
          role: 'patient',
          abhaId: '91-1111-2222-3333'
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('token');
      expect(response.body.user.name).toBe('Jane Doe');
      expect(response.body.user.role).toBe('patient');
      expect(response.body.user.abhaId).toBe('91-1111-2222-3333');
    });

    it('should fail patient registration if missing mandatory fields', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'No ID Patient',
          phone: '555-0000',
          password: 'password123',
          role: 'patient'
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('Missing mandatory registration fields');
    });

    it('should prevent registering a duplicate ABHA ID', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Duplicate Patient',
          phone: '555-5678',
          password: 'password123',
          role: 'patient',
          abhaId: '91-1111-2222-3333'
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('ABHA ID is already registered');
    });

    it('should register a doctor with verificationStatus as pending', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Dr. Smith',
          email: 'smith@example.com',
          phone: '555-8888',
          password: 'password123',
          role: 'doctor',
          specialization: 'Cardiology',
          experience: 5,
          consultationFee: 100,
          medicalLicenseNumber: 'LIC-999',
          medicalLicenseUrl: 'http://example.com/license.pdf'
        });

      expect(response.status).toBe(201);
      expect(response.body.user.doctorProfile).toBeDefined();
      expect(response.body.user.doctorProfile.verificationStatus).toBe('pending');
    });

    it('should fail doctor registration if missing medicalLicenseUrl', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Dr. NoLicense',
          email: 'nolicense@example.com',
          phone: '555-7777',
          password: 'password123',
          role: 'doctor',
          specialization: 'General Medicine'
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('Medical Registration/Qualification Certificate is required');
    });
  });

  describe('POST /api/auth/login', () => {
    it('should login successfully with registered credentials', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'smith@example.com',
          password: 'password123'
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('token');
      expect(response.body.user.name).toBe('Dr. Smith');
    });

    it('should fail login with incorrect password', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'smith@example.com',
          password: 'wrongpassword'
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Invalid email or password');
    });

    it('should login patient using ABHA ID as credential', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: '91-1111-2222-3333',
          password: 'password123'
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('token');
      expect(response.body.user.name).toBe('Jane Doe');
    });
  });

  describe('GET /api/auth/me', () => {
    it('should retrieve current user profile if authorized', async () => {
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'smith@example.com',
          password: 'password123'
        });

      const token = loginRes.body.token;

      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.user.email).toBe('smith@example.com');
    });

    it('should fail /api/auth/me if token is missing or invalid', async () => {
      const response = await request(app)
        .get('/api/auth/me');

      expect(response.status).toBe(401);
      expect(response.body.error).toBe('Access token required');
    });
  });
});
