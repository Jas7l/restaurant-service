import Sidebar from './Sidebar';
import TopBar from './TopBar';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout = ({ children }: LayoutProps) => {
  return (
    <div className="min-h-screen bg-surface text-on-surface">
      <TopBar />
      <Sidebar />
      <main className="md:pl-64 pt-16 h-screen overflow-y-auto scrolling-touch">
        <div className="p-8 max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;
