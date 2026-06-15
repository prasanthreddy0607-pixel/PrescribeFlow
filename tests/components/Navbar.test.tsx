// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import Navbar from '../../src/components/Navbar.tsx';

describe('Navbar Component Tests', () => {
  const defaultProps = {
    user: null,
    currentView: 'home',
    onNavigate: vi.fn(),
    onLogout: vi.fn(),
    language: 'en',
    onChangeLanguage: vi.fn(),
  };

  it('renders the branding logo and Care Portal text', () => {
    render(<Navbar {...defaultProps} />);
    expect(screen.getByText('PrescribeFlow')).toBeInTheDocument();
    expect(screen.getByText('CARE PORTAL')).toBeInTheDocument();
  });

  it('renders login and register buttons when no user is logged in', () => {
    render(<Navbar {...defaultProps} />);
    expect(screen.getByText('Log In')).toBeInTheDocument();
    expect(screen.getByText('Register')).toBeInTheDocument();
  });

  it('renders navigation links and user profile for a logged-in Patient', () => {
    const mockUser = {
      id: 'p1',
      name: 'John Doe',
      role: 'patient',
      avatar: 'http://example.com/avatar.jpg'
    };

    render(<Navbar {...defaultProps} user={mockUser} />);
    
    // Check navigation buttons for patient
    expect(screen.getByText('My Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Book Appointment')).toBeInTheDocument();
    expect(screen.queryByText('Doctor Dashboard')).not.toBeInTheDocument();
    expect(screen.queryByText('Admin Console')).not.toBeInTheDocument();

    // Check patient details
    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.getByText('PATIENT')).toBeInTheDocument();
    expect(screen.getByText('Sign Out')).toBeInTheDocument();
  });

  it('renders doctor-specific view for a logged-in Doctor', () => {
    const mockUser = {
      id: 'd1',
      name: 'Dr. Jenkins',
      role: 'doctor',
      doctorProfile: { specialization: 'Cardiology' }
    };

    render(<Navbar {...defaultProps} user={mockUser} />);
    
    expect(screen.getByText('Doctor Dashboard')).toBeInTheDocument();
    expect(screen.queryByText('My Dashboard')).not.toBeInTheDocument();
    expect(screen.queryByText('Admin Console')).not.toBeInTheDocument();

    expect(screen.getByText('Dr. Jenkins')).toBeInTheDocument();
    expect(screen.getByText('DR. • Cardiology')).toBeInTheDocument();
  });

  it('renders admin console link for a logged-in Admin', () => {
    const mockUser = {
      id: 'a1',
      name: 'Admin Manager',
      role: 'admin'
    };

    render(<Navbar {...defaultProps} user={mockUser} />);
    
    expect(screen.getByText('Admin Console')).toBeInTheDocument();
    expect(screen.queryByText('My Dashboard')).not.toBeInTheDocument();
    expect(screen.queryByText('Doctor Dashboard')).not.toBeInTheDocument();

    expect(screen.getByText('SYSTEM ADMIN')).toBeInTheDocument();
  });

  it('triggers onNavigate callback when clicking links', () => {
    const onNavigate = vi.fn();
    render(<Navbar {...defaultProps} onNavigate={onNavigate} />);

    const brandBtn = screen.getByRole('button', { name: /PrescribeFlow/i });
    fireEvent.click(brandBtn);
    expect(onNavigate).toHaveBeenCalledWith('home');

    const pharmacyBtn = screen.getByText('Pharmacy');
    fireEvent.click(pharmacyBtn);
    expect(onNavigate).toHaveBeenCalledWith('pharmacy');
  });

  it('triggers language selection dropdown and updates selection', () => {
    const onChangeLanguage = vi.fn();
    render(<Navbar {...defaultProps} onChangeLanguage={onChangeLanguage} />);

    // Click language button
    const langBtn = screen.getByRole('button', { name: /EN/i });
    fireEvent.click(langBtn);

    // Verify dropdown is open
    expect(screen.getByText('HI • हिन्दी')).toBeInTheDocument();
    expect(screen.getByText('TE • తెలుగు')).toBeInTheDocument();

    // Select Telugu
    const teBtn = screen.getByText('TE • తెలుగు');
    fireEvent.click(teBtn);

    expect(onChangeLanguage).toHaveBeenCalledWith('te');
  });

  it('triggers onLogout callback when clicking sign out', () => {
    const onLogout = vi.fn();
    const mockUser = { id: 'p1', name: 'John Doe', role: 'patient' };
    
    render(<Navbar {...defaultProps} user={mockUser} onLogout={onLogout} />);
    
    const logoutBtn = screen.getByText('Sign Out');
    fireEvent.click(logoutBtn);

    expect(onLogout).toHaveBeenCalled();
  });
});
