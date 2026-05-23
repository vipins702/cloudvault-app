import { Platform } from 'react-native';

// Use EXPO_PUBLIC_API_URL from environment variables, or fall back to the public Vercel production backend
export const BACKEND_URL = process.env.EXPO_PUBLIC_API_URL || 'https://cloudvault-app.vercel.app';
