import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";

const defaultButtonStyle = {
  display: "block",
  width: "100%",
  textAlign: "center",
  padding: "10px 16px",
  marginBottom: 8,
  borderRadius: 6,
  border: "1px solid #000000fb",
  background: "#000000ff",
  color: "#ffffff",
  fontSize: 18,
  fontFamily: "Times New Roman, serif",
  textDecoration: "none",
  lineHeight: 1.2,
  boxSizing: "border-box",
  cursor: "pointer",
  transition: "all 0.2s ease-in-out",
};

function BackButton({ width = "100%", height = "40px", margin = "8px 0" }) {
  const router = useRouter();
  const style = {
    ...defaultButtonStyle,
    width: "120px",
    height,
    margin,
    position: "absolute",
    top: 10,
    right: 10,
    background: "#000000ff",
    transition: "all 0.2s ease-in-out",
  };

  const addHoverEffect = (e) => {
    e.currentTarget.style.transform = "scale(1.1)";
    e.currentTarget.style.backgroundColor = "#333333";
  };
  const removeHoverEffect = (e) => {
    e.currentTarget.style.transform = "scale(1)";
    e.currentTarget.style.backgroundColor = "#000000ff";
  };

  return (
    <button
      onClick={() => router.back()}
      style={style}
      onMouseEnter={addHoverEffect}
      onMouseLeave={removeHoverEffect}
    >
      Back
    </button>
  );
}

export default function AdminLayout({
  children,
  mainButtons = [],
  customButtonStyles = {},
  hideSidebarButtons = false,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [user, setUser] = useState(null);
  const router = useRouter();

  useEffect(() => {
    document.body.style.margin = "0";
    document.body.style.padding = "0";
    document.body.style.backgroundColor = "#000000";
    document.documentElement.style.margin = "0";
    document.documentElement.style.padding = "0";
    document.documentElement.style.height = "100%";
  }, []);

  const handleLogout = async () => {
    try {
      await fetch("http://localhost:4000/auth/logout", {
        method: "POST",
        credentials: "include",
      });
    } catch (e) {
      console.error("Logout failed", e);
    } finally {
      router.push("/login");
    }
  };

  useEffect(() => {
    async function loadUser() {
      try {
        const res = await fetch("http://localhost:4000/auth/me", {
          credentials: "include",
        });
        if (!res.ok) {
          router.push("/login");
          return;
        }
        const data = await res.json();
        setUser(data.user);
      } catch (err) {
        console.error(err);
        router.push("/login");
      }
    }
    loadUser();
  }, [router]);

  const mergedButtonStyle = (key) => ({
    ...defaultButtonStyle,
    ...(customButtonStyles[key] || {}),
  });

  const addHoverEffect = (e) => {
    e.currentTarget.style.transform = "scale(1.1)";
    e.currentTarget.style.backgroundColor = "#333333";
  };
  const removeHoverEffect = (e, originalColor) => {
    e.currentTarget.style.transform = "scale(1)";
    e.currentTarget.style.backgroundColor = originalColor;
  };

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: sidebarOpen ? "220px 1fr" : "60px 1fr",
        minHeight: "100vh",
        transition: "grid-template-columns 0.4s ease",
        backgroundColor: "#181818ff",
      }}
    >
      {/* Sidebar */}
      <aside
        style={{
          borderRight: "1px solid #7014bbff",
          padding: sidebarOpen ? 16 : 8,
          position: "relative",
          background: "#0000001f",
          color: "#fff",
          transition: "all 0.4s ease",
          overflow: "hidden",
        }}
      >
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          style={{
            position: "absolute",
            top: "50%",
            right: "-15px",
            transform: sidebarOpen
              ? "translateY(-50%) rotate(0deg)"
              : "translateY(-50%) rotate(180deg)",
            width: "30px",
            height: "30px",
            borderRadius: "50%",
            border: "1px solid #7014bbff",
            background: "#000000ff",
            color: "#fff",
            cursor: "pointer",
            transition: "transform 0.3s ease",
            zIndex: 100,
          }}
        >
          ➤
        </button>

        <div
          style={{
            opacity: sidebarOpen ? 1 : 0,
            transform: sidebarOpen ? "translateX(0)" : "translateX(-20px)",
            transition: "all 0.3s ease",
          }}
        >
          <h2>Hello, {user?.username || "Admin"}</h2>
          <p style={{ fontSize: 12 }}>
            {user ? `Logged in as ${user.email}` : "(Loading user...)"}
          </p>

          {!hideSidebarButtons && (
            <nav>
              <ul
                style={{
                  listStyle: "none",
                  padding: 0,
                  margin: 0,
                  display: "grid",
                  gap: 12,
                }}
              >
                {[
                  { key: "home", label: "Home", href: "/admin" },
                  { key: "exams", label: "Create Exams", href: "/admin/create-exam" },
                  { key: "past-exams", label: "View Exams", href: "/admin/past-exams" },
                  { key: "logout", label: "Logout" },
                ].map((btn) => (
                  <li key={btn.key}>
                    {btn.key === "logout" ? (
                      <button
                        type="button"
                        onClick={handleLogout}
                        style={mergedButtonStyle(btn.key)}
                        onMouseEnter={addHoverEffect}
                        onMouseLeave={(e) =>
                          removeHoverEffect(e, mergedButtonStyle(btn.key).background)
                        }
                      >
                        {btn.label}
                      </button>
                    ) : (
                      <Link href={btn.href} legacyBehavior>
                        <a
                          style={mergedButtonStyle(btn.key)}
                          onMouseEnter={addHoverEffect}
                          onMouseLeave={(e) =>
                            removeHoverEffect(e, mergedButtonStyle(btn.key).background)
                          }
                        >
                          {btn.label}
                        </a>
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
      </aside>

      {/* Main Area */}
      <main
        style={{
          padding: "5px 10px 10px",
          position: "relative",
          transition: "padding 0.3s ease",
        }}
      >
        <BackButton />

        {mainButtons.map((btn, index) => (
          <Link key={index} href={btn.href} legacyBehavior>
            <a
              style={{
                position: "absolute",
                top: btn.top,
                left: "715px",
                width: "200px",
                maxWidth: "90vw",
                background: btn.background,
                color: "#ffffff",
                textAlign: "center",
                padding: "10px 16px",
                borderRadius: 15,
                border: "1px solid #2e2e2e",
                textDecoration: "none",
                display: "block",
                zIndex: 10,
                transition: "all 0.2s ease-in-out",
              }}
              onMouseEnter={addHoverEffect}
              onMouseLeave={(e) => removeHoverEffect(e, btn.background)}
            >
              {btn.label}
            </a>
          </Link>
        ))}

        {children}

        {/* Clickable Shield Logo */}
        <div
          style={{
            position: "absolute",
            top: "20px",
            left: "-32px",
            transform: "translateX(-50%)",
            zIndex: 2,
            cursor: "pointer",
          }}
        >
          <Link href="/admin" legacyBehavior>
            <a>
              <img
                src="/img/Shield.png"
                alt="TesTaker Logo"
                style={{
                  width: "60px",
                  height: "auto",
                  transition: "transform 0.2s ease-in-out",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1)")}
                onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
              />
            </a>
          </Link>
        </div>
      </main>
    </div>
  );
}