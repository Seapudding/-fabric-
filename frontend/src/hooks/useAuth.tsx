import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';

interface AuthContextType {
  isLoggedIn: boolean;
  token: string | null;
  role: string | null;
  needBindDevice: boolean;
  loginSuccess: (token: string, refreshToken: string, role: string, needBind: boolean) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  isLoggedIn: false,
  token: null,
  role: null,
  needBindDevice: true,
  loginSuccess: () => {},
  logout: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(localStorage.getItem('accessToken'));
  const [role, setRole] = useState<string | null>(localStorage.getItem('role'));
  const [needBindDevice, setNeedBindDevice] = useState(
    localStorage.getItem('needBindDevice') !== 'false',
  );

  const isLoggedIn = !!token;

  const loginSuccess = useCallback(
    (accessToken: string, refreshToken: string, userRole: string, needBind: boolean) => {
      localStorage.setItem('accessToken', accessToken);
      localStorage.setItem('refreshToken', refreshToken);
      localStorage.setItem('role', userRole);
      localStorage.setItem('needBindDevice', String(needBind));
      setToken(accessToken);
      setRole(userRole);
      setNeedBindDevice(needBind);
    },
    [],
  );

  const logout = useCallback(() => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('role');
    localStorage.removeItem('needBindDevice');
    setToken(null);
    setRole(null);
    setNeedBindDevice(true);
  }, []);

  return (
    <AuthContext.Provider value={{ isLoggedIn, token, role, needBindDevice, loginSuccess, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
