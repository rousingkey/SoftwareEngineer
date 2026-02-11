import { useState } from "react";
import { useRouter } from "next/router";
import FallingMathBackground from "../../components/FallingMathBackground";


const inputStyle = {
  padding: "12px 14px",
  borderRadius: 15,
  border: "1px solid #000000ff",
  outline: "none",
  fontSize: 16,
};

const defaultButtonStyle = {
  display: "block",
  textAlign: "center",
  padding: "10px 16px",
  marginBottom: 8,
  borderRadius: 15,
  border: "1px solid #000000",
  background: "#000000ff",
  color: "#ffffff",
  fontSize: 16,
  fontWeight: "bold",
  fontFamily: '"Roboto", sans-serif',
  cursor: "pointer",
  transition: "all 0.2s ease-in-out",
};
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
export default function LoginPage() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const router = useRouter();

  function onChange(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError("");

    try {
      const res = await fetch("http://localhost:4000/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include", // send cookie back and forth
        body: JSON.stringify({
          email: form.email,
          password: form.password,
        }),
      });

      const text = await res.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch {
        // backend blew up or returned HTML
        setError(`Server error (status ${res.status})`);
        return;
      }

      if (!res.ok) {
        // this will show "Invalid email or password" from backend
        setError(data.error || "Login failed");
        return;
      }

      // data.user has userId, username, email, role
      // all signups are INSTRUCTOR now, so go to admin area
      router.push("/admin"); //go to this homepage on success
    } catch (err) {
      console.error(err);
      setError("Network error – could not reach server");
    }
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        background: "#272727",
        fontFamily: '"Roboto", sans-serif',
      }}
    >
         <BackButton />
         <FallingMathBackground color="#242424" />

      <div
        style={{
          width: 450,
          padding: 32,
          borderRadius: 8,
          border: "1px solid #000",
          backgroundColor: "rgba(95, 19, 182, 0.87)",
          boxShadow: "0 4px 16px rgba(0, 0, 0, 0.3)",
          color: "#fff",
          position: "relative",
        }}
      >
        {/* Logo */}
        <div
          style={{
            position: "absolute",
            top: -60,
            left: "50%",
            transform: "translateX(-50%)",
          }}
        >
          <img
            src="/img/logo_Clear.png"
            alt="TesTaker Logo"
            style={{ width: 180, height: "auto" }}
          />
        </div>

        <h1
          style={{
            marginTop: 40,
            textAlign: "center",
            fontSize: 28,
            fontWeight: "bold",
          }}
        >
          Login
        </h1>

        <form
          onSubmit={onSubmit}
          style={{ display: "grid", gap: 16, marginTop: 24 }}
        >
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

          <button type="submit" style={defaultButtonStyle}>
            Login
          </button>

          {error && (
            <p
              style={{
                color: "#ffdddd",
                textAlign: "center",
                marginTop: 4,
                fontSize: 14,
              }}
            >
              {error}
            </p>
          )}
        </form>
        {/* NEW USER SECTION */}
<div style={{ marginTop: 30, textAlign: "center", color: "#fff" }}>
  <p style={{ marginBottom: 8 }}>New user?</p>

  <button
    onClick={() => router.push("/login/signup")}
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
    Create Account
  </button>
</div>

      </div>
    </main>
  );
}
