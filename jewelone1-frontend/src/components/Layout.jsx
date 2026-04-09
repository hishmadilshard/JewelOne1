import Sidebar from './Sidebar';
import { Toaster } from 'react-hot-toast';

export default function Layout({ children }) {
  return (
    <div style={{ display: 'flex' }}>
      <Sidebar />
      <main style={{
        marginLeft: 'var(--sidebar-w)',
        flex:       1,
        minHeight:  '100vh',
        padding:    '32px',
      }}>
        {children}
      </main>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: 'var(--surface2)',
            color:      'var(--text)',
            border:     '1px solid var(--border)',
            fontSize:   '14px',
          },
        }}
      />
    </div>
  );
}