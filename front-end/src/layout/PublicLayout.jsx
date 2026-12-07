import { Outlet } from "react-router-dom";

import Header from "../component/Header";
import Navbar from "../component/NavBar";
import Footer from "../component/Footer";
import { useSettings } from "../context/SettingsContext";

const PublicLayout = () => {
  const { settings } = useSettings();

  return (
    <div className="container">
      <div className="public-layout">
        {/* Chế độ bảo trì (Admin bật trong Cấu hình): vẫn xem được hàng, không đặt hàng được. */}
        {settings.maintenance_mode === "true" && (
          <div className="maintenance-banner no-print" role="status">
            {settings.maintenance_message || "Cửa hàng đang bảo trì, tạm thời chưa nhận đơn hàng mới."}
          </div>
        )}

        <Header />

        <Navbar />

        <main className="site-main">
          <Outlet />
        </main>

        <Footer />
      </div>
    </div>
  );
};

export default PublicLayout;
