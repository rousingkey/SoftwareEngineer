import AdminLayout from "../../components/adminScreen/AdminLayout";
import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";

export default function AdminHome() {
  const router = useRouter();
  const [user, setUser] = useState(null);

  const welcomeTextColor = "#ffffffff"; // Example: white

  // Load user info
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
        router.push("/login");
      }
    }

    loadUser();
  }, [router]);

  async function logout() {
    try {
      await fetch("http://localhost:4000/auth/logout", {
        method: "POST",
        credentials: "include",
      });
    } catch (err) {
      console.error("Logout failed", err);
    }
    router.push("/login");
  }

  const buttonStyle = {
    padding: "14px 24px",
    borderRadius: 10,
    border: "1px solid #000",
    background: "#000",
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
    cursor: "pointer",
    width: 250,
    textAlign: "center",
    marginTop: 15,
    textDecoration: "none",
    display: "block",
    transition: "all 0.2s ease-in-out", // animation
  };

  const handleHoverEnter = (e) => {
    e.currentTarget.style.transform = "scale(1.05)";
    e.currentTarget.style.background = "#222"; // Slightly lighter on hover
  };

  const handleHoverLeave = (e) => {
    e.currentTarget.style.transform = "scale(1)";
    e.currentTarget.style.background =
      e.currentTarget.tagName === "BUTTON" ? "#8e00ec" : "#000";
  };

  return (
    <div
      style={{
        height: "65%",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        flexDirection: "column",
        padding: 40,
      }}
    >
      {/* Welcome Text */}
      <h1
        style={{
          marginBottom: 30,
          fontSize: 42,
          fontFamily: "Times New Roman",
          fontWeight: "bold",
          color: welcomeTextColor,
        }}
      >
        Welcome, {user?.username || "User"}!
      </h1>

      {/* Buttons */}
      <Link href="/admin/create-exam" legacyBehavior>
        <a
          style={buttonStyle}
          onMouseEnter={handleHoverEnter}
          onMouseLeave={handleHoverLeave}
        >
          Create Exam
        </a>
      </Link>

      <Link href="/admin/past-exams" legacyBehavior>
        <a
          style={buttonStyle}
          onMouseEnter={handleHoverEnter}
          onMouseLeave={handleHoverLeave}
        >
          View Exams
        </a>
      </Link>

      <button
        onClick={logout}
        style={{ ...buttonStyle, background: "#8e00ec" }}
        onMouseEnter={handleHoverEnter}
        onMouseLeave={handleHoverLeave}
      >
        Logout
      </button>
    </div>
  );
}

AdminHome.getLayout = (page) => <AdminLayout>{page}</AdminLayout>;