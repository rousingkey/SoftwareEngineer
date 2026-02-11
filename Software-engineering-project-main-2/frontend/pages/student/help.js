import StudentLayout from "../../components/studentScreen/StudentLayout";

export default function StudentHelp() {
  return (
    <StudentLayout>
      <h1 style={{ 
        fontFamily: "Times New Roman, serif"
      }}>Help</h1>

      <div
        style={{
          marginTop: 12,
          border: "1px solid #000",
          borderRadius: 8,
          padding: 16,
          background: "#fff",
          maxWidth: 900,
        }}//right here is where we could add in any helpful information students might need
      >
        
      </div>
    </StudentLayout>
  );
}