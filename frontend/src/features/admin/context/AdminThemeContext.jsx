import React from 'react';
import { ThemeProvider, useTheme } from '../../../context/ThemeContext';

export const AdminThemeProvider = ({ children }) => {
  return <ThemeProvider>{children}</ThemeProvider>;
};

export const useAdminTheme = useTheme;

export default {
  AdminThemeProvider,
  useAdminTheme
};
