import DotGrid from "../backgrounds/DotGrid";
import "./Auth.css";

const AuthLayout = ({ children, variant = "login" }) => {
  return (
    <main className={`tv-auth tv-auth--${variant}`}>
      {/* Background động */}
      <div className="tv-auth__background" aria-hidden="true">
        <DotGrid
          baseColor="#3b3029"
          activeColor="#ffd2a6"
          shape="circle"
          dotSize={5}
          gap={18}
          proximity={140}
          strength={1}
          bounce={0.6}
          tension={0.4}
          returnDuration={0.8}
          shockRadius={320}
          shockStrength={5}
          swell={0.8}
          stretch={0.5}
          glow={0.5}
          fade={0}
          intro={true}
        />
      </div>

      {/* Lớp phủ để chữ dễ đọc */}
      <div className="tv-auth__overlay" />

      <div className="tv-auth__container">
        <div className="tv-auth__branding">
          <span className="tv-auth__eyebrow">TV STUDIO / EST. 2026</span>

          <h2>
            WEAR YOUR
            <br />
            <span>IDENTITY.</span>
          </h2>

          <p>
            Phong cách không chỉ là những gì bạn mặc. Đó là cách bạn thể hiện
            chính mình.
          </p>

          <div className="tv-auth__edition">
            THE NEW ERA OF STREETWEAR — 2026
          </div>
        </div>

        {children}
      </div>
    </main>
  );
};

export default AuthLayout;
