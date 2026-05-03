import Sidebar from './Sidebar';
import Navbar from './Navbar';

const DashboardLayout = ({ children, title }) => {
  return (
    <div className="min-h-screen flex bg-odoo-section">
      {/* Sidebar - desktop */}
      <div className="hidden lg:flex w-64 flex-shrink-0 flex-col fixed inset-y-0 left-0 z-20">
        <Sidebar />
      </div>

      {/* Main content */}
      <div className="flex-1 lg:ml-64 flex flex-col min-h-screen">
        <Navbar title={title} />
        <main className="flex-1 p-4 lg:p-6 overflow-auto">{children}</main>
      </div>
    </div>
  );
};

export default DashboardLayout;
