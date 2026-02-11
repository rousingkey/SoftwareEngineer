import { useState } from "react";
import { useRouter } from "next/router";
import FallingMathBackground from "../../components/FallingMathBackground";

// Shared default button style
const defaultButtonStyle = {
  display: "block",
  textAlign: "center",
  padding: "10px 16px",
  marginBottom: 8,
  borderRadius: 6,
  border: "1px solid rgba(0, 0, 0, 0.98)",
  background: "#000000ff",
  color: "#ffffff",
  fontSize: 16,
  fontWeight: "bold",
  fontFamily: '"Roboto", sans-serif',
  textDecoration: "none",
  cursor: "pointer",
  transition: "all 0.2s ease-in-out",
};

// Back Button Component
function BackButton({ width = "120px", height = "40px", margin = "8px 0" }) {
  const router = useRouter();

  const style = {
    ...defaultButtonStyle,
    width,
    height,
    margin,
    position: "absolute",
    top: 10,
    right: 10,
    background: "#000000ff",
  };

  const addHoverEffect = (e) => {
    e.currentTarget.style.transform = "scale(1.05)";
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

export default function AdminLogin() {
  const router = useRouter();
  const [form, setForm] = useState({ email: "", password: "" });

  function onChange(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  }

  function onSubmit(e) {
    e.preventDefault();
    router.push("/admin");
  }

  function handleForgotPassword() {
    router.push("/login/forgot-password");
  }

  // Hover animation logic (shared with Sign In)
  const addHoverEffect = (e) => {
    e.currentTarget.style.transform = "scale(1.05)";
    e.currentTarget.style.backgroundColor = "#333333";
  };

  const removeHoverEffect = (e) => {
    e.currentTarget.style.transform = "scale(1)";
    e.currentTarget.style.backgroundColor = "#000000ff";
  };

  return (
    <main
      style={{
        minHeight: "100vh",

        display: "grid",
        placeItems: "center",
        fontFamily: '"Roboto", sans-serif',
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Animated math background */}
      <FallingMathBackground color="#242424" />

      {/* Back button */}
      <BackButton />

      {/* Logo container */}
      <div
        style={{
          position: "absolute",
          top: "0px",
          left: "50px",
          transform: "translateX(-50%)",
          zIndex: 2,
        }}
      >
        <img
          src="/img/Shield.png"
          alt="TesTaker Logo"
          style={{
            width: "80px",
            height: "auto",
          }}
        />
      </div>

      {/* Login form container */}
      <div
        style={{
          position: "absolute" ,
          top: "100px" ,
          width: 500,
          border: "1px solid #000",
          borderRadius: 10,
          padding: 24,
          backgroundColor: "rgba(95, 19, 182, 0.87)",
          backdropFilter: "blur(4px)",
          zIndex: 1,
          marginTop: "120px",
        }}
      >
        <h1
          style={{
            marginTop: 10,
            textAlign: "center",
            fontSize: 28,
            fontWeight: "bold",
          }}
        >
          Administrator Login
        </h1>

        <form onSubmit={onSubmit} style={{ display: "grid", gap: 16 }}>
          <input
            name="email"
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={onChange}
            style={inputStyle}
            required
          />
          <input
            name="password"
            type="password"
            placeholder="Password"
            value={form.password}
            onChange={onChange}
            style={inputStyle}
            required
          />

          {/* Sign In Button with hover animation */}
          <button
            type="submit"
            style={signInButtonStyle}
            onMouseEnter={addHoverEffect}
            onMouseLeave={removeHoverEffect}
          >
            Sign In
          </button>

          <button
            type="button"
            onClick={handleForgotPassword}
            style={forgotButtonStyle}
          >
            Forgot password?
          </button>
        </form>
      </div>
    </main>
  );
}

// Shared styles
const inputStyle = {
  padding: "12px 14px",
  borderRadius: 15,
  border: "1px solid #000000ff",
  outline: "none",
  fontSize: 16,
};

const signInButtonStyle = {
  ...defaultButtonStyle,
  marginTop: 3,
  width: "100%",
  border: "1px solid #000000ff",
  backgroundColor: "#000000ff",
  borderRadius: 15,
  fontWeight: "bold",
};

const forgotButtonStyle = {
  marginTop: 0,
  padding: 0,
  border: "none",
  background: "transparent",
  color: "#9fc5ff",
  textAlign: "center",
  textDecoration: "underline",
  cursor: "pointer",
  fontSize: 14,
};