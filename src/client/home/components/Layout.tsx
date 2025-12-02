import { ReactNode } from 'react';
import { useNavigate } from '../context/RouterContext';

type LayoutProps = {
  children: ReactNode;
  showBack?: boolean;
};

export const Layout = ({ children, showBack = false }: LayoutProps) => {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col min-h-screen">
      {showBack && (
        <button
          className="absolute top-4 left-4 px-3 py-1 bg-gray-200 rounded cursor-pointer hover:bg-gray-300"
          onClick={() => navigate('/')}
        >
          ← Back
        </button>
      )}
      {children}
    </div>
  );
};
