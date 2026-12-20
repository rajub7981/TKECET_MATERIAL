import { createContext, useContext } from 'react';

export const ShellContext = createContext({ openMenu: () => {}, role: 'student' });
export const useShell = () => useContext(ShellContext);
