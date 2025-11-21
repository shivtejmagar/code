
import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import { CURRENT_USER } from '../constants';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  signup: (name: string, email: string, password: string) => Promise<boolean>;
  logout: () => void;
  updateUser: (userData: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check local storage for existing session on mount
    const initializeAuth = async () => {
      const storedUser = localStorage.getItem('nexus_user');
      if (storedUser) {
        try {
          const parsedUser = JSON.parse(storedUser);
          setUser(parsedUser);
          setIsAuthenticated(true);
        } catch (e) {
          console.error('Failed to parse user session', e);
          localStorage.removeItem('nexus_user');
        }
      }
      // Add a small delay to prevent flicker and simulate auth check
      setTimeout(() => setIsLoading(false), 500);
    };

    initializeAuth();
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    // Simulate API Network Delay
    await new Promise(resolve => setTimeout(resolve, 800));

    // Mock Authentication Logic
    // In a real app, this would hit your backend API
    let loggedInUser: User | null = null;

    if (email === 'admin@nexus.com' && password === 'admin') {
      loggedInUser = {
        ...CURRENT_USER, // Load default mock data
        id: 'u1',
        email: email,
        name: 'Jane Doe',
        role: UserRole.ADMIN,
        avatarUrl: 'https://ui-avatars.com/api/?name=Jane+Doe&background=8c52ff&color=fff'
      };
    } else if (email === 'user@nexus.com' && password === 'user') {
      loggedInUser = {
        ...CURRENT_USER,
        id: 'u2',
        name: 'Sales Rep',
        email: email,
        role: UserRole.USER,
        avatarUrl: 'https://ui-avatars.com/api/?name=Sales+Rep&background=10B981&color=fff'
      };
    }

    if (loggedInUser) {
      setUser(loggedInUser);
      setIsAuthenticated(true);
      localStorage.setItem('nexus_user', JSON.stringify(loggedInUser));
      return true;
    }

    return false;
  };

  const signup = async (name: string, email: string, password: string): Promise<boolean> => {
    // Simulate API Network Delay
    await new Promise(resolve => setTimeout(resolve, 800));

    // Create new mock user
    const newUser: User = {
      id: Math.random().toString(36).substr(2, 9),
      name: name,
      email: email,
      role: UserRole.USER,
      avatarUrl: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random`
    };

    setUser(newUser);
    setIsAuthenticated(true);
    localStorage.setItem('nexus_user', JSON.stringify(newUser));
    return true;
  };

  const logout = () => {
    setUser(null);
    setIsAuthenticated(false);
    localStorage.removeItem('nexus_user');
  };

  const updateUser = (userData: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...userData };
      setUser(updatedUser);
      localStorage.setItem('nexus_user', JSON.stringify(updatedUser));
    }
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated, isLoading, login, signup, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};
