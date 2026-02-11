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

export default function StudentLogin() {
  const [form, setForm] = useState({ email: "", password: "" });
  const router = useRouter();

  function onChange(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  }

  function onSubmit(e) {
    e.preventDefault();
    // TODO: authenticate student
    router.push("/student");
  }

  function handleForgotPassword() {
    router.push("/login/forgot-password");
  }

  // Hover animation logic for Sign In button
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

      {/* Login form container */}
      <div
        style={{
          width: 500,
          border: "1px solid #000",
          borderRadius: 8,
          padding: 24,
          backgroundColor: "rgba(95, 19, 182, 0.87)",
          backdropFilter: "blur(4px)",
          zIndex: 1,
          position: "relative",
        }}
      >
        <h1
          style={{
            marginTop: 0,
            textAlign: "center",
            fontSize: 28,
            fontWeight: "bold",
          }}
        >
          Student Login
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

          <button
            type="button"
            onClick={handleForgotPassword}
            style={forgotButtonStyle}
          >
            Forgot password?
          </button>

          <button
            type="submit"
            style={signInButtonStyle}
            onMouseEnter={addHoverEffect}
            onMouseLeave={removeHoverEffect}
          >
            Sign In
          </button>
        </form>
      </div>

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


    </main>
  );
}

// Shared input style
const inputStyle = {
  padding: "12px 14px",
  borderRadius: 15,
  border: "1px solid #000000ff",
  outline: "none",
  fontSize: 16,
};

// Sign In button style matches BackButton hover style
const signInButtonStyle = {
  ...defaultButtonStyle,
  marginTop: 3,
  width: "100%",
  border: "1px solid #000000ff",
  backgroundColor: "#000000ff",
  borderRadius: 15,
  fontWeight: "bold",
};

// Forgot password button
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