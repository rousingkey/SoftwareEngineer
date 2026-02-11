import { useState } from "react";
import { useRouter } from "next/router";
import FallingMathBackground from "../../components/FallingMathBackground";

// Shared default button style
const defaultButtonStyle = {
  display: "block",
  textAlign: "center",
  padding: "10px 16px",
  marginBottom: 8,
  borderRadius: 15,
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
    e.currentTarget.style.backgroundColor = "#000000ff";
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

export default function Signup() {
  const [form, setForm] = useState({
  username: "",
  email: "",
  password: "",
  confirmPassword: "",
});
const [error, setError] = useState("");


  const router = useRouter();

  function onChange(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  }

async function onSubmit(e) {
  e.preventDefault();
  setError(""); // <-- You need to create this state at the top

  if (form.password !== form.confirmPassword) {
    setError("Passwords do not match");
    return;
  }

  try {
    const res = await fetch("http://localhost:4000/auth/signup", {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        username: form.username,       //username
        email: form.email,          //email
        password: form.password,     //password
        role: "INSTRUCTOR"         // default role
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      setError(data.error || "Signup failed");
      return;
    }

    // Signup succeeded -> redirect
    router.push("/login");
  } catch (err) {
    setError("Network error — server is unreachable");
  }
}



  // Hover animation logic for buttons
  const addHoverEffect = (e) => {
    e.currentTarget.style.transform = "scale(1.05)";
    e.currentTarget.style.backgroundColor = "#000000ff";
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

            {/* Signup form container */}
      <div
        style={{
          width: 500,
          border: "1px solid #000",
          borderRadius: 8,
          padding: "90px 24px 24px", 
          backgroundColor: "rgba(95, 19, 182, 0.87)",
          backdropFilter: "blur(4px)",
          zIndex: 1,
          position: "relative",
        }}
      >
        {/* TesTaker*/}
        <div
          style={{
            position: "absolute",
            top: -60,
            left: "50%",
            transform: "translateX(-50%)",
          }}
        >
          <img
            src="/img/Logo_CLear.png"
            alt="TesTaker Logo"
            style={{ width: 180, height: "auto" }}
          />
        </div>

        <h1
          style={{
            marginTop: 0,        // <-- was 60
            textAlign: "center",
            color: "rgba(255, 255, 255, 1)",
            fontSize: 28,
            fontWeight: "bold",
          }}
        >
          Create Your Account
        </h1>


        <form onSubmit={onSubmit} style={{ display: "grid", gap: 16 }}>
          <input
            name="username"
            type="text"
            placeholder="Username"
            value={form.username}
            onChange={onChange}
            style={inputStyle}
            required
          />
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
          <input
            name="confirmPassword"
            type="password"
            placeholder="Confirm Password"
            value={form.confirmPassword}
            onChange={onChange}
            style={inputStyle}
            required
          />

          <button
            type="submit"
            style={defaultButtonStyle}
            onMouseEnter={addHoverEffect}
            onMouseLeave={removeHoverEffect}
          >
            Create Account
          </button>
          {error && (
  <p style={{ color: "red", textAlign: "center", marginTop: 10 }}>
    {error}
  </p>
)}
        </form>
        {/* HAVE ACCOUNT? SECTION */}
<div style={{ marginTop: 30, textAlign: "center", color: "#fff" }}>
  <p style={{ marginBottom: 8 }}>Have an account?</p>

  <button
    onClick={() => router.push("/login")}
    style={{
      padding: "12px 20px",
      borderRadius: 10,
      border: "1px solid #000",
      background: "#fff",
      color: "#000",
      fontWeight: "bold",
      cursor: "pointer",
      width: 200,
      margin: "0 auto",
      display: "block",
    }}
  >
    Login
  </button>
</div>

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