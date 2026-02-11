import StudentLayout from "../../components/studentScreen/StudentLayout";

export default function StudentExams() {
  return (
    <StudentLayout>
      <h1 style={{ 
        fontFamily: "Times New Roman, serif"
      }}>Exams</h1>

      <div
        style={{
          marginTop: 12,
          border: "1px solid #000",
          borderRadius: 8,
          padding: 16,
          background: "#fff",
          maxWidth: 900,
        }}//right here is where we would add in the exams the teacher has assigned
      >
        
      </div>
    </StudentLayout>
  );
}