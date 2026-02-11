import Image from "next/image";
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

export default function ForgotPassword() {
  const [email, setEmail] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    alert(`Password reset link sent to ${email}`);
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        position: "relative",
        overflow: "hidden",
        fontFamily: '"Roboto", sans-serif',
      }}
    >
      <FallingMathBackground />

      {/* Back button */}
      <BackButton />

      <div
        style={{
          height: "75%",
          width: "26%",
          padding: 20,
          border: "1px solid #000",
          borderRadius: 8,
          backgroundColor: "rgba(95, 19, 182, 0.87)",
          zIndex: 1,
          position: "relative",
        }}
      >
        <Image
          src="/img/confusedGuy.png"
          alt="Reset your password"
          width={450}
          height={400}
          priority
          style={{
            display: "block",
            margin: "0 auto 12px",
            objectFit: "cover",
            borderRadius: 6,
            border: "1px solid #000",
            width: "75%",
            height: "75%",
          }}
        />
        <h1
          style={{
            textAlign: "center",
            margin: "12px auto 8px",
            width: "80%",
          }}
        >
          Oh No! Forgot Password?
        </h1>

        <form onSubmit={handleSubmit} style={{ display: "grid", gap: 12, marginTop: 8 }}>
          <input
            id="email"
            name="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            placeholder="Email"
            style={{
              width: "70%",
              maxWidth: "100%",
              display: "block",
              margin: "0 auto",
              textAlign: "center",
              padding: "10px 12px",
              border: "1px solid #000",
              borderRadius: 6,
              boxSizing: "border-box",
            }}
          />
          <button
            type="submit"
            style={{
              width: "70%",
              maxWidth: "100%",
              display: "block",
              margin: "0 auto",
              textAlign: "center",
              padding: "10px 12px",
              border: "1px solid #000",
              color: "#fff",
              fontWeight: "bold" ,
              backgroundColor: "#000",
              borderRadius: 6,
              boxSizing: "border-box",
              cursor: "pointer",
              textAlign: "center",
              transition: "all 0.2s ease-in-out",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "scale(1.05)";
              e.currentTarget.style.backgroundColor = "#333333";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "scale(1)";
              e.currentTarget.style.backgroundColor = "#000000ff";
            }}
          >
            Send Reset Link
          </button>
        </form>
      </div>
    </main>
  );
}